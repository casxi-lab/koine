"""Hides in a text what is not to leave this Mac: e-mail addresses, the accounts' directories (their names hold an
address), home directories, the user's name and tokens. The names of sessions and the questions asked in them are
written by hand or by a model, so any of these can stand in them, in any way of writing it.

What stands there as it usually does is replaced where it stands. Then the text is compared once more in a plain form
(`_plain`: no escapes, wide or accented letters, unseen signs), and if anything is still found, nothing of the text is
sent: the places in the plain form are not those in the text, and what is written in an odd way is not worth the risk.
"""

import html
import os
import re
import unicodedata
from urllib.parse import unquote

from atlas_server import sessions as rules

HIDDEN = "<已隐去>"
LONG = 8000  # characters of a text that are looked at; no field may have more than 2,000
INVISIBLE = ("Cc", "Cf", "Cs")  # control, format and surrogate characters
UNSEEN = (*INVISIBLE, "Mn", "Me")  # and the marks upon letters
TOKEN = re.compile(r"""-----BEGIN\ [A-Z ]*PRIVATE\ KEY-----.* | (?<![A-Za-z0-9])(?:
                         sk-[\w-]{16,} | [rs]k_(?:live|test)_\w{16,} | gh[a-z]_\w{16,} | github_pat_\w{16,}
                       | glpat-[\w-]{16,} | npm_\w{16,} | hf_\w{16,} | xox[a-z]-[\w-]{16,} | xapp-[\w-]{16,}
                       | A[KS]IA[A-Z0-9]{12,} | AIza[\w-]{30,} | ya29\.[\w-]{16,}
                       | (?<![_-])eyJ[\w-]{8,}\.[\w-]{8,}(?:\.[\w-]*)?
                       | (?i:bearer)\s+[\w.~+/=-]{16,} | (?i:authorization:\s*basic)\s+\S+ )""", re.X | re.A | re.S)
# From where a run of such characters begins to where it ends, so that no part of an address is left beside it.
EMAIL = re.compile(r"(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]+@(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2}[A-Za-z0-9._%+@-]*")
HOME = re.compile(r"/(?:Users|home)/[\w.-]+", re.I)


def _clean(text, lines):
    """Without the characters that are not seen; the end of a line stays where the text may have `lines`, and is a
    space elsewhere."""
    text = re.sub("[\n\r\t]", lambda c: "\n" if lines and c[0] == "\n" else " ", text.replace("\r\n", "\n"))
    return "".join(c for c in text if c == "\n" or unicodedata.category(c) not in INVISIBLE)


def _plain(text):
    """What the text says, however it is written: escapes undone (an address in a link may be escaped twice), each
    character in its simplest form, and those that are not seen gone."""
    for _ in range(3):
        text = unicodedata.normalize("NFKD", unquote(html.unescape(text)))
        text = "".join(" " if c.isspace() else c for c in text if c.isspace() or unicodedata.category(c) not in UNSEEN)
    return text


def _words(text):
    """The letters and digits of a text, with one `-` for whatever stands between them: Claude Code names a project's
    directory in that way after its path."""
    return re.sub(r"[\W_]+", "-", text.casefold())


def _any(names):
    """One of `names`, the longest first, and not the beginning of a longer one."""
    return f"(?:{'|'.join(re.escape(name) for name in sorted(names, key=len, reverse=True))})(?![A-Za-z0-9_-])"


def masker(directories, home, user):
    """The function `mask(text, most, lines=False)`: the text with all that hidden, and then cut to `most` characters.
    `directories`: the accounts'. `home`, `user`: whose Mac it is."""
    places = {*directories, *map(os.path.realpath, directories)}
    names = {os.path.basename(d) for d in directories}
    # What follows `.claude-` is an address too, with `-` for its other signs.
    addresses = {name.removeprefix(".claude-") for name in names if name.count("-") > 1}
    # A directory of an account that the config does not name has an address in its name as well.
    account = re.compile(rf"{_any(places)}|\.claude-[A-Za-z0-9._%+@-]+"
                         rf"|(?<![A-Za-z0-9_-]){_any(names | addresses)}", re.I)
    steps = ((TOKEN, HIDDEN), (EMAIL, "<邮箱>"), (account, "<账号目录>"),
             (re.compile(rf"{re.escape(home)}(?![A-Za-z0-9_.-])", re.I), "~"), (HOME, "~"),
             (re.compile(rf"(?<![A-Za-z0-9]){re.escape(user)}(?![A-Za-z0-9])", re.I), "<用户>"))
    spelled = {_words(address) for address in addresses}
    owner = f"-{_words(user)}-"

    def left(text):
        """Whether something that is to be hidden still stands there."""
        plain = _plain(text)
        words = f"-{_words(plain)}-"
        return (rules.private(text) is not None or any(p.search(plain) for p in (TOKEN, EMAIL, HOME))
                or owner in words or any(address in words for address in spelled))

    def mask(text, most, lines=False):
        if len(text) > LONG:  # without the last word, which may have been cut in two
            text = re.sub(r"[!-~]+\Z", "", text[:LONG])
        text = _clean(text, lines)
        for pattern, instead in steps:
            text = pattern.sub(instead, text)
        if left(text):
            text = HIDDEN
        return text if len(text) <= most else text[:most - 1] + "…"

    return mask
