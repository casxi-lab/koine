#!/usr/bin/env python3
"""Self-contained unit tests for krepi/0.1/F01/T07 baseline generator.

Uses 100% synthetic minimal fixtures constructed dynamically inside temporary
directories (zero upstream archive excerpts, zero local paths).
Run with: `python3 -I -B test_generate.py -v`
"""
from __future__ import annotations

import hashlib
import io
import json
import pathlib
import subprocess
import sys
import tarfile
import tempfile
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import generate as gen  # noqa: E402

SCRIPT = pathlib.Path(__file__).resolve().parent / "generate.py"


def _write_tar(path: pathlib.Path, mode: str, files: dict[str, str]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with tarfile.open(path, mode) as tf:
        for name, content in sorted(files.items()):
            data = content.encode("utf-8")
            ti = tarfile.TarInfo(name=name)
            ti.size = len(data)
            tf.addfile(ti, io.BytesIO(data))


def _file_meta(path: pathlib.Path) -> tuple[int, str]:
    raw = path.read_bytes()
    return len(raw), hashlib.sha256(raw).hexdigest()


def build_synthetic_workspace(root: pathlib.Path) -> dict[str, pathlib.Path]:
    """Create a complete minimal synthetic input/koine/rules tree under root."""
    inp, koine, rules = root / "inputs", root / "koine", root / "rules"
    for d in (inp / "posix", inp / "linux", koine / "plans", rules):
        d.mkdir(parents=True, exist_ok=True)

    # Synthetic koine target-scope Markdown pages
    koine_manifest = {}
    for ver, entries in (
        ("0.7", ["glibc 与动态装载", "原生 POSIX/GNU", "网络与 TLS"]),
        ("0.8", ["终端、shell 与本机工具链"]),
        ("0.9", ["Linux 兼容"]),
    ):
        rel = f"plans/krepi-target-v{ver}.md"
        body = "本版的条目：\n| 条目 | 说明 |\n| --- | --- |\n" + "".join(f"| {e} | s |\n" for e in entries) + "退出门：\n"
        p = koine / rel
        p.write_text(body, encoding="utf-8")
        sz, sha = _file_meta(p)
        koine_manifest[rel] = {"version": ver, "size": sz, "sha256": sha}

    # Synthetic POSIX HTML files
    posix_names = [
        "open", "rand", "accept", "accept4", "socketpair", "renameat", "mlock", "wait", "scandir", "errno",
        "printf", "syslog", "fcntl", "fopen", "mmap", "realpath", "sprintf", "longjmp", "opendir", "wordexp",
    ]
    (inp / "posix/functions.html").write_text(
        "<ul>\n" + "".join(
            f'<li><a href="../functions/{n}.html" target="main"><i>{n}</i>()</a></li>\n' for n in posix_names
        ) + "</ul>\n",
        encoding="utf-8",
    )
    (inp / "posix/unistd.h.html").write_text(
        "<html><body><h3>Constants for Options and Option Groups</h3>"
        "<p>_POSIX_FSYNC</p><p>_POSIX_MONOTONIC_CLOCK</p><p>_POSIX_CHOWN_RESTRICTED</p>"
        "<p>_POSIX_SPORADIC_SERVER</p><p>_POSIX_V7_LP64_OFF64</p>"
        "<h3>Execution-Time Symbolic Constants</h3></body></html>\n",
        encoding="utf-8",
    )

    # Synthetic glibc tarball
    libc_syms = [
        ("2.17", "open"), ("2.17", "rand"), ("2.17", "accept"), ("2.17", "accept4"), ("2.17", "socketpair"),
        ("2.17", "renameat"), ("2.17", "mlock"), ("2.17", "wait"), ("2.17", "wait3"), ("2.17", "wait4"),
        ("2.17", "scandir"), ("2.17", "scandir64"), ("2.17", "mallinfo"), ("2.33", "mallinfo2"),
        ("2.17", "clone"), ("2.28", "renameat2"), ("2.27", "mlock2"), ("2.30", "getdents64"),
        ("2.17", "inotify_init"), ("2.17", "inotify_init1"), ("2.17", "epoll_create1"),
        ("2.17", "printf"), ("2.17", "syslog"), ("2.17", "fcntl"), ("2.17", "fopen"), ("2.17", "mmap"),
        ("2.17", "realpath"), ("2.17", "sprintf"), ("2.17", "longjmp"), ("2.17", "opendir"),
        ("2.17", "wordexp"), ("2.17", "_null_auth"),
    ]
    syscalls_def = [
        (15, "common", "fcntl"), (25, "common", "inotify_init"), (26, "common", "inotify_init1"),
        (55, "common", "fchown"), (61, "64", "getdents64"), (93, "common", "exit"), (116, "common", "syslog"),
        (202, "common", "accept"), (220, "common", "clone"), (242, "common", "accept4"), (435, "common", "clone3"), (499, "common", "toy_gap_sc"),
    ]
    _write_tar(inp / "glibc/glibc-toy.tar.xz", "w:xz", {
        "glibc-toy/sysdeps/unix/sysv/linux/bits/posix_opt.h": (
            "#define _POSIX_FSYNC 200809L\n#define _POSIX_MONOTONIC_CLOCK 0\n"
            "#define _POSIX_CHOWN_RESTRICTED 1\n#define _POSIX_SPORADIC_SERVER -1\n"
        ),
        "glibc-toy/posix/unistd.h": "#define _POSIX_VERSION 200809L\n",
        "glibc-toy/sysdeps/unix/sysv/linux/aarch64/libc.abilist": "".join(f"GLIBC_{v} {s} F\n" for v, s in libc_syms),
        "glibc-toy/sysdeps/unix/sysv/linux/aarch64/libm.abilist": "GLIBC_2.35 f32addf64x F\n",
        "glibc-toy/sysdeps/unix/sysv/linux/aarch64/arch-syscall.h": "".join(f"#define __NR_{n} {nr}\n" for nr, _, n in syscalls_def),
        "glibc-toy/math/libm-test-narrow-add.inc": "/* toy */\n",
        "glibc-toy/io/Versions": "libc {\n  GLIBC_2.17 {\n    open;\n  }\n}\n",
        "glibc-toy/socket/Versions": "libc {\n  GLIBC_2.17 {\n    accept; accept4; socketpair;\n  }\n}\n",
        "glibc-toy/stdio-common/Versions": "libc {\n  GLIBC_2.17 {\n    printf;\n  };\n};\n",
        "glibc-toy/sysdeps/ieee754/ldbl-opt/Versions": "libc {\n  GLIBC_2.17 {\n    printf;\n  };\n};\n",
        "glibc-toy/sunrpc/Versions": "libc {\n  GLIBC_2.17 {\n    _null_auth;\n  };\n};\n",
        "glibc-toy/io/Makefile": "tests-time64 += tst-open-time64\nxtests += tst-open-xtest\n",
        "glibc-toy/posix/Makefile": "tests := tst-sysconf tst-wait3 tst-wait4 wordexp-test\n",
        "glibc-toy/posix/tst-sysconf.c": "#define N(x) _SC_##x\nint a = N(MONOTONIC_CLOCK);\n",
        "glibc-toy/stdlib/Makefile": "tests := tst-rand48 tst-rand48-2 testrand\n",
        "glibc-toy/socket/Makefile": "tests := tst-accept4\n",
        "glibc-toy/stdio-common/Makefile": "tests := tst-renameat2 tst-printf-binary\n",
        "glibc-toy/libio/Makefile": "tests := tst-mmap-offend\n",
        "glibc-toy/dirent/Makefile": "tests := tst-scandir64 opendir-tst1\n",
        "glibc-toy/malloc/Makefile": "tests := tst-mallinfo2\n",
        "glibc-toy/misc/Makefile": "tests := tst-syslog\n",
        "glibc-toy/nptl/Makefile": "tests := tst-exit1\n",
        "glibc-toy/debug/Makefile": "tests := tst-longjmp_chk tst-realpath-chk tst-sprintf-fortify-1\n",
        "glibc-toy/sysdeps/unix/sysv/linux/Makefile": "ifeq ($(subdir),misc)\ntests += tst-mlock2 tst-clone3\nendif\n",
    })

    # Synthetic Linux syscall tables
    (inp / "linux/Makefile.syscalls").write_text("syscall_abis_64 += renameat\n", encoding="utf-8")
    (inp / "linux/scripts_syscall.tbl").write_text(
        "# toy\n" + "".join(f"{nr}\t{abi}\t{n}\tsys_{n}\n" for nr, abi, n in syscalls_def) + "999\t32\tonly32\tsys_only32\n",
        encoding="utf-8",
    )

    # Synthetic LTP tarball
    ltp_tags = [
        "sysconf01", "accept01", "accept4_01", "clone01", "clone301", "inotify_init1_01",
        "getdents01", "getdents02", "fchown01", "fchown01_16", "fchown01_64", "fchown16_01",
        "fcntl16", "fcntl16_64", "syslog11",
    ]
    _write_tar(inp / "ltp/ltp-toy.tar.xz", "w:xz", {
        "ltp-toy/testcases/open_posix_testsuite/conformance/interfaces/open/1-1.c": "/* toy */\n",
        "ltp-toy/testcases/kernel/syscalls/sysconf/sysconf01.c": "/* toy */ int s = _SC_FSYNC;\n",
        "ltp-toy/runtest/Makefile": "# toy\n",
        "ltp-toy/runtest/syscalls": "".join(f"{t} {t}\n" for t in ltp_tags),
    })

    # Synthetic GNU tarballs (all 7 packages)
    _write_tar(inp / "gnu/bash-toy.tar.gz", "w:gz", {"bash-toy/tests/run-toy": "#!/bin/sh\n", "bash-toy/tests/run-all": "#!/bin/sh\n"})
    _write_tar(inp / "gnu/coreutils-toy.tar.xz", "w:xz", {
        "coreutils-toy/build-aux/gen-lists-of-programs.sh": "normal_progs='\nfactor\nprintf\nsha1sum\n'\nbuild_if_possible_progs='\nstdbuf\nlibstdbuf.so\n'\n",
        "coreutils-toy/tests/factor/run.sh": "print_ver_ factor sha1sum printf\n",
        "coreutils-toy/tests/printf/basic.sh": "print_ver_ printf\n",
        "coreutils-toy/tests/misc/combo.sh": "print_ver_ printf\n",
        "coreutils-toy/tests/cksum/sha1sum.pl": "# toy\n",
    })
    _write_tar(inp / "gnu/grep-toy.tar.xz", "w:xz", {"grep-toy/src/Makefile.am": "bin_PROGRAMS = grep\nbin_SCRIPTS = egrep fgrep\n"})
    _write_tar(inp / "gnu/sed-toy.tar.xz", "w:xz", {"sed-toy/sed/local.mk": "bin_PROGRAMS += sed/sed\n"})
    _write_tar(inp / "gnu/gawk-toy.tar.xz", "w:xz", {"gawk-toy/Makefile.am": "bin_PROGRAMS = gawk\nbin_SCRIPTS = gawkbug\ninstall-exec-hook:\n\t$(LN_S) gawk awk$(EXEEXT)\n"})
    _write_tar(inp / "gnu/findutils-toy.tar.xz", "w:xz", {
        "findutils-toy/find/Makefile.am": "bin_PROGRAMS = find\n",
        "findutils-toy/xargs/Makefile.am": "bin_PROGRAMS = xargs\n",
        "findutils-toy/locate/Makefile.am": "bin_PROGRAMS = locate\nbin_SCRIPTS = updatedb\n",
    })
    _write_tar(inp / "gnu/diffutils-toy.tar.xz", "w:xz", {"diffutils-toy/src/Makefile.am": "bin_PROGRAMS = cmp diff\n"})

    upstream_specs = [
        ("posix_functions_html", "posix/functions.html"), ("posix_unistd_html", "posix/unistd.h.html"),
        ("glibc_tarball", "glibc/glibc-toy.tar.xz"), ("linux_makefile_syscalls", "linux/Makefile.syscalls"),
        ("linux_scripts_syscall_tbl", "linux/scripts_syscall.tbl"), ("ltp_tarball", "ltp/ltp-toy.tar.xz"),
        ("gnu_bash", "gnu/bash-toy.tar.gz"), ("gnu_coreutils", "gnu/coreutils-toy.tar.xz"),
        ("gnu_grep", "gnu/grep-toy.tar.xz"), ("gnu_sed", "gnu/sed-toy.tar.xz"),
        ("gnu_gawk", "gnu/gawk-toy.tar.xz"), ("gnu_findutils", "gnu/findutils-toy.tar.xz"),
        ("gnu_diffutils", "gnu/diffutils-toy.tar.xz"),
    ]
    manifest_p = root / "inputs.json"
    manifest_p.write_text(json.dumps({
        "schema_version": 1,
        "koine_target_scope_files": koine_manifest,
        "upstream_inputs": [{"id": uid, "relpath": rel, "size": _file_meta(inp / rel)[0], "sha256": _file_meta(inp / rel)[1]} for uid, rel in upstream_specs],
    }, ensure_ascii=False, indent=2), encoding="utf-8")

    (rules / "classification.json").write_text(json.dumps({
        "expected_adr0034_counts": {
            "posix_option_total": 4, "posix_option_supported": 3, "posix_option_gap": 1,
            "posix_env_constants": 1, "posix_interfaces": 20, "glibc_libc_abilist_entries": 32,
            "glibc_libc_abilist_unique": 32, "glibc_libm_abilist_entries": 1, "glibc_libm_abilist_unique": 1,
            "five_interfaces_excluded_symbols": 1, "linux_arm64_syscalls": 12, "glibc_arch_syscall_nr": 12,
            "ltp_runtest_files": 2, "ltp_runtest_syscalls_rows": 15, "ltp_open_posix_dirs": 1,
        },
        "expected_gnu_utilities": 22,
        "five_interfaces_excluded_symbols": ["epoll_create1"],
        "posix_gap_option_interfaces": {},
        "posix_2024_absent_in_glibc_242": {},
        "posix_header_or_nonshared": {"errno": ["stdlib_env", "libc-in-process", "glibc 与动态装载"]},
        "posix_option_overrides": {
            "_POSIX_FSYNC": ["file_io", "vfs-service", "原生 POSIX/GNU", "-"],
            "_POSIX_MONOTONIC_CLOCK": ["time_clock", "time-service", "原生 POSIX/GNU", "-"],
            "_POSIX_CHOWN_RESTRICTED": ["file_io", "vfs-service", "原生 POSIX/GNU", "-"],
            "_POSIX_SPORADIC_SERVER": ["scheduling", "none-gap", "原生 POSIX/GNU", "gap"],
        },
        "subdir_priority": ["socket", "io", "sysdeps:math", "stdio-common", "sunrpc", "misc"],
        "subdir_defaults": {
            "socket": ["sockets_net", "net-service", "网络与 TLS"],
            "io": ["file_io", "vfs-service", "原生 POSIX/GNU"],
            "sysdeps:math": ["math_fenv", "libc-in-process", "glibc 与动态装载"],
            "stdio-common": ["stdio_formatting", "libc-in-process;vfs-service", "glibc 与动态装载"],
            "sunrpc": ["legacy_rpc_nis", "none-gap", "原生 POSIX/GNU"],
            "misc": ["misc_system", "libc-in-process", "原生 POSIX/GNU"],
        },
        "symbol_family_overrides": {
            "socketpair": ["local_ipc", "pipe-provider", "原生 POSIX/GNU"],
            "renameat": ["file_io", "vfs-service", "原生 POSIX/GNU"],
            "renameat2": ["file_io", "vfs-service", "原生 POSIX/GNU"],
        },
        "af_unix_kd318a_symbols": {"socketpair": "KD-318(a) synthetic note"},
        "af_unix_note_only_symbols": {}, "kd58_pi_symbols": [], "kd58_related_symbols": {},
        "linux_specific_glibc_dispositions": {}, "consumers": {},
    }, ensure_ascii=False, indent=2), encoding="utf-8")

    (rules / "linux_syscalls.json").write_text(json.dumps({
        "groups": [
            {"family": "lx_toy", "service": "linux-compat-runtime", "status": "target_linux", "layer": "linux_smoke", "syscalls": [n for _, _, n in syscalls_def if n != "toy_gap_sc"]},
            {"family": "lx_toy_gap", "service": "none-gap", "status": "gap_out_of_scope", "layer": "linux_gap", "syscalls": ["toy_gap_sc"]},
        ],
        "syscall_notes": {},
    }, ensure_ascii=False, indent=2), encoding="utf-8")

    (rules / "test_match_rules.json").write_text(json.dumps({
        "ltp_syscall_family_stems": {"getdents64": ["getdents"]},
        "ltp_distinct_numbered_syscalls": ["accept4", "clone3", "inotify_init1", "renameat2", "mlock2", "wait4", "getdents64"],
        "glibc_protected_numbered_apis": ["rand48", "mallinfo2", "wait3"],
        "posix_skip_ltp_syscall": ["syslog"],
        "linux_syscall_skip_glibc": ["syslog", "exit"],
        "glibc_test_pin_to_symbol": {"misc/tst-clone3": ["clone"], "libio/tst-mmap-offend": ["fopen"]},
        "glibc_explicit_family_tests": {},
        "coreutils_explicit_aliases": {"sha1sum": {"cksum_prefix": "sha1sum"}},
        "gnu_extra_packages_upstream_test_dirs": {},
    }, ensure_ascii=False, indent=2), encoding="utf-8")
    return {"inputs": inp, "koine": koine, "manifest": manifest_p, "rules": rules}


def _run_cli(ws: dict[str, pathlib.Path], out: pathlib.Path, extra: list[str] | None = None) -> subprocess.CompletedProcess:
    cmd = [
        sys.executable, "-I", str(SCRIPT),
        "--inputs", str(ws["inputs"]), "--koine", str(ws["koine"]),
        "--manifest", str(ws["manifest"]), "--rules", str(ws["rules"]), "--out", str(out),
    ] + (extra or [])
    return subprocess.run(cmd, capture_output=True, text=True)


def _load_tsv(path: pathlib.Path) -> tuple[list[str], dict[str, dict[str, str]]]:
    lines = path.read_text(encoding="utf-8").splitlines()
    hdr = lines[0].split("\t")
    return hdr, {p[0]: dict(zip(hdr, p)) for l in lines[1:] if (p := l.split("\t"))}


class TestBaselineGenerator(unittest.TestCase):
    def test_deterministic_and_tsv_dialect_and_escaping(self):
        self.assertEqual(gen.tsv_escape_scalar(""), "-")
        self.assertEqual(gen.tsv_escape_scalar("-"), "-")
        self.assertEqual(gen.tsv_escape_literal("-"), r"\-")
        self.assertEqual(gen.tsv_escape_literal("a\\b\tc\nd\re"), r"a\\b\tc\nd\re")
        self.assertEqual(gen.tsv_escape_list([]), "-")
        self.assertEqual(gen.tsv_escape_list(["x;y", "-", "p\\q"]), r"x\;y;\-;p\\q")

        with tempfile.TemporaryDirectory() as td:
            root = pathlib.Path(td)
            ws = build_synthetic_workspace(root)
            out_a, out_b = root / "a.tsv", root / "b.tsv"
            res_a = _run_cli(ws, out_a)
            res_b = _run_cli(ws, out_b)
            self.assertEqual(res_a.returncode, 0, res_a.stderr)
            self.assertEqual(res_b.returncode, 0, res_b.stderr)
            raw_a, raw_b = out_a.read_bytes(), out_b.read_bytes()
            self.assertEqual(raw_a, raw_b)
            self.assertFalse(raw_a.startswith(b"\xef\xbb\xbf"))
            self.assertNotIn(b"\r", raw_a)
            self.assertTrue(raw_a.endswith(b"\n"))
            lines = raw_a.decode("utf-8").splitlines()
            self.assertTrue(all(len(l.split("\t")) == 15 for l in lines))

    def test_sha256_mismatch_and_scope_errors_fail(self):
        with tempfile.TemporaryDirectory() as td:
            root = pathlib.Path(td)
            ws = build_synthetic_workspace(root)
            (ws["inputs"] / "linux/Makefile.syscalls").write_text("tampered\n", encoding="utf-8")
            res = _run_cli(ws, root / "out.tsv")
            self.assertNotEqual(res.returncode, 0)
            self.assertIn("hash mismatch", res.stderr)

        with tempfile.TemporaryDirectory() as td:
            root = pathlib.Path(td)
            ws = build_synthetic_workspace(root)
            (ws["koine"] / "plans/krepi-target-v0.7.md").write_text("tampered\n", encoding="utf-8")
            res = _run_cli(ws, root / "out.tsv")
            self.assertNotEqual(res.returncode, 0)
            self.assertIn("hash mismatch", res.stderr)

        with tempfile.TemporaryDirectory() as td:
            root = pathlib.Path(td)
            ws = build_synthetic_workspace(root)
            cls_p = ws["rules"] / "classification.json"
            cls = json.loads(cls_p.read_text(encoding="utf-8"))
            cls["symbol_family_overrides"]["renameat"] = ["file_io", "vfs-service", "未登记条目"]
            cls_p.write_text(json.dumps(cls), encoding="utf-8")
            res = _run_cli(ws, root / "out.tsv")
            self.assertNotEqual(res.returncode, 0)
            self.assertIn("not found in pinned koine target-scope pages", res.stderr)

    def test_adr0034_count_mismatch_and_gap_overlap_fail(self):
        with tempfile.TemporaryDirectory() as td:
            root = pathlib.Path(td)
            ws = build_synthetic_workspace(root)
            cls_p = ws["rules"] / "classification.json"
            cls = json.loads(cls_p.read_text(encoding="utf-8"))
            cls["expected_adr0034_counts"]["posix_interfaces"] = 9999
            cls_p.write_text(json.dumps(cls), encoding="utf-8")
            res = _run_cli(ws, root / "out.tsv")
            self.assertNotEqual(res.returncode, 0)
            self.assertIn("posix_interfaces: got 20, expected 9999", res.stderr)

            cls["expected_adr0034_counts"]["posix_interfaces"] = 20
            cls["posix_gap_option_interfaces"]["open"] = ["file_io", "_POSIX_FAKE"]
            cls_p.write_text(json.dumps(cls), encoding="utf-8")
            res2 = _run_cli(ws, root / "out.tsv")
            self.assertNotEqual(res2.returncode, 0)
            self.assertIn("unexpectedly present in glibc abilist", res2.stderr)

    def test_forged_test_id_triggers_hard_assertion(self):
        with tempfile.TemporaryDirectory() as td:
            root = pathlib.Path(td)
            ws = build_synthetic_workspace(root)
            tm_p = ws["rules"] / "test_match_rules.json"
            tm = json.loads(tm_p.read_text(encoding="utf-8"))
            tm["glibc_explicit_family_tests"]["open"] = ["io/tst-does-not-exist"]
            tm_p.write_text(json.dumps(tm), encoding="utf-8")
            res = _run_cli(ws, root / "out.tsv")
            self.assertNotEqual(res.returncode, 0)
            self.assertIn("non-existent test IDs", res.stderr)

            tm["glibc_explicit_family_tests"].clear()
            tm["glibc_test_pin_to_symbol"]["misc/tst-fake-pin"] = ["clone"]
            tm_p.write_text(json.dumps(tm), encoding="utf-8")
            res2 = _run_cli(ws, root / "out.tsv")
            self.assertNotEqual(res2.returncode, 0)
            self.assertIn("non-existent test IDs", res2.stderr)

            del tm["glibc_test_pin_to_symbol"]["misc/tst-fake-pin"]
            tm["coreutils_explicit_aliases"]["printf"] = {"misc_files": ["tests/misc/does-not-exist.sh"]}
            tm_p.write_text(json.dumps(tm), encoding="utf-8")
            res3 = _run_cli(ws, root / "out.tsv")
            self.assertNotEqual(res3.returncode, 0)
            self.assertIn("non-existent test IDs", res3.stderr)

    def test_collisions_ltp16_sysconf_coreutils_math_and_scope(self):
        with tempfile.TemporaryDirectory() as td:
            root = pathlib.Path(td)
            ws = build_synthetic_workspace(root)
            out = root / "out.tsv"
            res = _run_cli(ws, out)
            self.assertEqual(res.returncode, 0, res.stderr)
            _, rows = _load_tsv(out)

            self.assertEqual((rows["posix_interface:open"]["interface_family"], rows["posix_interface:open"]["service_mapping"], rows["posix_interface:open"]["scope_entry"]), ("file_io", "vfs-service", "原生 POSIX/GNU"))
            self.assertEqual((rows["posix_interface:accept"]["interface_family"], rows["posix_interface:accept"]["service_mapping"], rows["posix_interface:accept"]["scope_entry"]), ("sockets_net", "net-service", "网络与 TLS"))
            self.assertEqual((rows["posix_interface:printf"]["interface_family"], rows["posix_interface:printf"]["service_mapping"], rows["posix_interface:printf"]["scope_entry"]), ("stdio_formatting", "libc-in-process;vfs-service", "glibc 与动态装载"))
            self.assertEqual((rows["gnu_extension:_null_auth"]["interface_family"], rows["gnu_extension:_null_auth"]["delivery_status"], rows["gnu_extension:_null_auth"]["matrix_layer"]), ("legacy_rpc_nis", "gap_out_of_scope", "native_gap"))

            for k, bad in (
                ("posix_interface:open", "glibc:io/tst-open-time64"),
                ("posix_interface:open", "glibc:io/tst-open-xtest"),
                ("posix_interface:rand", "glibc:stdlib/tst-rand48"),
                ("posix_interface:rand", "glibc:stdlib/tst-rand48-2"),
                ("posix_interface:longjmp", "glibc:debug/tst-longjmp_chk"),
                ("posix_interface:realpath", "glibc:debug/tst-realpath-chk"),
                ("posix_interface:sprintf", "glibc:debug/tst-sprintf-fortify-1"),
                ("posix_interface:mmap", "glibc:libio/tst-mmap-offend"),
                ("posix_interface:syslog", "ltp:runtest/syscalls:syslog11"),
                ("linux_syscall:syslog", "glibc:misc/tst-syslog"),
                ("linux_syscall:exit", "glibc:nptl/tst-exit1"),
                ("posix_interface:accept", "glibc:socket/tst-accept4"),
                ("linux_syscall:accept", "ltp:runtest/syscalls:accept4_01"),
                ("posix_interface:renameat", "glibc:stdio-common/tst-renameat2"),
                ("posix_interface:mlock", "glibc:misc/tst-mlock2"),
                ("posix_interface:wait", "glibc:posix/tst-wait3"),
                ("posix_interface:wait", "glibc:posix/tst-wait4"),
                ("gnu_extension:mallinfo", "glibc:malloc/tst-mallinfo2"),
                ("posix_interface:scandir", "glibc:dirent/tst-scandir64"),
                ("linux_syscall:clone3", "glibc:misc/tst-clone3"),
                ("linux_syscall:inotify_init", "ltp:runtest/syscalls:inotify_init1_01"),
            ):
                self.assertNotIn(bad, rows[k]["test_ids"], f"{k} should not match {bad}")
            for k, good in (
                ("posix_interface:printf", "glibc:stdio-common/tst-printf-binary"),
                ("posix_interface:opendir", "glibc:dirent/opendir-tst1"),
                ("posix_interface:wordexp", "glibc:posix/wordexp-test"),
                ("posix_interface:rand", "glibc:stdlib/testrand"),
                ("posix_interface:fopen", "glibc:libio/tst-mmap-offend"),
                ("posix_interface:syslog", "glibc:misc/tst-syslog"),
                ("linux_syscall:syslog", "ltp:runtest/syscalls:syslog11"),
                ("linux_syscall:fcntl", "ltp:runtest/syscalls:fcntl16"),
                ("linux_syscall:fcntl", "ltp:runtest/syscalls:fcntl16_64"),
                ("posix_interface:accept4", "glibc:socket/tst-accept4"),
                ("linux_syscall:accept4", "ltp:runtest/syscalls:accept4_01"),
                ("gnu_extension:mallinfo2", "glibc:malloc/tst-mallinfo2"),
                ("gnu_extension:scandir64", "glibc:dirent/tst-scandir64"),
                ("linux_syscall:clone", "glibc:misc/tst-clone3"),
                ("gnu_extension:clone", "glibc:misc/tst-clone3"),
                ("linux_syscall:inotify_init1", "ltp:runtest/syscalls:inotify_init1_01"),
                ("linux_syscall:getdents64", "ltp:runtest/syscalls:getdents01"),
                ("gnu_extension:f32addf64x", "glibc:math/test-float32-float64x-add"),
            ):
                self.assertIn(good, rows[k]["test_ids"], f"{k} should match {good}")

            fchown_tids = rows["linux_syscall:fchown"]["test_ids"].split(";")
            self.assertEqual(fchown_tids, ["ltp:runtest/syscalls:fchown01", "ltp:runtest/syscalls:fchown01_64"])

            self.assertEqual(rows["posix_option:_POSIX_FSYNC"]["test_ids"], "ltp:runtest/syscalls:sysconf01")
            self.assertEqual(rows["posix_option:_POSIX_MONOTONIC_CLOCK"]["test_ids"], "glibc:posix/tst-sysconf")
            self.assertEqual(rows["posix_option:_POSIX_CHOWN_RESTRICTED"]["test_ids"], "-")
            self.assertEqual(rows["posix_option:_POSIX_CHOWN_RESTRICTED"]["test_match_status"], gen.UNMATCHED_LABEL)

            self.assertEqual(rows["gnu_utility:sha1sum"]["test_ids"], "coreutils:tests/cksum/sha1sum.pl")
            self.assertEqual(rows["gnu_utility:printf"]["test_ids"], "coreutils:tests/misc/combo.sh;coreutils:tests/printf/basic.sh")
            self.assertNotIn("coreutils:tests/factor/run.sh", rows["gnu_utility:printf"]["test_ids"])
            self.assertEqual(rows["gnu_utility:printf"]["consumers"], "-")

            for util in ("grep", "egrep", "fgrep", "sed", "gawk", "awk", "gawkbug", "find", "xargs", "locate", "updatedb", "cmp", "diff"):
                self.assertIn(f"gnu_utility:{util}", rows)
            self.assertEqual(rows["posix_interface:open"]["scope_version"], "0.7")
            self.assertEqual(rows["gnu_utility:printf"]["scope_version"], "0.8")
            self.assertEqual(rows["linux_syscall:accept"]["scope_version"], "0.9")
            gap_sc = rows["linux_syscall:toy_gap_sc"]
            self.assertEqual((gap_sc["delivery_status"], gap_sc["matrix_layer"]), ("gap_out_of_scope", "linux_gap"))
            for tok in ("OD-K213 认可为初始标记", "非最终排除", "Q-097"):
                self.assertIn(tok, gap_sc["notes"])
            for bad in ("初始提议", "排除提议", "D2"):
                self.assertNotIn(bad, gap_sc["notes"])

    def test_af_unix_three_states(self):
        with tempfile.TemporaryDirectory() as td:
            root = pathlib.Path(td)
            ws = build_synthetic_workspace(root)
            for tag, extra, exp in (
                ("default", None, ("target_native", "native_core")),
                ("pending", ["--af-unix", "pending"], ("pending_owner_af_unix", "native_core")),
                ("native", ["--af-unix", "native"], ("target_native", "native_core")),
                ("linux", ["--af-unix", "linux"], ("gap_native_linux_only", "native_gap")),
            ):
                out = root / f"af_{tag}.tsv"
                res = _run_cli(ws, out, extra)
                self.assertEqual(res.returncode, 0, res.stderr)
                _, rows = _load_tsv(out)
                sp = rows["posix_interface:socketpair"]
                self.assertEqual((sp["delivery_status"], sp["matrix_layer"]), exp)
            self.assertEqual((root / "af_default.tsv").read_bytes(), (root / "af_native.tsv").read_bytes())

    def test_scope_version_errors_and_sysdeps_stack(self):
        mk = (
            "ifeq ($(subdir),posix)\n  ifeq ($(flag),yes)\n    tests += tst-inner\n"
            "  else\n    tests += tst-inner-else\n  endif\n  tests += tst-after-inner\n"
            "else ifeq ($(subdir),io)\n  tests += tst-elif-io\n"
            "else\n  tests += tst-fallback-misc\nendif\n"
            "ifneq (,$(filter $(subdir),posix nptl))\n  tests += tst-flt-nptl\nendif\n"
            "ifeq (,$(filter $(subdir),posix))\n  tests += tst-neg-flt\nendif\n"
            "tests += tst-top-misc\n"
        )
        self.assertEqual(gen.parse_sysdeps_makefile(mk), {
            ("posix", "tst-inner"), ("posix", "tst-inner-else"), ("posix", "tst-after-inner"),
            ("io", "tst-elif-io"), ("misc", "tst-fallback-misc"), ("nptl", "tst-flt-nptl"),
            ("misc", "tst-neg-flt"), ("misc", "tst-top-misc"),
        })
        with tempfile.TemporaryDirectory() as td:
            root = pathlib.Path(td)
            ws = build_synthetic_workspace(root)
            (ws["koine"] / "plans/krepi-target-v0.8.md").write_text(
                "本版的条目：\n| 条目 | 说明 |\n| --- | --- |\n| 原生 POSIX/GNU | dup |\n退出门：\n",
                encoding="utf-8",
            )
            manifest = json.loads(ws["manifest"].read_text(encoding="utf-8"))
            with self.assertRaises(SystemExit) as cm:
                gen.parse_koine_scope_versions(manifest, ws["koine"])
            self.assertIn("duplicate scope entry", str(cm.exception))


if __name__ == "__main__":
    unittest.main()
