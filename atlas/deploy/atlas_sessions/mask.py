"""Hides in a text what is not to leave this Mac: e-mail addresses, the accounts' directories (their names hold an
address), home directories, the user's name and tokens. The names of sessions and the questions asked in them are
written by hand or by a model, so any of these can stand in them."""

import os
import re
import unicodedata

INVISIBLE = ("Cc", "Cf", "Cs")  # control, format and surrogate characters
TOKEN = re.compile(r"""(?<![A-Za-z0-9])(?: sk-[\w-]{16,} | gh[a-z]_\w{16,} | github_pat_\w{16,} | xox[a-z]-[\w-]{16,}
                       | AKIA[A-Z0-9]{12,} | eyJ[\w-]{8,}\.[\w-]{8,}(?:\.[\w-]*)? | (?i:bearer)\s+[\w.~+/=-]{16,} )""",
                   re.X | re.A)
# From where a run of such characters begins to where it ends, so that no part of an address is left beside it.
EMAIL = re.compile(r"(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]+@(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2}[A-Za-z0-9._%+@-]*")
HOME = re.compile(r"/(?:Users|home)/[\w.-]+", re.I)


def _clean(text, lines):
    """Without the characters that are not seen and could part what the patterns look for; the end of a line stays
    where the text may have `lines`, and is a space elsewhere."""
    text = re.sub("[\n\r\t]", lambda c: "\n" if lines and c[0] == "\n" else " ", text.replace("\r\n", "\n"))
    return "".join(c for c in text if c == "\n" or unicodedata.category(c) not in INVISIBLE)


def _any(names):
    """One of `names`, the longest first, and not the beginning of a longer one."""
    return f"(?:{'|'.join(re.escape(name) for name in sorted(names, key=len, reverse=True))})(?![A-Za-z0-9_-])"


def masker(directories, home, user):
    """The function `mask(text, most, lines=False)`: the text with all that hidden, and then cut to `most` characters.
    `directories`: the accounts'. `home`, `user`: whose Mac it is."""
    places = {*directories, *map(os.path.realpath, directories)}
    names = {os.path.basename(d) for d in directories}
    # What follows `.claude-` is an address too, with `-` for its other signs.
    names |= {name.removeprefix(".claude-") for name in names if name.count("-") > 1}
    # A directory of an account that the config does not name has an address in its name as well.
    account = re.compile(rf"{_any(places)}|\.claude-[A-Za-z0-9._%+@-]+"
                         rf"|(?<![A-Za-z0-9_-]){_any(names)}", re.I)
    steps = ((TOKEN, "<已隐去>"), (account, "<账号目录>"), (EMAIL, "<邮箱>"),
             (re.compile(rf"{re.escape(home)}(?![A-Za-z0-9_.-])", re.I), "~"), (HOME, "~"),
             (re.compile(rf"(?<![A-Za-z0-9]){re.escape(user)}(?![A-Za-z0-9])", re.I), "<用户>"))

    def mask(text, most, lines=False):
        text = _clean(text, lines)
        for pattern, instead in steps:
            text = pattern.sub(instead, text)
        return text if len(text) <= most else text[:most - 1] + "…"

    return mask
