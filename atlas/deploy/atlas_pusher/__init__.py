"""atlas pusher: regenerate the data bundle on a Mac and upload it to the server."""

import hashlib
from pathlib import Path

HERE = Path(__file__).resolve().parent


def code():
    """The SHA-256 of the files the pusher runs (this package and the rules it takes from atlas_server) as they are
    now: a resident pusher (resident.py) starts itself anew when they are not those it loaded."""
    digest = hashlib.sha256()
    server = HERE.parent / "atlas_server"
    for path in [*sorted(HERE.glob("*.py")), *(server / name for name in ("__init__.py", "bundle.py", "patch.py"))]:
        try:
            data = path.read_bytes()
        except OSError:
            data = b""
        digest.update(f"{path.name} {len(data)}\n".encode() + data)
    return digest.hexdigest()


LOADED = code()  # before any other module of the package is read
