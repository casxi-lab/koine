#!/usr/bin/env python3
"""Deterministic generator for krepi/0.1/F01/T07 frozen POSIX/GNU/Linux baseline checklist.

Run with `python3 -I` passing explicit paths as CLI arguments.
Reads pinned upstream inputs strictly read-only (never executes downloaded scripts/Makefiles),
verifies SHA-256 of every input and pinned koine target-scope page, enforces all ADR-0034
counts, asserts every emitted upstream test ID exists verbatim in the pinned archives, and
writes a strict metadata.md-compliant UTF-8 LF TSV.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import pathlib
import re
import tarfile
from collections import Counter, defaultdict
from html.parser import HTMLParser


COLUMNS = [
    "item_key", "domain", "interface_name", "source_spec", "symbol_kind",
    "interface_family", "service_mapping", "scope_entry", "scope_version",
    "delivery_status", "matrix_layer", "consumers", "test_match_status",
    "test_ids", "notes",
]
LIST_COLUMNS = {"service_mapping", "consumers", "test_ids"}
UNMATCHED_LABEL = "无上游测试，需自写"
DOMAIN_ORDER = {"posix_option": 0, "posix_interface": 1, "gnu_extension": 2, "linux_syscall": 3, "gnu_utility": 4}
GLIBC_TEST_VARS = ("tests", "tests-internal", "tests-container", "tests-static")
GLIBC_VAR_RE = re.compile(r"^(?:" + "|".join(re.escape(v) for v in GLIBC_TEST_VARS) + r")\s*[+:]?=\s*(.+)$")
AARCH64_SYSDEPS_VERSIONS = {
    "sysdeps/aarch64/Versions", "sysdeps/aarch64/fpu/Versions",
    "sysdeps/unix/sysv/linux/Versions", "sysdeps/unix/sysv/linux/aarch64/Versions",
    "sysdeps/unix/sysv/linux/wordsize-64/Versions", "sysdeps/wordsize-64/Versions",
}
AARCH64_MATH_TYPES = ("float", "double", "ldouble", "float32", "float64", "float128", "float32x", "float64x")
AARCH64_MATH_PAIRS = (
    "float-double", "float-ldouble", "double-ldouble",
    "float32-float64", "float32-float32x", "float32x-float64",
    "float32-float64x", "float32x-float64x", "float64-float64x",
    "float32-float128", "float32x-float128", "float64-float128", "float64x-float128",
)


def sha256_file(path: pathlib.Path) -> tuple[int, str]:
    h, size = hashlib.sha256(), 0
    with path.open("rb") as f:
        while chunk := f.read(1 << 20):
            size += len(chunk)
            h.update(chunk)
    return size, h.hexdigest()


def _escape_tsv_chars(val: str) -> str:
    return val.replace("\\", "\\\\").replace("\t", "\\t").replace("\n", "\\n").replace("\r", "\\r")


def tsv_escape_scalar(val: str) -> str:
    return "-" if val in ("", "-") else _escape_tsv_chars(val)


def tsv_escape_literal(val: str) -> str:
    if val == "":
        return "-"
    return r"\-" if val == "-" else _escape_tsv_chars(val)


def tsv_escape_list(items: list[str]) -> str:
    if not items:
        return "-"
    return ";".join(r"\-" if (s := _escape_tsv_chars(x).replace(";", r"\;")) == "-" else s for x in items)


def _read_tar_text(tf: tarfile.TarFile, member: tarfile.TarInfo, limit: int | None = None) -> str:
    raw = tf.extractfile(member).read(limit) if limit is not None else tf.extractfile(member).read()
    return raw.decode("utf-8", errors="replace")


def _verify_one(path: pathlib.Path, exp_size: int, exp_sha: str, label: str) -> None:
    if not path.is_file():
        raise SystemExit(f"ERROR: missing {label}: {path}")
    sz, digest = sha256_file(path)
    if sz != exp_size or digest != exp_sha:
        raise SystemExit(f"ERROR: hash mismatch for {label}: got size={sz} sha256={digest}, expected size={exp_size} sha256={exp_sha}")


def verify_inputs(manifest: dict, inputs_dir: pathlib.Path, koine_dir: pathlib.Path) -> dict[str, pathlib.Path]:
    paths: dict[str, pathlib.Path] = {}
    for entry in manifest["upstream_inputs"]:
        p = inputs_dir / entry["relpath"]
        _verify_one(p, entry["size"], entry["sha256"], entry["relpath"])
        paths[entry["id"]] = p
    for rel, spec in manifest["koine_target_scope_files"].items():
        _verify_one(koine_dir / rel, spec["size"], spec["sha256"], rel)
    return paths


def parse_koine_scope_versions(manifest: dict, koine_dir: pathlib.Path) -> dict[str, str]:
    """Mechanically extract {scope_entry_name: version} from pinned plans/krepi-target-v*.md."""
    entry_to_ver: dict[str, str] = {}
    for rel, spec in sorted(manifest["koine_target_scope_files"].items()):
        txt = (koine_dir / rel).read_text(encoding="utf-8")
        if "本版的条目：" not in txt:
            raise SystemExit(f"ERROR: missing '本版的条目：' in {rel}")
        for line in txt.split("本版的条目：", 1)[1].splitlines():
            if line.startswith("退出门："):
                break
            if line.startswith("| ") and not line.startswith(("| 条目 |", "| ---")):
                name = line.split("|")[1].strip()
                if name:
                    if name in entry_to_ver:
                        raise SystemExit(f"ERROR: duplicate scope entry {name} across target-scope pages")
                    entry_to_ver[name] = spec["version"]
    return entry_to_ver


def ver_key(v: str):
    m = re.match(r"^GLIBC_(\d+)\.(\d+)(?:\.(\d+))?$", v)
    return (1, int(m.group(1)), int(m.group(2)), int(m.group(3) or 0), v) if m else (0, 0, 0, 0, v)


def parse_abilist_text(text: str) -> tuple[dict[str, tuple[str, str]], int]:
    """Return ({name: (highest_ver, F|D)}, total_entry_count)."""
    syms: dict[str, tuple[str, str]] = {}
    count = 0
    for line in text.splitlines():
        parts = line.split()
        if len(parts) >= 3 and parts[2] in ("F", "D"):
            count += 1
            ver, name, stype = parts[0], parts[1], parts[2]
            if name not in syms or ver_key(ver) > ver_key(syms[name][0]):
                syms[name] = (ver, stype)
    return syms, count


def parse_posix_functions(path: pathlib.Path) -> list[tuple[str, str]]:
    html = path.read_text(encoding="utf-8", errors="replace")
    return [
        (m.group(2).strip(), "function" if m.group(3).strip() == "()" else "data")
        for m in re.finditer(r'<li><a href="\.\./functions/([^"]+)" target="main"><i>([^<]+)</i>([^<]*)</a></li>', html)
    ]


def posix_option_to_sc(opt: str) -> str:
    if opt.startswith("_POSIX2_"):
        return "_SC_2_" + opt[len("_POSIX2_"):]
    if opt.startswith("_POSIX_"):
        return "_SC_" + opt[len("_POSIX_"):]
    return "_SC_XOPEN_" + opt[len("_XOPEN_"):] if opt.startswith("_XOPEN_") else ""


def parse_posix_options(unistd_html: pathlib.Path, posix_opt_text: str, unistd_text: str):
    block_tags = {"p", "br", "div", "dt", "dd", "tr", "li", "h1", "h2", "h3", "h4", "h5", "blockquote", "pre"}

    class TextExtractor(HTMLParser):
        def __init__(self):
            super().__init__()
            self.parts: list[str] = []

        def handle_starttag(self, tag, attrs):
            if tag in block_tags:
                self.parts.append("\n")

        def handle_endtag(self, tag):
            if tag in block_tags:
                self.parts.append("\n")

        def handle_data(self, data):
            self.parts.append(data)

    te = TextExtractor()
    te.feed(unistd_html.read_text(encoding="utf-8", errors="replace"))
    lines = [l.strip() for l in "".join(te.parts).splitlines()]
    start = next(i for i, l in enumerate(lines) if l == "Constants for Options and Option Groups")
    end = next(i for i, l in enumerate(lines) if l == "Execution-Time Symbolic Constants")
    names = [l for l in lines[start:end] if re.fullmatch(r"_(POSIX2?|XOPEN)_[A-Z0-9_]+", l)]
    envc = [n for n in names if re.match(r"_POSIX_V[78]_", n)]
    opts = [n for n in names if n not in envc]
    decl: dict[str, str] = {}
    for src in (posix_opt_text, unistd_text):
        for m in re.finditer(r"^#\s*define\s+(_(?:POSIX2?|XOPEN)_[A-Z0-9_]+)\s+(\S+)", src, re.M):
            decl.setdefault(m.group(1), m.group(2))
    return opts, envc, decl


def parse_linux_syscalls(makefile_text: str, tbl_text: str, arch_sc_text: str):
    abis = {"common", "64"}
    for m in re.finditer(r"^syscall_abis_64\s*\+=\s*(.+)$", makefile_text, re.M):
        abis.update(tok.strip() for tok in m.group(1).split())
    syscalls = [
        (int(p[0]), p[2], p[1])
        for line in tbl_text.splitlines()
        if (s := line.strip()) and not s.startswith("#") and (p := s.split())[1] in abis
    ]
    glibc_nr = {int(m.group(2)): m.group(1) for m in re.finditer(r"^#\s*define\s+__NR_(\w+)\s+(\d+)", arch_sc_text, re.M)}
    return syscalls, glibc_nr, abis


def _cond_subdir(cond_line: str) -> str | None:
    if ms := re.search(r"ifeq\s*\(\$\(subdir\),([^)]+)\)", cond_line):
        return ms.group(1).strip()
    if mf := re.search(r"ifneq\s*\(\s*,\s*\$\(filter\s+\$\(subdir\),([^)]+)\)\)", cond_line):
        subs = mf.group(1).split()
        return "nptl" if "nptl" in subs else subs[0]
    return None


def _parse_test_tokens(rhs: str) -> list[str]:
    return [tok for tok in rhs.split("#", 1)[0].split() if re.fullmatch(r"[A-Za-z][A-Za-z0-9_.-]*", tok) and tok not in GLIBC_TEST_VARS]


def parse_sysdeps_makefile(txt: str) -> set[tuple[str, str]]:
    """Parse glibc sysdeps/*/Makefile using an explicit ifeq/ifneq/else/endif stack."""
    stack: list[str | None] = []
    out: set[tuple[str, str]] = set()
    for raw in re.sub(r"\\\n\s*", " ", txt).splitlines():
        s = raw.strip()
        if re.match(r"^(?:ifeq|ifneq|ifdef|ifndef)\b", s):
            stack.append(_cond_subdir(s))
        elif re.match(r"^else\b", s):
            if stack:
                rest = s[4:].strip()
                stack[-1] = _cond_subdir(rest) if rest else None
        elif re.match(r"^endif\b", s):
            if stack:
                stack.pop()
        elif m := GLIBC_VAR_RE.match(s):
            cur_sub = next((x for x in reversed(stack) if x is not None), "misc")
            out.update((cur_sub, tok) for tok in _parse_test_tokens(m.group(1)))
    return out


def parse_glibc_sysconf_constants(txt: str) -> set[str]:
    """Extract _SC_* constants tested in glibc posix/tst-sysconf*.c."""
    found = set(re.findall(r"\b_SC_[A-Z0-9_]+\b", txt))
    if "_SC_##" in txt:
        found.update("_SC_" + m.group(1) for m in re.finditer(r"\bNP?\s*\(\s*([A-Z0-9_]+)\s*\)", txt))
    if "_SC_2_##" in txt:
        found.update("_SC_2_" + m.group(1) for m in re.finditer(r"\bN2\s*\(\s*([A-Z0-9_]+)\s*\)", txt))
    return found


def extract_glibc_data(glibc_tar: pathlib.Path):
    """Single-pass read-only extraction from glibc tarball."""
    sym_to_subdirs: dict[str, set[str]] = defaultdict(set)
    glibc_tests: set[tuple[str, str]] = set()
    math_bases: set[str] = set()
    math_narrow_bases: set[str] = set()
    raw_sysconf_tests: list[tuple[str, set[str]]] = []
    texts: dict[str, str] = {}
    wanted = {
        "sysdeps/unix/sysv/linux/bits/posix_opt.h": "posix_opt.h",
        "posix/unistd.h": "unistd.h",
        "sysdeps/unix/sysv/linux/aarch64/libc.abilist": "libc.abilist",
        "sysdeps/unix/sysv/linux/aarch64/libm.abilist": "libm.abilist",
        "sysdeps/unix/sysv/linux/aarch64/arch-syscall.h": "arch-syscall.h",
    }
    sys_mks = {
        "sysdeps/unix/sysv/linux/Makefile",
        "sysdeps/unix/sysv/linux/aarch64/Makefile",
        "sysdeps/aarch64/Makefile",
        "sysdeps/pthread/Makefile",
        "sysdeps/nptl/Makefile",
        "sysdeps/wordsize-64/Makefile",
    }

    with tarfile.open(glibc_tar, "r:*") as tf:
        root = None
        for member in tf:
            if root is None:
                root = member.name.split("/")[0]
            if not member.isfile():
                continue
            rel = member.name[len(root) + 1:] if member.name.startswith(root + "/") else member.name
            if rel in wanted:
                texts[wanted[rel]] = _read_tar_text(tf, member)
            if rel.startswith("math/libm-test-") and rel.endswith(".inc"):
                if m := re.fullmatch(r"math/libm-test-narrow-([^/]+)\.inc", rel):
                    math_narrow_bases.add(m.group(1))
                elif m := re.fullmatch(r"math/libm-test-([^/]+)\.inc", rel):
                    math_bases.add(m.group(1))
            if re.fullmatch(r"posix/tst-sysconf[^/]*\.c", rel):
                raw_sysconf_tests.append((pathlib.Path(rel).stem, parse_glibc_sysconf_constants(_read_tar_text(tf, member))))
            if rel.endswith("/Versions"):
                top = rel.split("/")[0]
                if (top == "sysdeps" and rel not in AARCH64_SYSDEPS_VERSIONS) or top in ("hurd", "mach", "htl"):
                    continue
                tag = top if top != "sysdeps" else (
                    "sysdeps:linux" if "unix/sysv/linux" in rel
                    else "sysdeps:aarch64" if "aarch64" in rel
                    else "sysdeps:math" if ("ieee754" in rel or "math" in rel)
                    else "sysdeps:pthread" if ("pthread" in rel or "nptl" in rel)
                    else "sysdeps:other"
                )
                lib = node = None
                for raw in _read_tar_text(tf, member).splitlines():
                    line = raw.split("#", 1)[0].strip()
                    if not line or line.startswith("%"):
                        continue
                    if m := re.match(r"^([\w.]+)\s*\{$", line):
                        lib, node = (m.group(1), node) if lib is None else (lib, m.group(1))
                    elif line in ("}", "};"):
                        lib, node = (lib, None) if node is not None else (None, None)
                    elif lib in ("libc", "libm") and node and node != "GLIBC_PRIVATE":
                        for tok in re.split(r"[;\s]+", line):
                            if re.fullmatch(r"[A-Za-z_]\w*", tok):
                                sym_to_subdirs[tok].add(tag)
            if re.fullmatch(r"[^/]+/Makefile", rel):
                sub = rel.split("/")[0]
                for raw in re.sub(r"\\\n\s*", " ", _read_tar_text(tf, member)).splitlines():
                    if m := GLIBC_VAR_RE.match(raw.strip()):
                        glibc_tests.update((sub, tok) for tok in _parse_test_tokens(m.group(1)))
            elif rel in sys_mks:
                glibc_tests.update(parse_sysdeps_makefile(_read_tar_text(tf, member)))

    valid_glibc_ids = (
        {f"glibc:{sub}/{t}" for sub, t in glibc_tests}
        | {f"glibc:math/test-{typ}-{b}" for b in math_bases for typ in AARCH64_MATH_TYPES}
        | {f"glibc:math/test-{pair}-{b}" for b in math_narrow_bases for pair in AARCH64_MATH_PAIRS}
    )
    glibc_sysconf_tests: dict[str, set[str]] = defaultdict(set)
    for tname, scs in raw_sysconf_tests:
        tid = f"glibc:posix/{tname}"
        if tid in valid_glibc_ids:
            for sc in scs:
                glibc_sysconf_tests[sc].add(tid)

    return {
        "texts": texts, "sym_to_subdirs": sym_to_subdirs, "glibc_tests": sorted(glibc_tests),
        "math_bases": math_bases, "math_narrow_bases": math_narrow_bases,
        "valid_glibc_ids": valid_glibc_ids, "glibc_sysconf_tests": glibc_sysconf_tests,
    }


def extract_ltp_data(ltp_tar: pathlib.Path):
    open_posix: dict[str, list[str]] = defaultdict(list)
    open_posix_dirs: set[str] = set()
    runtest_entries: dict[str, list[tuple[str, str]]] = defaultdict(list)
    runtest_files_all: set[str] = set()
    valid_ltp_ids: set[str] = set()
    ltp_sysconf_sc: set[str] = set()
    op_pre = "testcases/open_posix_testsuite/conformance/interfaces/"

    with tarfile.open(ltp_tar, "r:*") as tf:
        prefix = None
        for member in tf:
            if prefix is None:
                prefix = member.name.split("/")[0]
            rel = member.name[len(prefix) + 1:] if member.name.startswith(prefix + "/") else member.name
            if rel.startswith(op_pre):
                sub = rel[len(op_pre):]
                if "/" in sub:
                    open_posix_dirs.add(sub.split("/")[0])
                if member.isfile() and (m := re.fullmatch(r"([^/]+)/(\d+-\d+\.c)", sub)):
                    tid = f"ltp:{rel}"
                    open_posix[m.group(1)].append(tid)
                    valid_ltp_ids.add(tid)
            elif member.isfile() and rel == "testcases/kernel/syscalls/sysconf/sysconf01.c":
                ltp_sysconf_sc.update(re.findall(r"\b_SC_[A-Z0-9_]+\b", _read_tar_text(tf, member)))
            elif member.isfile() and (m_rt := re.fullmatch(r"runtest/([^/]+)", rel)):
                fname = m_rt.group(1)
                runtest_files_all.add(fname)
                if fname != "Makefile":
                    for line in _read_tar_text(tf, member).splitlines():
                        s = line.strip()
                        if s and not s.startswith("#"):
                            parts = s.split(None, 1)
                            runtest_entries[fname].append((parts[0], parts[1] if len(parts) > 1 else parts[0]))
                            valid_ltp_ids.add(f"ltp:runtest/{fname}:{parts[0]}")

    for v in open_posix.values():
        v.sort()
    return {
        "open_posix": open_posix, "open_posix_dirs": sorted(open_posix_dirs),
        "runtest_files_count": len(runtest_files_all), "runtest_entries": runtest_entries,
        "valid_ltp_ids": valid_ltp_ids, "ltp_sysconf_sc": ltp_sysconf_sc,
    }


def extract_gnu_pkg_bins(tar_path: pathlib.Path, mk_files: list[str]) -> tuple[str, list[str], list[str], list[str]]:
    """Mechanically extract (root_pkg, bin_PROGRAMS, bin_SCRIPTS, install_symlinks) from Makefile.am/local.mk."""
    progs, scripts, symlinks, texts = [], [], [], {}
    with tarfile.open(tar_path, "r:*") as tf:
        root = None
        for member in tf:
            if root is None:
                root = member.name.split("/")[0]
            if member.isfile():
                rel = member.name[len(root) + 1:] if member.name.startswith(root + "/") else member.name
                if rel in mk_files:
                    texts[rel] = _read_tar_text(tf, member)
    missing = [f for f in mk_files if f not in texts]
    if not root or missing:
        raise SystemExit(f"ERROR: missing {missing} in GNU archive {tar_path.name}")
    for rel in mk_files:
        joined = re.sub(r"\\\n\s*", " ", texts[rel])
        for var, dst in (("bin_PROGRAMS", progs), ("bin_SCRIPTS", scripts)):
            for m in re.finditer(rf"^\s*{var}\s*[+:]?=\s*(.+)$", joined, re.M):
                for tok in m.group(1).split("#", 1)[0].split():
                    tok = re.sub(r"\$\(EXEEXT\)", "", tok).split("/")[-1]
                    if re.fullmatch(r"[A-Za-z0-9_.+-]+", tok):
                        dst.append(tok)
        if hm := re.search(r"^install-exec-hook:.*?(?=\n[A-Za-z0-9_.-]+:|\Z)", texts[rel], re.M | re.S):
            symlinks.extend(sm.group(1) for sm in re.finditer(r"\$\(LN_S\)\s+\S+\s+([A-Za-z0-9_.-]+)(?:\$\(EXEEXT\))?", hm.group(0)))
    if not (progs or scripts or symlinks):
        raise SystemExit(f"ERROR: no declared binaries extracted from {tar_path.name}")
    return root, progs, scripts, symlinks


def extract_gnu_utilities_and_tests(input_paths: dict[str, pathlib.Path]):
    utilities: list[tuple[str, str, str, str]] = []
    bash_tests: list[str] = []
    valid_bash_ids: set[str] = set()

    with tarfile.open(input_paths["gnu_bash"], "r:*") as tf:
        broot = None
        for member in tf:
            if broot is None:
                broot = member.name.split("/")[0]
            if member.isfile():
                rel = member.name[len(broot) + 1:] if member.name.startswith(broot + "/") else member.name
                if re.fullmatch(r"tests/run-[^/]+", rel) and rel != "tests/run-all":
                    tid = f"bash:{rel}"
                    bash_tests.append(tid)
                    valid_bash_ids.add(tid)
    bash_tests.sort()
    bpkg = broot or "bash-5.3"
    utilities.extend([
        ("bash", bpkg, "utility", "ADR-0034 决策 11（含补丁 bash53-001 至 bash53-020）"),
        ("sh", bpkg, "utility_symlink", "ADR-0034 决策 11：/bin/sh 由 bash 提供"),
        ("bashbug", bpkg, "utility_script", "bash 5.3 默认安装脚本"),
    ])

    cu_progs_set: set[str] = set()
    cu_by_dir: dict[str, list[str]] = defaultdict(list)
    cu_by_print_ver: dict[str, list[str]] = defaultdict(list)
    cu_cksum_files: list[str] = []
    valid_coreutils_ids: set[str] = set()

    with tarfile.open(input_paths["gnu_coreutils"], "r:*") as tf:
        croot, glp, test_members = None, None, []
        for member in tf:
            if croot is None:
                croot = member.name.split("/")[0]
            if not member.isfile():
                continue
            rel = member.name[len(croot) + 1:] if member.name.startswith(croot + "/") else member.name
            if rel == "build-aux/gen-lists-of-programs.sh":
                glp = _read_tar_text(tf, member)
            elif rel.startswith("tests/") and re.search(r"\.(sh|pl)$", rel):
                test_members.append((rel, _read_tar_text(tf, member) if rel.startswith("tests/misc/") else ""))
        if glp is None:
            raise SystemExit("ERROR: missing build-aux/gen-lists-of-programs.sh in coreutils archive")

        def get_list(var: str) -> list[str]:
            if not (m := re.search(rf"{var}='\n?(.*?)'", glp, re.S)):
                raise SystemExit(f"ERROR: missing {var} in coreutils gen-lists-of-programs.sh")
            return [l.strip() for l in m.group(1).splitlines() if l.strip() and not l.strip().startswith("#")]

        cpkg = croot or "coreutils-9.12"
        for p in get_list("normal_progs"):
            name = "install" if p == "ginstall" else p
            utilities.append((name, cpkg, "utility", "coreutils 9.12 normal_progs（源码名 ginstall）" if p == "ginstall" else "-"))
            cu_progs_set.add(name)
        for p in get_list("build_if_possible_progs"):
            if p != "libstdbuf.so":
                note = "coreutils 9.12 build_if_possible_progs（附 libstdbuf.so）" if p == "stdbuf" else "coreutils 9.12 build_if_possible_progs"
                utilities.append((p, cpkg, "utility", note))
                cu_progs_set.add(p)
        for p in ("arch", "hostname"):
            utilities.append((p, cpkg, "utility", "ADR-0034 决策 11 固定配置 --enable-install-program=arch,hostname"))
            cu_progs_set.add(p)

        for rel, txt in test_members:
            tid = f"coreutils:{rel}"
            valid_coreutils_ids.add(tid)
            parts = rel.split("/")
            if len(parts) < 3:
                continue
            d = parts[1]
            if d == "cksum":
                cu_cksum_files.append(tid)
            elif d in cu_progs_set:
                cu_by_dir[d].append(tid)
            elif d == "misc":
                # Restrict print_ver_/$prog scanning to tests/misc/ so dedicated tests/<cmd>/ dirs never pollute helpers.
                for m in re.finditer(r"^\s*print_ver_\s+([^\n#;]+)", txt, re.M):
                    for tok in m.group(1).split():
                        cmd = "install" if tok == "ginstall" else tok
                        if cmd in cu_progs_set:
                            cu_by_print_ver[cmd].append(tid)
                for m in re.finditer(r"\$prog\s*=\s*['\"]([^'\"]+)['\"]", txt):
                    cmd = "install" if m.group(1) == "ginstall" else m.group(1)
                    if cmd in cu_progs_set:
                        cu_by_print_ver[cmd].append(tid)

    extra_specs = [
        ("gnu_grep", ["src/Makefile.am"], {"egrep": "grep 3.12 bin_SCRIPTS", "fgrep": "grep 3.12 bin_SCRIPTS"}),
        ("gnu_sed", ["sed/local.mk"], {}),
        ("gnu_gawk", ["Makefile.am"], {"awk": "gawk 5.4.1 install-exec-hook 软链", "gawkbug": "gawk 5.4.1 bin_SCRIPTS"}),
        ("gnu_findutils", ["find/Makefile.am", "xargs/Makefile.am", "locate/Makefile.am"], {"updatedb": "findutils 4.11.0 bin_SCRIPTS（附 libexec/frcode）"}),
        ("gnu_diffutils", ["src/Makefile.am"], {}),
    ]
    for inp_id, mk_files, notes in extra_specs:
        pkg_root, progs, scripts, symlinks = extract_gnu_pkg_bins(input_paths[inp_id], mk_files)
        for cmd in progs:
            utilities.append((cmd, pkg_root, "utility", notes.get(cmd, "-")))
        for cmd in scripts:
            utilities.append((cmd, pkg_root, "utility_script", notes.get(cmd, f"{pkg_root} bin_SCRIPTS")))
        for cmd in symlinks:
            utilities.append((cmd, pkg_root, "utility_symlink", notes.get(cmd, f"{pkg_root} install-exec-hook 软链")))

    return {
        "utilities": utilities, "bash_tests": bash_tests, "cu_by_dir": cu_by_dir,
        "cu_by_print_ver": cu_by_print_ver, "cu_cksum_files": sorted(cu_cksum_files),
        "valid_bash_ids": valid_bash_ids, "valid_coreutils_ids": valid_coreutils_ids,
    }


def build_glibc_lookup(
    glibc_tests: list[tuple[str, str]], protected_numbered: set[str],
    pin_to_symbol: dict[str, list[str]], known_ifaces: set[str],
) -> dict[str, list[str]]:
    """Index glibc tests by symbol while preventing digit-suffix and FORTIFY collisions."""
    idx: dict[str, list[str]] = defaultdict(list)
    for sub, name in glibc_tests:
        rel, tid = f"{sub}/{name}", f"glibc:{sub}/{name}"
        if rel in pin_to_symbol:
            for sym in pin_to_symbol[rel]:
                idx[sym].append(tid)
            continue
        m = re.match(r"^(?:tst|test|bug|xtst)[-_](.+)$", name)
        stem = m.group(1) if m else name
        stem_base = re.sub(r"(?:-static|-memalign)$", "", stem)
        is_prot = stem_base in protected_numbered or stem_base.replace("-", "_") in protected_numbered
        no_dig = None if is_prot else re.sub(r"(?:-2|-1|0?\d+)$", "", stem_base)
        cands = {name, stem, stem_base} | ({no_dig} if no_dig else set())
        for cand in cands:
            if cand:
                idx[cand].append(tid)
                if "-" in cand:
                    idx[cand.replace("-", "_")].append(tid)
        if m and not is_prot and not re.search(r"_chk\d*$", stem_base) and "-" in stem_base:
            already = (
                stem_base in known_ifaces or stem_base.replace("-", "_") in known_ifaces
                or (no_dig is not None and (no_dig in known_ifaces or no_dig.replace("-", "_") in known_ifaces))
            )
            if not already:
                parts = stem_base.split("-")
                for k in range(len(parts) - 1, 0, -1):
                    if any(re.fullmatch(r"(?:chk|fortify)\d*", seg) for seg in parts[k:]):
                        continue
                    hit = next((c for c in ("_".join(parts[:k]), "-".join(parts[:k])) if not c.startswith("_") and c in known_ifaces), None)
                    if hit:
                        idx[hit].append(tid)
                        break
        if (mr := re.fullmatch(r"([A-Za-z][A-Za-z0-9_]+)[-_](?:tst\d*|test\d*)", name)) and not mr.group(1).startswith("_") and mr.group(1) in known_ifaces:
            idx[mr.group(1)].append(tid)
        if (mn := re.fullmatch(r"(?:test|tst)([a-z][a-z0-9_]{2,})", name)) and mn.group(1) in known_ifaces:
            idx[mn.group(1)].append(tid)
    return idx


def match_math_func(name: str, math_bases: set[str], math_narrow_bases: set[str], valid_glibc_ids: set[str]) -> list[str]:
    hits = [f"glibc:math/test-double-{name}"] if name in math_bases else []
    for suf, typ in (("f128", "float128"), ("f64x", "float64x"), ("f32x", "float32x"), ("f64", "float64"), ("f32", "float32"), ("f", "float"), ("l", "ldouble")):
        if name.endswith(suf) and len(name) > len(suf) and name[:-len(suf)] in math_bases:
            hits.append(f"glibc:math/test-{typ}-{name[:-len(suf)]}")
            break
    if (m_c := re.match(r"^(f|d)(add|sub|mul|div|fma|sqrt)(l)?$", name)) and m_c.group(2) in math_narrow_bases:
        pair = "float-double" if (m_c.group(1) == "f" and not m_c.group(3)) else ("float-ldouble" if m_c.group(1) == "f" else "double-ldouble")
        hits.append(f"glibc:math/test-{pair}-{m_c.group(2)}")
    if (m_ts := re.match(r"^(f32x|f64x|f32|f64)(add|sub|mul|div|fma|sqrt)(f32x|f64x|f64|f128)$", name)) and m_ts.group(2) in math_narrow_bases:
        tmap = {"f32": "float32", "f64": "float64", "f128": "float128", "f32x": "float32x", "f64x": "float64x"}
        hits.append(f"glibc:math/test-{tmap[m_ts.group(1)]}-{tmap[m_ts.group(3)]}-{m_ts.group(2)}")
    return [h for h in hits if h in valid_glibc_ids]


def match_ltp_syscall(
    sc_name: str, runtest_entries: dict[str, list[tuple[str, str]]],
    family_stems: dict[str, list[str]], distinct_numbered: set[str],
) -> list[str]:
    """Match syscall/POSIX name to LTP runtest/(syscalls|syscalls-ipc):<tag>."""
    exact_pat = re.compile(rf"^{re.escape(sc_name)}(?:_\d+|0\d|[1-9]\d)?(?:_\d+|_64)?$")
    blocked = [dn for dn in distinct_numbered if dn != sc_name and dn.startswith(sc_name) and dn[len(sc_name):len(sc_name) + 1].isdigit()]
    stem_pats = [re.compile(rf"^{re.escape(st)}(?:_?\d+.*)?$") for st in family_stems.get(sc_name, ())]
    hits = []
    for fname in ("syscalls", "syscalls-ipc"):
        for tag, _ in runtest_entries.get(fname, ()):
            if tag.endswith("_16") or re.search(r"16_(?!64$)\d+$", tag):
                continue
            if (exact_pat.match(tag) and not any(tag == bp or tag.startswith((bp + "_", bp + "0")) for bp in blocked)) or any(sp.match(tag) for sp in stem_pats):
                hits.append(f"ltp:runtest/{fname}:{tag}")
    return sorted(set(hits))


def classify_glibc_symbol(name: str, subdirs: set[str], cls_rules: dict) -> tuple[str, str, str, str, str]:
    """Return (interface_family, service_mapping, scope_entry, delivery_status, note)."""
    if name in cls_rules["linux_specific_glibc_dispositions"]:
        return tuple(cls_rules["linux_specific_glibc_dispositions"][name])
    if name in cls_rules["symbol_family_overrides"]:
        fam, svc, entry = cls_rules["symbol_family_overrides"][name]
        return fam, svc, entry, "target_native", "-"
    chosen = next((s for s in cls_rules["subdir_priority"] if s in subdirs), sorted(subdirs)[0] if subdirs else "misc")
    fam, svc, entry = cls_rules["subdir_defaults"][chosen]
    if chosen in ("sunrpc", "nis", "hesiod"):
        return fam, svc, entry, "gap_out_of_scope", "历史 SunRPC/NIS/Hesiod 兼容符号（glibc 2.17 遗留）"
    if name.startswith("_"):
        if name.startswith("_IO_"):
            return "abi_internal_stdio", "libc-in-process", "glibc 与动态装载", "target_native", "glibc 内部 stdio ABI 符号"
        if name.endswith("_chk"):
            return "abi_internal_fortify", "libc-in-process", "glibc 与动态装载", "target_native", "glibc FORTIFY_SOURCE 检查符号"
        if name.startswith(("__isoc99_", "__isoc23_")):
            return "abi_internal_isoc", "libc-in-process", "glibc 与动态装载", "target_native", "glibc ISO C 标准版本重定向符号"
        return "abi_internal", "libc-in-process", "glibc 与动态装载", "target_native", "glibc 内部/编译器 ABI 符号"
    if name in ("fattach", "fdetach", "getmsg", "getpmsg", "putmsg", "putpmsg", "isastream"):
        return "streams_obsolete", "none-gap", "原生 POSIX/GNU", "gap_out_of_scope", "历史 STREAMS 占位符号（glibc 始终返回 ENOSYS）"
    return fam, svc, entry, "target_native", "-"


def main():
    ap = argparse.ArgumentParser(description="Generate krepi/0.1/F01/T07 frozen baseline checklist TSV.")
    for opt in ("--inputs", "--koine", "--manifest", "--rules", "--out"):
        ap.add_argument(opt, required=True, type=pathlib.Path)
    ap.add_argument("--summary-out", type=pathlib.Path)
    ap.add_argument("--af-unix", choices=("pending", "native", "linux"), default="native")
    ap.add_argument("--skip-hash-check", action="store_true")
    ap.add_argument("--skip-count-assertions", action="store_true")
    args = ap.parse_args()

    manifest = json.loads(args.manifest.read_text(encoding="utf-8"))
    cls_rules = json.loads((args.rules / "classification.json").read_text(encoding="utf-8"))
    lx_rules = json.loads((args.rules / "linux_syscalls.json").read_text(encoding="utf-8"))
    tm_rules = json.loads((args.rules / "test_match_rules.json").read_text(encoding="utf-8"))

    input_paths = (
        {e["id"]: args.inputs / e["relpath"] for e in manifest["upstream_inputs"]}
        if args.skip_hash_check else verify_inputs(manifest, args.inputs, args.koine)
    )
    entry_to_ver = parse_koine_scope_versions(manifest, args.koine)

    glibc = extract_glibc_data(input_paths["glibc_tarball"])
    ltp = extract_ltp_data(input_paths["ltp_tarball"])
    gnu = extract_gnu_utilities_and_tests(input_paths)
    posix_funcs = parse_posix_functions(input_paths["posix_functions_html"])
    posix_opts, posix_envc, glibc_opt_decl = parse_posix_options(
        input_paths["posix_unistd_html"], glibc["texts"]["posix_opt.h"], glibc["texts"]["unistd.h"]
    )
    libc_abi, libc_entries = parse_abilist_text(glibc["texts"]["libc.abilist"])
    libm_abi, libm_entries = parse_abilist_text(glibc["texts"]["libm.abilist"])
    linux_sc, glibc_nr, _ = parse_linux_syscalls(
        input_paths["linux_makefile_syscalls"].read_text(encoding="utf-8"),
        input_paths["linux_scripts_syscall_tbl"].read_text(encoding="utf-8"),
        glibc["texts"]["arch-syscall.h"],
    )

    opt_gaps = {o for o in posix_opts if glibc_opt_decl.get(o) in (None, "-1")}
    posix_set = {n for n, _ in posix_funcs}
    five_set = set(cls_rules["five_interfaces_excluded_symbols"])
    union_abi = set(libc_abi) | set(libm_abi)
    actual_counts = {
        "posix_option_total": len(posix_opts), "posix_option_supported": len(posix_opts) - len(opt_gaps),
        "posix_option_gap": len(opt_gaps), "posix_env_constants": len(posix_envc), "posix_interfaces": len(posix_funcs),
        "glibc_libc_abilist_entries": libc_entries, "glibc_libc_abilist_unique": len(libc_abi),
        "glibc_libm_abilist_entries": libm_entries, "glibc_libm_abilist_unique": len(libm_abi),
        "five_interfaces_excluded_symbols": len((union_abi - posix_set) & five_set),
        "linux_arm64_syscalls": len(linux_sc), "glibc_arch_syscall_nr": len(glibc_nr),
        "ltp_runtest_files": ltp["runtest_files_count"],
        "ltp_runtest_syscalls_rows": len(ltp["runtest_entries"].get("syscalls", ())),
        "ltp_open_posix_dirs": len(ltp["open_posix_dirs"]),
    }
    if not args.skip_count_assertions:
        exp = cls_rules["expected_adr0034_counts"]
        if set(exp) != set(actual_counts):
            raise SystemExit(f"ERROR: expected_adr0034_counts key mismatch: {sorted(set(exp) ^ set(actual_counts))}")
        mismatches = [f"{k}: got {actual_counts[k]}, expected {exp[k]}" for k in exp if actual_counts[k] != exp[k]]
        exp_utils = cls_rules["expected_gnu_utilities"]
        if len(gnu["utilities"]) != exp_utils:
            mismatches.append(f"gnu_utilities: got {len(gnu['utilities'])}, expected {exp_utils}")
        if mismatches:
            raise SystemExit("ERROR: ADR-0034 count verification FAILED (stop condition!):\n  " + "\n  ".join(mismatches))

    gap_in_abi = sorted((set(cls_rules["posix_gap_option_interfaces"]) | set(cls_rules["posix_2024_absent_in_glibc_242"])) & union_abi)
    if gap_in_abi:
        raise SystemExit(f"ERROR: POSIX gap table symbols unexpectedly present in glibc abilist: {gap_in_abi}")

    valid_test_ids = glibc["valid_glibc_ids"] | ltp["valid_ltp_ids"] | gnu["valid_bash_ids"] | gnu["valid_coreutils_ids"]
    bad_explicit = [
        f"{sym} -> glibc:{rel}"
        for sym, rels in tm_rules["glibc_explicit_family_tests"].items() for rel in rels
        if f"glibc:{rel}" not in valid_test_ids
    ] + [
        f"pin -> glibc:{rel}" for rel in tm_rules.get("glibc_test_pin_to_symbol", {}) if f"glibc:{rel}" not in valid_test_ids
    ] + [
        f"coreutils_alias:{cmd} -> coreutils:{mf}"
        for cmd, alias in tm_rules["coreutils_explicit_aliases"].items() for mf in alias.get("misc_files", ())
        if f"coreutils:{mf}" not in valid_test_ids
    ]
    if bad_explicit:
        raise SystemExit("ERROR: explicit test rule points to non-existent test IDs:\n  " + "\n  ".join(bad_explicit))

    distinct_numbered = set(tm_rules["ltp_distinct_numbered_syscalls"])
    protected_numbered = distinct_numbered | set(tm_rules.get("glibc_protected_numbered_apis", ())) | {s for s in union_abi if re.search(r"\d$", s)}
    known_ifaces = posix_set | union_abi | {n for _, n, _ in linux_sc}
    glibc_lookup = build_glibc_lookup(glibc["glibc_tests"], protected_numbered, tm_rules.get("glibc_test_pin_to_symbol", {}), known_ifaces)
    ltp_stems, consumers_map, kd58_related = tm_rules["ltp_syscall_family_stems"], cls_rules["consumers"], cls_rules.get("kd58_related_symbols", {})
    posix_skip_ltp, lx_skip_glibc = set(tm_rules.get("posix_skip_ltp_syscall", ())), set(tm_rules.get("linux_syscall_skip_glibc", ()))

    lx_sc_map: dict[str, tuple[str, str, str, str, str]] = {}
    for grp in lx_rules["groups"]:
        for sc in grp["syscalls"]:
            if sc in lx_sc_map:
                raise SystemExit(f"ERROR: duplicate syscall {sc} in linux_syscalls.json")
            lx_sc_map[sc] = (grp["family"], grp["service"], grp["status"], grp["layer"], grp.get("note", ""))
    lx_sc_notes = lx_rules.get("syscall_notes", {})

    def scope_ver(entry: str) -> str:
        if entry not in entry_to_ver:
            raise SystemExit(f"ERROR: scope_entry '{entry}' not found in pinned koine target-scope pages")
        return entry_to_ver[entry]

    def match_sym_tests(name: str, include_open_posix: bool, include_math: bool, skip_ltp: bool = False) -> list[str]:
        tids = list(glibc_lookup.get(name, ())) + [f"glibc:{r}" for r in tm_rules["glibc_explicit_family_tests"].get(name, ())]
        if include_open_posix:
            tids.extend(ltp["open_posix"].get(name, ()))
        if include_math:
            tids.extend(match_math_func(name, glibc["math_bases"], glibc["math_narrow_bases"], glibc["valid_glibc_ids"]))
        if not skip_ltp:
            tids.extend(match_ltp_syscall(name, ltp["runtest_entries"], ltp_stems, distinct_numbered))
        return tids

    af_unix_status = {"native": "target_native", "linux": "gap_native_linux_only", "pending": "pending_owner_af_unix"}[args.af_unix]
    rows: list[dict[str, object]] = []

    def add_row(domain, name, src, skind, fam, svc, entry, status, layer, consumers, tids, notes):
        svc_items = [s for s in (svc.split(";") if isinstance(svc, str) else svc) if s]
        if not svc_items or len(svc_items) != len(set(svc_items)) or any(not re.fullmatch(r"[a-z0-9-]+", s) for s in svc_items):
            raise SystemExit(f"ERROR: invalid service_mapping '{svc}' for {domain}:{name}")
        rows.append({
            "item_key": f"{domain}:{name}", "domain": domain, "interface_name": name, "source_spec": src,
            "symbol_kind": skind, "interface_family": fam, "service_mapping": svc_items, "scope_entry": entry,
            "scope_version": scope_ver(entry), "delivery_status": status, "matrix_layer": layer,
            "consumers": sorted(set(consumers)), "test_ids": sorted(set(tids)), "notes": notes,
        })

    # Domain 1: posix_option
    for opt in sorted(posix_opts):
        raw_val, is_gap = glibc_opt_decl.get(opt), opt in opt_gaps
        if opt not in cls_rules["posix_option_overrides"]:
            raise SystemExit(f"ERROR: POSIX option {opt} missing from posix_option_overrides")
        fam, svc, entry, note = cls_rules["posix_option_overrides"][opt]
        sc = posix_option_to_sc(opt)
        tids = list(glibc["glibc_sysconf_tests"].get(sc, ()))
        if sc in ltp["ltp_sysconf_sc"] and "ltp:runtest/syscalls:sysconf01" in valid_test_ids:
            tids.append("ltp:runtest/syscalls:sysconf01")
        add_row(
            "posix_option", opt, f"posix-2024:unistd.h+{'glibc=' + raw_val if raw_val is not None else 'glibc=undeclared'}",
            "option", fam, svc, entry, "gap_option_unsupported" if is_gap else "target_native",
            "native_gap" if is_gap else "native_core", (), tids, note,
        )

    # Domain 2: posix_interface
    for name, kind in sorted(posix_funcs, key=lambda x: x[0]):
        notes_parts: list[str] = []
        if name in cls_rules["posix_gap_option_interfaces"]:
            fam, opt_name = cls_rules["posix_gap_option_interfaces"][name]
            svc, entry, status, layer, skind = "none-gap", "原生 POSIX/GNU", "gap_option_unsupported", "native_gap", kind
            src = "posix-2024:functions.html+absent_in_glibc-2.42"
            notes_parts.append(f"ADR-0034 决策 8 缺口选项 {opt_name}")
        elif name in cls_rules["posix_2024_absent_in_glibc_242"]:
            fam, svc, entry, reason = cls_rules["posix_2024_absent_in_glibc_242"][name]
            status, layer, skind = "gap_baseline_version", "native_gap", kind
            src = "posix-2024:functions.html+absent_in_glibc-2.42"
            notes_parts.append(f"KD-318(c)(2) 缺口（基线版本所限）：{reason}")
        elif name in libc_abi or name in libm_abi:
            ver, lib = (libc_abi[name][0], "libc.abilist") if name in libc_abi else (libm_abi[name][0], "libm.abilist")
            src, skind = f"posix-2024:functions.html+glibc-2.42:{lib}@{ver}", kind
            fam, svc, entry, status, note0 = classify_glibc_symbol(name, glibc["sym_to_subdirs"].get(name, set()), cls_rules)
            if note0 != "-":
                notes_parts.append(note0)
            layer = "native_gap" if status != "target_native" else "native_core"
        else:
            src, skind, status, layer = "posix-2024:functions.html+glibc-2.42:header_or_nonshared", "macro_or_nonshared", "target_native", "native_core"
            if name in cls_rules["posix_header_or_nonshared"]:
                fam, svc, entry = cls_rules["posix_header_or_nonshared"][name]
            elif name.startswith("atomic_"):
                fam, svc, entry = "atomics_c11", "compiler-builtin", "glibc 与动态装载"
            elif re.match(r"^(?:(?:be|le)(?:16|32|64)toh|hto(?:be|le)(?:16|32|64))$", name):
                fam, svc, entry = "endian_macros", "libc-in-process", "glibc 与动态装载"
            else:
                raise SystemExit(f"ERROR: unclassified non-abilist POSIX interface: {name}")

        if name in cls_rules["af_unix_kd318a_symbols"]:
            notes_parts.append(cls_rules["af_unix_kd318a_symbols"][name])
            if name == "socketpair":
                status, layer = af_unix_status, "native_gap" if af_unix_status == "gap_native_linux_only" else "native_core"
        elif name in cls_rules["af_unix_note_only_symbols"]:
            notes_parts.append(cls_rules["af_unix_note_only_symbols"][name])
        if name in cls_rules["kd58_pi_symbols"]:
            notes_parts.append("KD-58：PTHREAD_PRIO_INHERIT 冲突（2026-10-13 ENOTSUP vs ADR-0034 决策 8，DEFERRED 至 0.2 实例化 Q-046）")
        if name in kd58_related:
            notes_parts.append(kd58_related[name])
        add_row(
            "posix_interface", name, src, skind, fam, svc, entry, status, layer, consumers_map.get(name, ()),
            match_sym_tests(name, True, name in libm_abi or fam == "math_fenv", name in posix_skip_ltp),
            "；".join(notes_parts) if notes_parts else "-",
        )

    # Domain 3: gnu_extension
    for name in sorted((union_abi - posix_set) - five_set):
        (ver, stype), lib_tag = (libc_abi[name], "libc.abilist") if name in libc_abi else (libm_abi[name], "libm.abilist")
        fam, svc, entry, status, note0 = classify_glibc_symbol(name, glibc["sym_to_subdirs"].get(name, set()), cls_rules)
        notes_parts = ([] if note0 == "-" else [note0]) + ([kd58_related[name]] if name in kd58_related else [])
        layer = "native_gap" if status != "target_native" else ("native_abi_internal" if name.startswith("_") else "native_extended")
        add_row(
            "gnu_extension", name, f"glibc-2.42:{lib_tag}@{ver}", "function" if stype == "F" else "data",
            fam, svc, entry, status, layer, consumers_map.get(name, ()),
            match_sym_tests(name, False, name in libm_abi), "；".join(notes_parts) if notes_parts else "-",
        )

    # Domain 4: linux_syscall
    for nr, name, _ in sorted(linux_sc, key=lambda x: (x[0], x[1])):
        if name not in lx_sc_map:
            raise SystemExit(f"ERROR: Linux syscall {nr}:{name} missing from linux_syscalls.json")
        fam, svc, status, layer, grp_note = lx_sc_map[name]
        in_glibc = nr in glibc_nr and glibc_nr[nr] == name
        src = f"linux-6.18.55:syscall_64.tbl#{nr}+glibc-2.42:arch-syscall.h" if in_glibc else f"linux-6.18.55:syscall_64.tbl#{nr}"
        notes_parts = (
            (["Linux 6.18 新增调用，glibc 2.42 arch-syscall.h 尚未收录"] if not in_glibc else [])
            + ([grp_note] if grp_note else [])
            + ([lx_sc_notes[name]] if name in lx_sc_notes else [])
            + ([
                "Linux 初始排除标记（OD-K213 认可为初始标记，非最终排除；0.8 实例化 Q-097 照问 io_uring/bpf/perf/密钥环/内核模块/ptrace，最终各层于 0.9 实例化冻结，ADR-0052 决策 16）"
                if layer == "linux_gap"
                else "Linux 初始静态分层（最终各层行于 0.9 实例化冻结，ADR-0052 决策 16）"
            ])
        )
        tids = match_ltp_syscall(name, ltp["runtest_entries"], ltp_stems, distinct_numbered) + ([] if name in lx_skip_glibc else list(glibc_lookup.get(name, ())))
        add_row("linux_syscall", name, src, "syscall", fam, svc, "Linux 兼容", status, layer, consumers_map.get(name, ()), tids, "；".join(notes_parts) if notes_parts else "-")

    # Domain 5: gnu_utility
    extra_pkg_notes, cu_aliases = tm_rules["gnu_extra_packages_upstream_test_dirs"], tm_rules["coreutils_explicit_aliases"]
    for cmd, pkg, skind, note0 in sorted(gnu["utilities"], key=lambda x: (x[1], x[0])):
        tids, notes_parts = [], [] if note0 == "-" else [note0]
        if pkg.startswith("bash-"):
            if cmd in ("bash", "sh"):
                tids.extend(gnu["bash_tests"])
                if "ltp:runtest/commands:shell_test01" in valid_test_ids:
                    tids.append("ltp:runtest/commands:shell_test01")
        elif pkg.startswith("coreutils-"):
            tids.extend(gnu["cu_by_dir"].get(cmd, ()))
            tids.extend(gnu["cu_by_print_ver"].get(cmd, ()))
            alias = cu_aliases.get(cmd, {})
            if "dir" in alias:
                tids.extend(gnu["cu_by_dir"].get(alias["dir"], ()))
            if "cksum_prefix" in alias:
                tids.extend(cf for cf in gnu["cu_cksum_files"] if cf.split("/")[-1].startswith(alias["cksum_prefix"]))
            tids.extend(f"coreutils:{mf}" for mf in alias.get("misc_files", ()))
            tids.extend(f"ltp:runtest/commands:{t}" for t, _ in ltp["runtest_entries"].get("commands", ()) if re.fullmatch(rf"{re.escape(cmd)}0\d+_sh", t))
        elif pkg in extra_pkg_notes:
            notes_parts.append(extra_pkg_notes[pkg])
        add_row(
            "gnu_utility", cmd, f"gnu:{pkg}", skind, "shell_coreutils", "userspace-utility", "终端、shell 与本机工具链",
            "target_native", "native_core" if skind != "utility_script" else "native_extended",
            [], tids, "；".join(notes_parts) if notes_parts else "-",
        )

    rows.sort(key=lambda r: (DOMAIN_ORDER[r["domain"]], r["item_key"]))
    seen_keys, invalid_emitted = set(), []
    for r in rows:
        k = str(r["item_key"])
        if k in seen_keys:
            raise SystemExit(f"ERROR: duplicate item_key {k}")
        seen_keys.add(k)
        invalid_emitted.extend(f"{k} -> {tid}" for tid in r["test_ids"] if tid not in valid_test_ids)
    if invalid_emitted:
        raise SystemExit(f"ERROR: emitted {len(invalid_emitted)} test_ids absent from pinned inputs! Sample: {invalid_emitted[:10]}")

    args.out.parent.mkdir(parents=True, exist_ok=True)
    lines = ["\t".join(COLUMNS)]
    for r in rows:
        r_out = dict(r, test_match_status="matched" if r["test_ids"] else UNMATCHED_LABEL)
        fields = [
            tsv_escape_list(list(r_out[c])) if c in LIST_COLUMNS
            else (tsv_escape_scalar(str(r_out[c])) if c == "notes" else tsv_escape_literal(str(r_out[c])))
            for c in COLUMNS
        ]
        lines.append("\t".join(fields))

    payload = ("\n".join(lines) + "\n").encode("utf-8")
    args.out.write_bytes(payload)
    summary = {
        "total_rows": len(rows), "output_bytes": len(payload), "output_sha256": hashlib.sha256(payload).hexdigest(),
        "adr0034_verified_counts": actual_counts,
        "by_domain": dict(Counter(r["domain"] for r in rows)),
        "matched_by_domain": dict(Counter(r["domain"] for r in rows if r["test_ids"])),
        "by_delivery_status": dict(Counter(r["delivery_status"] for r in rows)),
        "by_matrix_layer": dict(Counter(r["matrix_layer"] for r in rows)),
        "valid_upstream_test_universe": len(valid_test_ids),
    }
    if args.summary_out:
        args.summary_out.parent.mkdir(parents=True, exist_ok=True)
        args.summary_out.write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
