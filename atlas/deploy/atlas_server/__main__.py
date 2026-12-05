import argparse
import sys

from . import server


def main(argv=None):
    ap = argparse.ArgumentParser(prog="atlas_server", description="Serve atlas and receive its data bundle.")
    sub = ap.add_subparsers(dest="command", required=True)
    s = sub.add_parser("serve", help="run the pages and upload listeners")
    s.add_argument("--site", required=True, help="the built site (dist/); a data/ directory in it is ignored")
    s.add_argument("--data", required=True, help="data directory (the volume)")
    s.add_argument("--bind", default="127.0.0.1")
    s.add_argument("--port", type=int, default=8080, help="pages, behind the login proxy")
    s.add_argument("--upload-port", type=int, default=8081, help="PUT /api/bundle only")
    s.add_argument("--token-file", required=True, help="upload token (at least 32 characters)")
    s.add_argument("--commit", help="build commit to report (default: $ATLAS_COMMIT)")
    s.add_argument("--auth-header", default=server.AUTH_HEADER, help="the login proxy's user header")
    s.add_argument("--ledger-db", help="the ledger's sqlite3 file (on the volume); without it there is no ledger")
    s.add_argument("--ledger-token-file", help="ledger token (at least 32 characters, not the upload token)")
    s.add_argument("--ledger-spec", help="the ledger spec (default: ledger_spec.json beside the server)")
    s.add_argument("--ledger-init", action="store_true",
                   help="create the ledger file when it does not exist (once, on a new volume)")
    args = ap.parse_args(argv)
    server.serve(args.site, args.data, args.bind, args.port, args.upload_port, args.token_file,
                 args.commit, args.auth_header, args.ledger_db, args.ledger_token_file, args.ledger_spec,
                 args.ledger_init)
    return 0


if __name__ == "__main__":
    sys.exit(main())
