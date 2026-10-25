"""Check that Markdown math uses the delimiters and characters GitHub renders unchanged."""

from __future__ import annotations

import re

FENCE = re.compile(r"^\s*(`{3,}|~{3,})(.*)$")
CODE_SPAN = re.compile(r"(`+)(.+?)(?<!`)\1(?!`)")
ESCAPE = re.compile(r"\\[!-/:-@\[-`{-~]")
FORBIDDEN = "*|<>&~`"
HEADING = re.compile(r"^\s{0,3}#{1,6}\s")
LIST_ITEM = re.compile(r"^\s*(?:[-+*]|\d+[.)])\s")
LINK_TEXT = re.compile(r"\[[^\]]*\$[^\]]*\]\(")
# Macros GitHub's math renderer refuses (matched as prefixes, as GitHub does) and its
# rendering budget: one unit per formula and per "{", 2000 per document, 1000 per formula.
DISALLOWED = ("DeclareMathOperator", "DeclarePairedDelimiters", "renewtagform", "newtagform", "colorbox",
              "fcolorbox", "hphantom", "vphantom", "phantom", "operatorname", "Newextarrow", "definecolor",
              "mathchoice", "unicode", "mmlToken")
BUDGET, FORMULA_BUDGET = 2000, 1000


def mask(line: str) -> str:
    """Replace code spans and escaped dollar signs by `x`, keeping every position."""
    return CODE_SPAN.sub(lambda m: "x" * len(m[0]), line).replace("\\$", "xx")


def disallowed(content: str) -> list[str]:
    """Return the GitHub-refused macros in a formula, with a replacement hint."""
    return [f"GitHub does not render \\{name}" + ("; write \\mathop{\\mathrm{...}}" if name == "operatorname" else "")
            for name in DISALLOWED if "\\" + name in content]


def units(content: str) -> int:
    """Return the share of GitHub's rendering budget that one formula uses."""
    return content.count("{") + 1


def inline_formulas(line: str) -> list[str]:
    """Return the inline formulas of a prose line whose delimiters pair up."""
    masked = mask(line)
    marks = [i for i, c in enumerate(masked) if c == "$"]
    if "$$" in masked or len(marks) % 2:
        return []
    return [line[start + 1 : end] for start, end in zip(marks[::2], marks[1::2])]


def inline_math_errors(line: str) -> list[str]:
    """Return the notation errors of the inline math on one prose line."""
    masked = mask(line)
    if "$$" in masked:
        return ["display math uses a ```math block, not $$"]
    marks = [i for i, c in enumerate(masked) if c == "$"]
    if len(marks) % 2:
        return ["unpaired $; put a literal dollar sign in a code span"]
    errors = []
    for start, end in zip(marks[::2], marks[1::2]):
        content = line[start + 1 : end]
        shown = f"${content}$"
        before = masked[start - 1] if start else " "
        after = masked[end + 1] if end + 1 < len(masked) else " "
        if not (before.isspace() or before == "("):
            errors.append(f"{shown}: the opening $ must follow a space, '(' or the line start")
        if content.endswith(")") and after == ")":
            errors.append(f"{shown}: a formula ending in ')' must not be followed by ')'")
        if after.isascii() and (after.isalnum() or after == "_"):
            errors.append(f"{shown}: the closing $ must not be followed by a letter, digit or '_'")
        if not content or content[0].isspace() or content[-1].isspace():
            errors.append(f"{shown}: no space just inside the $ delimiters")
        if escape := ESCAPE.search(content):
            errors.append(f"{shown}: Markdown changes '{escape[0]}'; use a named command")
        if forbidden := "".join(c for c in FORBIDDEN if c in content):
            errors.append(f"{shown}: inline math must not contain {forbidden}")
        if not content.isascii():
            errors.append(f"{shown}: use TeX commands instead of non-ASCII characters")
        if "\\begin" in content:
            errors.append(f"{shown}: environments such as \\begin{{...}} need a ```math block")
        errors.extend(f"{shown}: {error}" for error in disallowed(content))
    if marks and HEADING.match(line):
        errors.append("headings must not contain math")
    if LINK_TEXT.search(masked):
        errors.append("link text must not contain math")
    return errors


def punctuation(c: str) -> bool:
    return not c.isalnum() and not c.isspace()


def emphasis_errors(context: list[tuple[int, str]]) -> list[tuple[int, str]]:
    """Return where GitHub pairs `_` as emphasis across inline math.

    `context` holds the numbered lines of one paragraph, list item or table cell.
    Delimiters are classified by the CommonMark flanking rules."""
    text, masked, lines, math = "", "", [], []
    for number, line in context:
        if text:
            text, masked = text + "\n", masked + "\n"
            lines.append(number)
            math.append(None)
        line_masked = mask(line)
        spans: list[str | None] = [None] * len(line)
        marks = [i for i, c in enumerate(line_masked) if c == "$"]
        if len(marks) % 2 == 0:
            for start, end in zip(marks[::2], marks[1::2]):
                spans[start : end + 1] = [line[start : end + 1]] * (end + 1 - start)
        text, masked = text + line, masked + line_masked
        lines += [number] * len(line)
        math += spans
    errors = []
    openers: list[int] = []
    for run in re.finditer(r"_+", masked):
        start, end = run.span()
        before = text[start - 1] if start else "\n"
        after = text[end] if end < len(text) else "\n"
        left = not after.isspace() and (not punctuation(after) or before.isspace() or punctuation(before))
        right = not before.isspace() and (not punctuation(before) or after.isspace() or punctuation(after))
        opener = openers.pop() if right and (not left or punctuation(after)) and openers else None
        if opener is not None:
            if math[opener] or math[start]:
                first, second = math[opener] or "prose", math[start] or "prose"
                errors.append((lines[opener], f"GitHub reads the '_' in {first} and the '_' in {second} as emphasis; "
                               "avoid '_' after '}', ')' or ']', for example \\mathbb F_p or y_i^{...}"))
        elif left and (not right or punctuation(before)):
            openers.append(start)
    return errors


def check_math(text: str) -> list[tuple[int, str]]:
    """Return (line, message) for every math notation error in a Markdown document."""
    errors: list[tuple[int, str]] = []
    fence = None
    block: tuple[int, list[str]] | None = None
    context: list[tuple[int, str]] = []
    used = 0

    def spend(number: int, content: str) -> None:
        nonlocal used
        if units(content) > FORMULA_BUDGET:
            errors.append((number, f"a formula over GitHub's limit of {FORMULA_BUDGET} '{{' is not rendered"))
        if used <= BUDGET < used + units(content):
            errors.append((number, f"from this formula on, GitHub renders no math: a document may use {BUDGET} "
                                   "units, one per formula and one per '{'; split the document"))
        used += units(content)

    def flush() -> None:
        errors.extend(emphasis_errors(context))
        context.clear()

    for number, line in enumerate(text.splitlines(), 1):
        match = FENCE.match(line)
        if match and fence is None:
            flush()
            fence = match[1]
            block = (number, []) if match[2].strip() == "math" else None
            if block is not None and line[0].isspace():
                errors.append((number, "a math block inside a list item renders as code; end the list first"))
            continue
        if match and match[1][0] == fence[0] and len(match[1]) >= len(fence) and not match[2].strip():
            if block is not None:
                body = "\n".join(block[1]).strip()
                if not body:
                    errors.append((block[0], "empty math block"))
                elif not body.isascii():
                    errors.append((block[0], "use TeX commands instead of non-ASCII characters in math"))
                errors.extend((block[0], error) for error in disallowed(body))
                spend(block[0], body)
            fence = block = None
            continue
        if fence is not None:
            if block is not None:
                block[1].append(line)
            continue
        errors.extend((number, error) for error in inline_math_errors(line))
        for content in inline_formulas(line):
            spend(number, content)
        if not line.strip() or HEADING.match(line) or line.lstrip().startswith("|"):
            flush()
            cells = re.split(r"(?<!\\)\|", line) if line.lstrip().startswith("|") else [line]
            for cell in cells:
                errors.extend(emphasis_errors([(number, cell)]))
            continue
        if LIST_ITEM.match(line):
            flush()
        context.append((number, line))
    flush()
    return sorted(errors)
