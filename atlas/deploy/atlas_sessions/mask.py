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
import string
import unicodedata
from urllib.parse import unquote

from atlas_server import sessions as rules

HIDDEN = "<已隐去>"
LONG = 8000  # characters of a text that are looked at; no field may have more than 2,000
INVISIBLE = ("Cc", "Cf", "Cs")  # control, format and surrogate characters
UNSEEN = (*INVISIBLE, "Mn", "Me")  # and the marks upon letters
TOKEN = re.compile(r"""-----BEGIN\ [A-Z ]*PRIVATE\ KEY(?:\ BLOCK)?-----.* | (?<![A-Za-z0-9])(?:
                         sk-[\w-]{16,} | [rs]k_(?:live|test)_[A-Za-z0-9]{16,} | gh[a-z]_\w{16,} | github_pat_\w{16,}
                       | glpat-[\w-]{16,} | (?:npm|hf)_[A-Za-z0-9]{16,} | xox[a-z]-[\w-]{16,} | xapp-[\w-]{16,}
                       | A[KS]IA[A-Z0-9]{12,} | AIza[\w-]{30,} | ya29\.[\w-]{16,}
                       | (?<![_-])eyJ[\w-]{8,}\.[\w-]{8,}(?:\.[\w-]*)?
                       | (?i:bearer)\s+[\w.~+/=-]{16,} | (?i:authorization["']?\s*[:=,]\s*["']?basic)\s+\S+ )""",
                   re.X | re.A | re.S)
# From where a run of such characters begins to where it ends, so that no part of an address is left beside it. The
# letters are those of the West, not the Chinese ones: 请发给a@b.org.
WEST = "A-Za-z0-9._%+=\u00c0-\u052f-"
EMAIL = re.compile(rf"(?<![{WEST}])[{WEST}]+@(?:[A-Za-z0-9-]+\.)+[A-Za-z]{{2}}[A-Za-z0-9._%+@-]*")
HOME = re.compile(r"/(?:Users|home)/[\w.-]+", re.I)


def _clean(text, lines):
    """Without the characters that are not seen; the end of a line stays where the text may have `lines`, and is a
    space elsewhere."""
    text = rules.COLOUR.sub("", text.replace("\r\n", "\n"))
    text = re.sub("[\n\r\t]", lambda c: "\n" if lines and c[0] == "\n" else " ", text)
    return "".join(c for c in text if c == "\n" or unicodedata.category(c) not in INVISIBLE)


def _plain(text):
    """What the text says, however it is escaped (in a link maybe twice): each character in its simplest form, and
    those that are not seen gone."""
    for _ in range(3):
        text = rules.CODE.sub(lambda c: chr(int(c[1] or c[2], 16)), unquote(html.unescape(text)))
        text = unicodedata.normalize("NFKD", rules.COLOUR.sub("", text))
        text = "".join(" " if c.isspace() else c for c in text if c.isspace() or unicodedata.category(c) not in UNSEEN)
    return text


def _words(text):
    """The letters and digits of a text, with one `-` for whatever stands between them: Claude Code names a project's
    directory in that way after its path."""
    return re.sub(r"[\W_]+", "-", text.casefold())


def tells(short, directories, addresses):
    """Whether an account's short name says the name of one of the accounts' directories, also where that is a link to
    another one, what follows `.claude-` in it, which is an address, or one of `addresses`: with any sign or none between the words. What stands before an address's `@`
    is no address, and its owner's to use."""
    def letters(text):
        return re.sub(r"[\W_]+", "", text.casefold())

    names = {os.path.basename(d) for d in (*directories, *map(os.path.realpath, directories))}
    hidden = {*names, *(name.removeprefix(".claude-") for name in names if name.count("-") > 1),
              *addresses}
    return any(word in letters(short) for word in map(letters, hidden) if word)


def _any(names):
    """One of `names`, the longest first, and not the beginning of a longer one."""
    return f"(?:{'|'.join(re.escape(name) for name in sorted(names, key=len, reverse=True))})(?![A-Za-z0-9_-])"


def masker(directories, home, user, emails=()):
    """The function `mask(text, most, lines=False)`: the text with all that hidden, and then cut to `most` characters.
    `directories`: the accounts'. `home`, `user`: whose Mac it is. `emails`: Antigravity's accounts, for an address is
    also hidden where it stands with `-` for its signs."""
    places = {*directories, *map(os.path.realpath, directories)}
    names = {os.path.basename(d) for d in directories}
    # What follows `.claude-` is an address too, with `-` for its other signs.
    addresses = {name.removeprefix(".claude-") for name in names if name.count("-") > 1} | set(map(_words, emails))
    # A directory of an account that the config does not name has an address in its name as well; in the name of a
    # project's directory it begins with `--`.
    account = re.compile(rf"{_any(places)}|(?:\.|--)claude-[A-Za-z0-9._%+@-]+"
                         rf"|(?<![A-Za-z0-9_-]){_any(names | addresses)}", re.I)
    # The name of a project's directory has `-` for the signs of the user's name.
    person = re.compile(rf"(?<![A-Za-z0-9]){r'[\W_]+'.join(re.findall(r'[^\W_]+', user))}(?![A-Za-z0-9])", re.I)
    steps = ((TOKEN, HIDDEN), (EMAIL, "<邮箱>"), (account, "<账号目录>"),
             (re.compile(rf"{re.escape(home)}(?![A-Za-z0-9_.-])", re.I), "~"), (HOME, "~"), (person, "<用户>"))
    spelled = {_words(address) for address in addresses}

    def left(text):
        """Whether something that is to be hidden still stands there."""
        plain = _plain(text)
        words = _words(plain)
        return (rules.private(text) is not None or any(p.search(plain) for p, _ in steps)
                or any(address in words for address in spelled))

    def mask(text, most, lines=False):
        if len(text) > LONG:  # without the last word, which may have been cut in two
            text = text[:LONG].rstrip(string.ascii_letters + string.digits + string.punctuation)
        text = _clean(text, lines)
        for pattern, instead in steps:
            text = pattern.sub(instead, text)
        if left(text):
            text = HIDDEN
        if len(text) > most:
            text = text[:most - 1] + "…"
            if rules.private(text) is not None:  # an escape that was cut in two may say something else
                text = HIDDEN
        return text

    return mask
