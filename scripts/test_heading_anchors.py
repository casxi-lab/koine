"""Regression checks for GitHub's heading anchors (heading_anchors.py), which check-docs.py and check_metadata.py share:
the characters github-slugger drops, text in angle brackets that is no HTML tag, and the suffixes of repeated anchors
(koine/0.2/A00/T01 D3: K8, the anchor algorithm of 0.1's DD-110, and R1)."""
from __future__ import annotations

import importlib.util
from pathlib import Path
import unittest

import check_metadata
import heading_anchors
from heading_anchors import Slugger, heading_text, slug

ROOT = Path(__file__).resolve().parents[1]
_spec = importlib.util.spec_from_file_location("check_docs", Path(__file__).with_name("check-docs.py"))
_check_docs = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_check_docs)

# The headings of this repository whose anchors the start commit of koine/0.2/A00/T01 computed otherwise than
# github-slugger (progress/data/koine-0.2/a00-t01-d3-differences.tsv, K8 and R1): GitHub's anchor and the earlier one.
REAL = {
    "docs/decisions/0025-kalyx-foundation-interfaces.md": [("-项表示", "①-项表示"), ("-系数域-trait", "②-系数域-trait"),
                                                           ("-上下文-api", "③-上下文-api"), ("-错误种类", "④-错误种类")],
    "docs/proposals/kyto-keyboard-clamshell.md": [
        ("分立-ickailh-cpg135001d01-加-texas-instruments-tca8418", "分立-i²ckailh-cpg135001d01-加-texas-instruments-tca8418"),
        ("分立-ic-的输入路径", "分立-i²c-的输入路径")],
    "docs/proposals/kyto-keyboard-landscape.md": [
        ("分立-icalps-alpine-skqgabe010-加-texas-instruments-tca8418", "分立-i²calps-alpine-skqgabe010-加-texas-instruments-tca8418"),
        ("分立-ic-的输入路径", "分立-i²c-的输入路径")],
    "docs/proposals/kyto-power.md": [("s3-筛选-10串数r01-计算", "s3-筛选-10串数r01-⑥计算")],
    "progress/history/koine/2026-11-21-findings-plan-change.md": [
        ("两处写法", "两处写法㊳"), ("新任务-koine01g02t00", "新任务-koine01g02t00㊴㊷㊹㊺"),
        ("a02-的两行5253", "a02-的两行㊵㊶㊼㊽5253"), ("dd-36-与-dd-61", "dd-36-与-dd-61㊻㊾㊸")],
    "progress/history/krepi/2026-11-13-v00-t05-start.md": [("探针g-461决定-3", "探针g-461决定-3⑤")],
    "archive/templates/cas-proposal-record.md": [("cas-主题-序号标题", "cas--")],
}


def anchors_of(relative: str) -> tuple[set[str], set[str]]:
    """The heading anchors check_metadata.py and the anchors check-docs.py give a file of this repository."""
    body = _check_docs.prose((ROOT / relative).read_text(), Path(relative), [])
    return set(check_metadata.heading_anchors(body).values()), _check_docs.anchors(body)


class Slugs(unittest.TestCase):
    def test_the_anchors_links_use(self):
        # The examples of atlas/tests/lib/slug.test.ts.
        self.assertEqual(slug("0.2 前复核的已定输入（负责人 2026-11-08）"), "02-前复核的已定输入负责人-2026-11-08")
        self.assertEqual(slug("推荐默认（B01–B74）"), "推荐默认b01b74")
        self.assertEqual(slug("0.1 的重新实例化"), "01-的重新实例化")
        self.assertEqual(slug("kyto/0.1/H00 HIL 首版"), "kyto01h00-hil-首版")
        self.assertEqual(slug("ADR-0036：kyma 并入 kyto，HIL 归入 kyto"), "adr-0036kyma-并入-kytohil-归入-kyto")
        self.assertEqual(slug("Feature index"), "feature-index")

    def test_characters_github_slugger_drops(self):
        # K8: other numbers (circled digits, superscripts) are dropped; \w kept them before.
        self.assertEqual(slug("① 项表示"), "-项表示")
        self.assertEqual(slug("分立 I²C"), "分立-ic")
        self.assertEqual(slug("两处写法㊳"), "两处写法")
        # Letters, marks, digits, "_" and "-" stay; circled Latin letters are alphabetic and stay too.
        self.assertEqual(slug("Ⓐ x_y-z é 漢 ٣"), "ⓐ-x_y-z-é-漢-٣")
        self.assertEqual(slug("a b　c"), "abc")

    def test_repeated_anchors_skip_used_ones(self):
        # K8: github-slugger skips a suffixed anchor that a heading already has; the count alone gave "a-1" twice.
        slugger = Slugger()
        self.assertEqual([slugger.slug(text) for text in ("a", "a", "a-1", "a")], ["a", "a-1", "a-1-1", "a-2"])
        slugger = Slugger()
        self.assertEqual([slugger.slug(text) for text in ("a-1", "a", "a")], ["a-1", "a", "a-2"])
        self.assertEqual(heading_anchors.heading_anchors("# 改动\n\n## 改动\n\n## 改动\n"), {1: "改动", 3: "改动-1", 5: "改动-2"})


class HeadingText(unittest.TestCase):
    def test_angle_brackets_that_are_no_tag_stay(self):
        # R1: archive/templates/cas-proposal-record.md:1; <主题> is no HTML tag and GitHub shows it as text.
        self.assertEqual(heading_text("CAS-<主题>-<序号>：<标题>"), "CAS-<主题>-<序号>：<标题>")
        self.assertEqual(slug(heading_text("CAS-<主题>-<序号>：<标题>")), "cas-主题-序号标题")
        self.assertEqual(slug(heading_text("a < b > c")), "a--b--c")

    def test_html_is_dropped(self):
        self.assertEqual(heading_text('<a id="x"></a>甲<br/>乙<!-- 注 --><span class=\'k\'>丙</span>'), "甲乙丙")
        self.assertEqual(heading_text("<?php x ?>甲<!DOCTYPE html><![CDATA[y]]>"), "甲")

    def test_links_code_and_escapes(self):
        self.assertEqual(heading_text("[ADR-0042](../decisions/0042.md) 与 ![图](x.png)"), "ADR-0042 与 图")
        self.assertEqual(heading_text("`Vec<T>` 与 `` a`b ``"), "Vec<T> 与 a`b")
        self.assertEqual(heading_text("<https://example.com/a> 与 <x@example.com>"), "https://example.com/a 与 x@example.com")
        self.assertEqual(heading_text(r"\<b> 与 \*"), "<b> 与 *")
        self.assertEqual(slug(heading_text("`Vec<T>`")), "vect")


class SharedAlgorithm(unittest.TestCase):
    def test_check_docs_and_check_metadata_use_it(self):
        self.assertIs(check_metadata.heading_anchors, heading_anchors.heading_anchors)
        body = '# 甲\n\n<a id="x"></a>\n\n## ① 乙\n\n## ① 乙\n\n## -乙-1\n'
        self.assertEqual(_check_docs.anchors(body), {"甲", "x", "-乙", "-乙-1", "-乙-1-1"})

    def test_the_headings_of_this_repository(self):
        for relative, pairs in REAL.items():
            with self.subTest(relative=relative):
                for found in anchors_of(relative):
                    for github, earlier in pairs:
                        self.assertIn(github, found)
                        self.assertNotIn(earlier, found)


if __name__ == "__main__":
    unittest.main()
