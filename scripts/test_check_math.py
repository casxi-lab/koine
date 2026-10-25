"""Regression checks for the Markdown math notation rules."""
import unittest

from check_math import check_math, inline_math_errors


class InlineMath(unittest.TestCase):
    def test_accepts_markdown_safe_math(self):
        for line in (
            r"For $q \gt 0$, $M(f) \le \lVert f \rVert_2$ holds.",
            r"($x$, $y$) and $x$-axis, $\lbrace 1, 2 \rbrace$: done",
            r"($f(x) + 1$), $f(x)$] and $[0, 1)$.",
            r"`solve(x^2 = 2, x)` returns $\pm\sqrt{2}$; costs `$5` or \$5.",
            r"当 $n \ge 1$ 时， $x$ 为整数，记作 $y$。",
        ):
            self.assertEqual(inline_math_errors(line), [], line)

    def test_rejects_unsafe_math(self):
        for line, message in (
            ("$a*b$", "must not contain *"),
            (r"$\lvert x | y$", "must not contain |"),
            ("$x<y$", "must not contain <"),
            (r"$\{1\}$", r"Markdown changes '\{'"),
            (r"$a \\ b$", r"Markdown changes '\\'"),
            ("$Γ(z)$", "non-ASCII"),
            ("$x$s", "closing $"),
            ("($f(x)$)", "followed by ')'"),
            ("时，$x$", "opening $"),
            ("$ x$", "no space"),
            ("$x + 1", "unpaired $"),
            ("$$x$$", "```math"),
            ("## The $x$ case", "headings"),
            ("[$x$](a.md)", "link text"),
            (r"$\begin{matrix} a \end{matrix}$", "```math block"),
        ):
            errors = inline_math_errors(line)
            self.assertTrue(any(message in error for error in errors), (line, errors))


class Emphasis(unittest.TestCase):
    def errors(self, text):
        return [error for error in check_math(text) if "emphasis" in error[1]]

    def test_rejects_underscores_that_github_pairs(self):
        for text in (
            r"A $y^{\mathrm{new}}_i$ and $x_{n}$ end",
            r"A $(x)_k + a_{ij}$ end",
            "Over $\\mathbb{F}_p$ the\ncoefficient $a_{ij}$ end",
        ):
            self.assertEqual(len(self.errors(text)), 1, text)
        self.assertEqual(self.errors("x\n\nOver $\\mathbb{F}_p$ the\ncoefficient $a_{ij}$")[0][0], 3)

    def test_accepts_underscores_that_github_keeps(self):
        for text in (
            r"$x_{n}$ and $y^{\mathrm{new}}_i$ end",
            r"$y_i^{\mathrm{new}}$ and $x_{n}$ end",
            r"$\lVert v \rVert_2$, $\sum_{k=1}^{n}$, $\mathbb{F}_p$ and $\mathbb{F}_q$",
            r"$\mathbb F_p$ and $a_{ij}$ and $\hat x_i$; a_b and snake_case_name",
            "Over $\\mathbb{F}_p$\n\n$a_{ij}$",
            "- $\\mathbb{F}_p$\n- $a_{ij}$",
            "| $\\mathbb{F}_p$ | $a_{ij}$ |",
            "Some _emphasis_ in prose and `code_with_(x)_k` near $a_{ij}$",
        ):
            self.assertEqual(self.errors(text), [], text)


class GitHubRenderer(unittest.TestCase):
    def test_rejects_disallowed_macros(self):
        self.assertTrue(any("\\mathop" in e for e in inline_math_errors(r"$\operatorname{lc}(f)$")))
        self.assertTrue(any("\\hphantom" in e for e in inline_math_errors(r"$a \hphantom{b}$")))
        self.assertEqual(inline_math_errors(r"$\mathop{\mathrm{lc}}\nolimits_x(f)$"), [])
        self.assertEqual(check_math("```math\n\\operatorname{Res}_y f\n```\n")[0][0], 1)

    def test_limits_the_rendering_budget(self):
        line = " ".join(["$x$"] * 100)
        self.assertEqual(check_math("\n".join([line] * 20)), [])
        errors = check_math("\n".join([line] * 20 + ["$y$"]))
        self.assertEqual([number for number, _ in errors], [21])
        self.assertIn("2000", errors[0][1])
        self.assertEqual(check_math("$" + "{" * 1000 + "x" + "}" * 1000 + "$")[0][0], 1)


class Blocks(unittest.TestCase):
    def test_checks_math_blocks_and_skips_code(self):
        text = "```text\n$x + 1\n```\n\n~~~math\n\\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}\n~~~\n\n```math\n```\n"
        self.assertEqual(check_math(text), [(9, "empty math block")])

    def test_rejects_math_blocks_in_list_items(self):
        self.assertEqual(check_math("- item $x$\n\n  ```math\n  x^2\n  ```\n")[0][0], 3)
        self.assertEqual(check_math("- item $x$\n\n```math\nx^2\n```\n"), [])

    def test_rejects_unicode_in_math_blocks(self):
        self.assertEqual(check_math("```math\nΓ(z)\n```\n")[0][0], 1)


if __name__ == "__main__":
    unittest.main()
