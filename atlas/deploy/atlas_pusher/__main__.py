import argparse
import sys

from .pusher import DEFAULT_SERVER, Pusher


def main(argv=None):
    ap = argparse.ArgumentParser(
        prog="atlas_pusher",
        description="Regenerate the atlas data bundle when casxi-build or a component repository "
                    "changes, and upload it. Exits quietly unless the Repository volume is mounted. "
                    "It stays and does so again and again (resident.py), unless one of --once, --force, "
                    "--generator, --bundle and --dry-run, or the file one-run in the state directory, asks for one run.")
    ap.add_argument("--server", help=f"upload base URL (default: $ATLAS_SERVER or {DEFAULT_SERVER})")
    ap.add_argument("--state", help="mirrors, generator checkout and kept tarballs "
                                    "(default: <repository root>/projects/calculator/artifacts/atlas-pusher)")
    ap.add_argument("--repository-root", help="default: $REPOSITORY_ROOT or ~/Documents/Repository")
    ap.add_argument("--atlas-source", help="where the generator checkout fetches atlas "
                                           "(default: this checkout's origin, else this checkout)")
    ap.add_argument("--generator", help="atlas commit to generate with "
                                        "(default: the server's; in a dry run, this checkout's HEAD)")
    ap.add_argument("--bundle", help="upload (or, with --dry-run, pack) this bundle directory instead of generating")
    ap.add_argument("--dry-run", nargs="?", const="", metavar="OUT",
                    help="write the tarball (to OUT, or under the state directory) without a token or upload")
    ap.add_argument("--once", action="store_true", help="one run: update the site when something changed, and exit")
    ap.add_argument("--force", action="store_true", help="regenerate even if nothing changed")
    ap.add_argument("--status", action="store_true", help="print the server's state and exit")
    ap.add_argument("--activate", metavar="ID", help="make a kept bundle current again and exit")
    ap.add_argument("--verbose", action="store_true", help="also log runs that find nothing to do")
    args = ap.parse_args(argv)
    p = Pusher(server=args.server, state=args.state, root=args.repository_root,
               atlas_source=args.atlas_source, verbose=args.verbose)
    try:
        if args.status:
            return p.status()
        if args.activate:
            return p.activate(args.activate)
    except Exception as e:  # noqa: BLE001 - a one-line reason for the log
        print(f"FAILED {e}", file=sys.stderr)
        return 1
    if args.once or args.force or args.generator or args.bundle is not None or args.dry_run is not None or p.one_run():
        return p.run(dry_run=args.dry_run, bundle=args.bundle, generator=args.generator, force=args.force)
    from .resident import Resident  # only here: one run is there for when this one does not work
    return Resident(p).run()


if __name__ == "__main__":
    sys.exit(main())
