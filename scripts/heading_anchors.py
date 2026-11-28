"""GitHub's anchors of Markdown headings, as check-docs.py and check_metadata.py compute them.

docs/governance/metadata.md writes heading anchors as "GitHub 由 Markdown 标题生成的锚点", and atlas/ computes them with
github-slugger (atlas/extractor/lib/slug.ts). This module computes the same anchors from the heading lines of a prose
body (check-docs.py's prose: front matter and fenced code blocks are empty lines):

- The heading text is what GitHub renders: inline links and images keep their text, code spans their content,
  autolinks their address; HTML tags (the raw HTML of CommonMark: open and closing tags, comments, processing
  instructions, declarations and CDATA) are dropped, while text in angle brackets that is no tag stays as text, and a
  backslash before ASCII punctuation is an escape.
- slug() lowercases the text, drops the characters github-slugger 2.0.0 drops and turns spaces into hyphens.
  REMOVED lists those code points: the ranges of github-slugger's regex.js (generated from Unicode 13.0: other numbers,
  punctuation except "-" and "_", symbols, controls, format and private-use characters, unassigned code points and
  separators except the space, less the alphabetic ones). atlas/tests/lib/slug.test.ts checks this list against the
  regex of the github-slugger that atlas/ installs.
- Slugger suffixes repeated anchors of one document as github-slugger does: -1, -2, … skipping anchors already used,
  so that a heading "a-1" after two headings "a" gets "a-1-1".
"""
from __future__ import annotations

import re

# Code points github-slugger 2.0.0 removes from a heading's text (hexadecimal, single or first-last).
REMOVED = (
    "0-1F 21-2C 2E-2F 3A-40 5B-5E 60 7B-A9 AB-B4 B6-B9 BB-BF D7 F7 2C2-2C5 2D2-2DF 2E5-2EB 2ED 2EF-2FF 375 "
    "378-379 37E 380-385 387 38B 38D 3A2 3F6 482 530 557-558 55A-55F 589-590 5BE 5C0 5C3 5C6 5C8-5CF 5EB-5EE "
    "5F3-60F 61B-61F 66A-66D 6D4 6DD-6DE 6E9 6FD-6FE 700-70F 74B-74C 7B2-7BF 7F6-7F9 7FB-7FC 7FE-7FF 82E-83F "
    "85C-85F 86B-89F 8B5 8C8-8D2 8E2 964-965 970 984 98D-98E 991-992 9A9 9B1 9B3-9B5 9BA-9BB 9C5-9C6 9C9-9CA "
    "9CF-9D6 9D8-9DB 9DE 9E4-9E5 9F2-9FB 9FD 9FF-A00 A04 A0B-A0E A11-A12 A29 A31 A34 A37 A3A-A3B A3D A43-A46 "
    "A49-A4A A4E-A50 A52-A58 A5D A5F-A65 A76-A80 A84 A8E A92 AA9 AB1 AB4 ABA-ABB AC6 ACA ACE-ACF AD1-ADF "
    "AE4-AE5 AF0-AF8 B00 B04 B0D-B0E B11-B12 B29 B31 B34 B3A-B3B B45-B46 B49-B4A B4E-B54 B58-B5B B5E B64-B65 "
    "B70 B72-B81 B84 B8B-B8D B91 B96-B98 B9B B9D BA0-BA2 BA5-BA7 BAB-BAD BBA-BBD BC3-BC5 BC9 BCE-BCF BD1-BD6 "
    "BD8-BE5 BF0-BFF C0D C11 C29 C3A-C3C C45 C49 C4E-C54 C57 C5B-C5F C64-C65 C70-C7F C84 C8D C91 CA9 CB4 "
    "CBA-CBB CC5 CC9 CCE-CD4 CD7-CDD CDF CE4-CE5 CF0 CF3-CFF D0D D11 D45 D49 D4F-D53 D58-D5E D64-D65 D70-D79 "
    "D80 D84 D97-D99 DB2 DBC DBE-DBF DC7-DC9 DCB-DCE DD5 DD7 DE0-DE5 DF0-DF1 DF4-E00 E3B-E3F E4F E5A-E80 E83 "
    "E85 E8B EA4 EA6 EBE-EBF EC5 EC7 ECE-ECF EDA-EDB EE0-EFF F01-F17 F1A-F1F F2A-F34 F36 F38 F3A-F3D F48 "
    "F6D-F70 F85 F98 FBD-FC5 FC7-FFF 104A-104F 109E-109F 10C6 10C8-10CC 10CE-10CF 10FB 1249 124E-124F 1257 "
    "1259 125E-125F 1289 128E-128F 12B1 12B6-12B7 12BF 12C1 12C6-12C7 12D7 1311 1316-1317 135B-135C 1360-137F "
    "1390-139F 13F6-13F7 13FE-1400 166D-166E 1680 169B-169F 16EB-16ED 16F9-16FF 170D 1715-171F 1735-173F "
    "1754-175F 176D 1771 1774-177F 17D4-17D6 17D8-17DB 17DE-17DF 17EA-180A 180E-180F 181A-181F 1879-187F "
    "18AB-18AF 18F6-18FF 191F 192C-192F 193C-1945 196E-196F 1975-197F 19AC-19AF 19CA-19CF 19DA-19FF 1A1C-1A1F "
    "1A5F 1A7D-1A7E 1A8A-1A8F 1A9A-1AA6 1AA8-1AAF 1AC1-1AFF 1B4C-1B4F 1B5A-1B6A 1B74-1B7F 1BF4-1BFF 1C38-1C3F "
    "1C4A-1C4C 1C7E-1C7F 1C89-1C8F 1CBB-1CBC 1CC0-1CCF 1CD3 1CFB-1CFF 1DFA 1F16-1F17 1F1E-1F1F 1F46-1F47 "
    "1F4E-1F4F 1F58 1F5A 1F5C 1F5E 1F7E-1F7F 1FB5 1FBD 1FBF-1FC1 1FC5 1FCD-1FCF 1FD4-1FD5 1FDC-1FDF 1FED-1FF1 "
    "1FF5 1FFD-203E 2041-2053 2055-2070 2072-207E 2080-208F 209D-20CF 20F1-2101 2103-2106 2108-2109 2114 "
    "2116-2118 211E-2123 2125 2127 2129 212E 213A-213B 2140-2144 214A-214D 214F-215F 2189-24B5 24EA-2BFF 2C2F "
    "2C5F 2CE5-2CEA 2CF4-2CFF 2D26 2D28-2D2C 2D2E-2D2F 2D68-2D6E 2D70-2D7E 2D97-2D9F 2DA7 2DAF 2DB7 2DBF 2DC7 "
    "2DCF 2DD7 2DDF 2E00-2E2E 2E30-3004 3008-3020 3030 3036-3037 303D-3040 3097-3098 309B-309C 30A0 30FB "
    "3100-3104 3130 318F-319F 31C0-31EF 3200-33FF 4DC0-4DFF 9FFD-9FFF A48D-A4CF A4FE-A4FF A60D-A60F A62C-A63F "
    "A673 A67E A6F2-A716 A720-A721 A789-A78A A7C0-A7C1 A7CB-A7F4 A828-A82B A82D-A83F A874-A87F A8C6-A8CF "
    "A8DA-A8DF A8F8-A8FA A8FC A92E-A92F A954-A95F A97D-A97F A9C1-A9CE A9DA-A9DF A9FF AA37-AA3F AA4E-AA4F "
    "AA5A-AA5F AA77-AA79 AAC3-AADA AADE-AADF AAF0-AAF1 AAF7-AB00 AB07-AB08 AB0F-AB10 AB17-AB1F AB27 AB2F AB5B "
    "AB6A-AB6F ABEB ABEE-ABEF ABFA-ABFF D7A4-D7AF D7C7-D7CA D7FC-D7FF E000-F8FF FA6E-FA6F FADA-FAFF FB07-FB12 "
    "FB18-FB1C FB29 FB37 FB3D FB3F FB42 FB45 FBB2-FBD2 FD3E-FD4F FD90-FD91 FDC8-FDEF FDFC-FDFF FE10-FE1F "
    "FE30-FE32 FE35-FE4C FE50-FE6F FE75 FEFD-FF0F FF1A-FF20 FF3B-FF3E FF40 FF5B-FF65 FFBF-FFC1 FFC8-FFC9 "
    "FFD0-FFD1 FFD8-FFD9 FFDD-FFFF 1000C 10027 1003B 1003E 1004E-1004F 1005E-1007F 100FB-1013F 10175-101FC "
    "101FE-1027F 1029D-1029F 102D1-102DF 102E1-102FF 10320-1032C 1034B-1034F 1037B-1037F 1039E-1039F "
    "103C4-103C7 103D0 103D6-103FF 1049E-1049F 104AA-104AF 104D4-104D7 104FC-104FF 10528-1052F 10564-105FF "
    "10737-1073F 10756-1075F 10768-107FF 10806-10807 10809 10836 10839-1083B 1083D-1083E 10856-1085F "
    "10877-1087F 1089F-108DF 108F3 108F6-108FF 10916-1091F 1093A-1097F 109B8-109BD 109C0-109FF 10A04 "
    "10A07-10A0B 10A14 10A18 10A36-10A37 10A3B-10A3E 10A40-10A5F 10A7D-10A7F 10A9D-10ABF 10AC8 10AE7-10AFF "
    "10B36-10B3F 10B56-10B5F 10B73-10B7F 10B92-10BFF 10C49-10C7F 10CB3-10CBF 10CF3-10CFF 10D28-10D2F "
    "10D3A-10E7F 10EAA 10EAD-10EAF 10EB2-10EFF 10F1D-10F26 10F28-10F2F 10F51-10FAF 10FC5-10FDF 10FF7-10FFF "
    "11047-11065 11070-1107E 110BB-110CF 110E9-110EF 110FA-110FF 11135 11140-11143 11148-1114F 11174-11175 "
    "11177-1117F 111C5-111C8 111CD 111DB 111DD-111FF 11212 11238-1123D 1123F-1127F 11287 11289 1128E 1129E "
    "112A9-112AF 112EB-112EF 112FA-112FF 11304 1130D-1130E 11311-11312 11329 11331 11334 1133A 11345-11346 "
    "11349-1134A 1134E-1134F 11351-11356 11358-1135C 11364-11365 1136D-1136F 11375-113FF 1144B-1144F "
    "1145A-1145D 11462-1147F 114C6 114C8-114CF 114DA-1157F 115B6-115B7 115C1-115D7 115DE-115FF 11641-11643 "
    "11645-1164F 1165A-1167F 116B9-116BF 116CA-116FF 1171B-1171C 1172C-1172F 1173A-117FF 1183B-1189F "
    "118EA-118FE 11907-11908 1190A-1190B 11914 11917 11936 11939-1193A 11944-1194F 1195A-1199F 119A8-119A9 "
    "119D8-119D9 119E2 119E5-119FF 11A3F-11A46 11A48-11A4F 11A9A-11A9C 11A9E-11ABF 11AF9-11BFF 11C09 11C37 "
    "11C41-11C4F 11C5A-11C71 11C90-11C91 11CA8 11CB7-11CFF 11D07 11D0A 11D37-11D39 11D3B 11D3E 11D48-11D4F "
    "11D5A-11D5F 11D66 11D69 11D8F 11D92 11D99-11D9F 11DAA-11EDF 11EF7-11FAF 11FB1-11FFF 1239A-123FF "
    "1246F-1247F 12544-12FFF 1342F-143FF 14647-167FF 16A39-16A3F 16A5F 16A6A-16ACF 16AEE-16AEF 16AF5-16AFF "
    "16B37-16B3F 16B44-16B4F 16B5A-16B62 16B78-16B7C 16B90-16E3F 16E80-16EFF 16F4B-16F4E 16F88-16F8E "
    "16FA0-16FDF 16FE2 16FE5-16FEF 16FF2-16FFF 187F8-187FF 18CD6-18CFF 18D09-1AFFF 1B11F-1B14F 1B153-1B163 "
    "1B168-1B16F 1B2FC-1BBFF 1BC6B-1BC6F 1BC7D-1BC7F 1BC89-1BC8F 1BC9A-1BC9C 1BC9F-1D164 1D16A-1D16C "
    "1D173-1D17A 1D183-1D184 1D18C-1D1A9 1D1AE-1D241 1D245-1D3FF 1D455 1D49D 1D4A0-1D4A1 1D4A3-1D4A4 "
    "1D4A7-1D4A8 1D4AD 1D4BA 1D4BC 1D4C4 1D506 1D50B-1D50C 1D515 1D51D 1D53A 1D53F 1D545 1D547-1D549 1D551 "
    "1D6A6-1D6A7 1D6C1 1D6DB 1D6FB 1D715 1D735 1D74F 1D76F 1D789 1D7A9 1D7C3 1D7CC-1D7CD 1D800-1D9FF "
    "1DA37-1DA3A 1DA6D-1DA74 1DA76-1DA83 1DA85-1DA9A 1DAA0 1DAB0-1DFFF 1E007 1E019-1E01A 1E022 1E025 "
    "1E02B-1E0FF 1E12D-1E12F 1E13E-1E13F 1E14A-1E14D 1E14F-1E2BF 1E2FA-1E7FF 1E8C5-1E8CF 1E8D7-1E8FF "
    "1E94C-1E94F 1E95A-1EDFF 1EE04 1EE20 1EE23 1EE25-1EE26 1EE28 1EE33 1EE38 1EE3A 1EE3C-1EE41 1EE43-1EE46 "
    "1EE48 1EE4A 1EE4C 1EE50 1EE53 1EE55-1EE56 1EE58 1EE5A 1EE5C 1EE5E 1EE60 1EE63 1EE65-1EE66 1EE6B 1EE73 "
    "1EE78 1EE7D 1EE7F 1EE8A 1EE9C-1EEA0 1EEA4 1EEAA 1EEBC-1F12F 1F14A-1F14F 1F16A-1F16F 1F18A-1FBEF "
    "1FBFA-1FFFF 2A6DE-2A6FF 2B735-2B73F 2B81E-2B81F 2CEA2-2CEAF 2EBE1-2F7FF 2FA1E-2FFFF 3134B-E00FF "
    "E01F0-10FFFF "
)


def _character_class(ranges: str) -> str:
    """A regular expression character class of the code points listed as in REMOVED."""
    parts = []
    for item in ranges.split():
        first, _, last = item.partition("-")
        parts.append(f"\\U{int(first, 16):08x}" + (f"-\\U{int(last, 16):08x}" if last else ""))
    return "[" + "".join(parts) + "]"


_REMOVED = re.compile(_character_class(REMOVED))

HEADING = re.compile(r"(#{1,6})\s+(.+?)\s*#*\s*$")
_CODE_SPAN = re.compile(r"(?<!`)(`+)(?!`)(.+?)(?<!`)\1(?!`)", re.S)
_ESCAPE = re.compile(r"\\([!-/:-@\[-`{-~])")
_INLINE = re.compile(r"!?\[([^\]]*)\]\([^)]*\)")
_AUTOLINK = re.compile(r"<([A-Za-z][A-Za-z0-9+.-]{1,31}:[^\s<>]*|[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9]"
                       r"(?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*)>")
_ATTRIBUTE = r"""(?:\s+[A-Za-z_:][A-Za-z0-9_.:-]*(?:\s*=\s*(?:[^\s"'=<>`]+|'[^']*'|"[^"]*"))?)"""
# The raw HTML of CommonMark (check_krepi_stages.py's OVERVIEW_LINKS skips it too).
RAW_HTML = re.compile(rf"<[A-Za-z][A-Za-z0-9-]*{_ATTRIBUTE}*\s*/?>|</[A-Za-z][A-Za-z0-9-]*\s*>|<!-->|<!--->"
                      r"|<!--.*?-->|<\?.*?\?>|<![A-Za-z][^>]*>|<!\[CDATA\[.*?\]\]>", re.S)
# Placeholders for code spans and escaped characters while links and HTML are read (private-use code points).
_HOLD = "\ue000"


def code_content(text: str) -> str:
    """The content of a code span: one space is dropped at each end when both ends have one (CommonMark)."""
    return text[1:-1] if len(text) > 2 and text[0] == text[-1] == " " and text.strip() else text


def heading_text(raw: str) -> str:
    """The rendered text of a heading's raw Markdown (see the module docstring)."""
    held: list[str] = []

    def hold(text: str) -> str:
        held.append(text)
        return f"{_HOLD}{len(held) - 1}{_HOLD}"

    text = _CODE_SPAN.sub(lambda found: hold(code_content(found[2])), raw)
    text = _ESCAPE.sub(lambda found: hold(found[1]), text)
    text = _INLINE.sub(lambda found: found[1], text)
    text = _AUTOLINK.sub(lambda found: hold(found[1]), text)
    text = RAW_HTML.sub("", text)
    while _HOLD in text:
        text = re.sub(rf"{_HOLD}(\d+){_HOLD}", lambda found: held[int(found[1])], text)
    return text.strip()


def slug(text: str) -> str:
    """github-slugger's slug of a heading text, without the suffix of repeated anchors."""
    return _REMOVED.sub("", text.lower()).replace(" ", "-")


class Slugger:
    """The anchors of one document's headings in order: github-slugger's suffixes for repeated anchors."""

    def __init__(self) -> None:
        self.occurrences: dict[str, int] = {}

    def slug(self, text: str) -> str:
        original = result = slug(text)
        while result in self.occurrences:
            self.occurrences[original] += 1
            result = f"{original}-{self.occurrences[original]}"
        self.occurrences[result] = 0
        return result


def heading_anchors(body: str) -> dict[int, str]:
    """The anchor of the ATX heading on each line of a prose body (line number -> anchor)."""
    slugger = Slugger()
    found: dict[int, str] = {}
    for number, line in enumerate(body.splitlines(), 1):
        heading = HEADING.fullmatch(line)
        if heading:
            found[number] = slugger.slug(heading_text(heading[2]))
    return found
