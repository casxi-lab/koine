import argparse
import sys

from . import server


def main(argv=None):
    ap = argparse.ArgumentParser(prog="atlas_server", description="Serve atlas and receive its data bundle.")
    sub = ap.add_subparsers(dest="command", required=True)
    s = sub.add_parser("serve", help="run the pages, upload and hooks listeners")
    s.add_argument("--site", required=True, help="the built site (dist/); a data/ directory in it is ignored")
    s.add_argument("--data", required=True, help="data directory (the volume)")
    s.add_argument("--bind", default="127.0.0.1")
    s.add_argument("--port", type=int, default=8080, help="pages, behind the login proxy")
    s.add_argument("--upload-port", type=int, default=8081,
                   help="PUT /api/bundle, and the paths of the ledger and the run table")
    s.add_argument("--token-file", required=True, help="upload token (at least 32 characters)")
    s.add_argument("--commit", help="build commit to report (default: $ATLAS_COMMIT)")
    s.add_argument("--auth-header", default=server.AUTH_HEADER, help="the login proxy's user header")
    s.add_argument("--ledger-pg", help="a file with the libpq connection string (key=value, no password) of the "
                   "ledger's PostgreSQL database; without it there is no ledger")
    s.add_argument("--ledger-pg-password", help="a file with the database user's password (one line)")
    s.add_argument("--ledger-schema", help="the ledger's schema in that database (default: ledger)")
    s.add_argument("--ledger-token-file", help="ledger token (at least 32 characters, not the upload token)")
    s.add_argument("--ledger-spec", help="the ledger spec (default: ledger_spec.json beside the server)")
    s.add_argument("--ledger-init", action="store_true",
                   help="create the schema and its events table when they do not exist (once, on a new database)")
    s.add_argument("--hooks-secret-file", help="the secret of GitHub's webhook (at least 32 characters, neither of the "
                   "tokens); without it the hooks port is not opened")
    s.add_argument("--hooks-port", type=int, default=8082, help="POST /github, GitHub's deliveries")
    s.add_argument("--hooks-repos", help="the repositories taken, owner/name with commas between them; needed with "
                   "--hooks-secret-file, and without it by POST /api/inbound/rows")
    s.add_argument("--commands-token-file", help="the verifier's token (at least 32 characters, neither of the tokens nor the "
                   "hooks secret); without it the site takes no commands")
    s.add_argument("--site-origins", help="the origins of the site's pages, https://host with commas between them, from which "
                   "alone a command is taken; needed with --commands-token-file")
    args = ap.parse_args(argv)
    server.serve(args.site, args.data, args.bind, args.port, args.upload_port, args.token_file,
                 args.commit, args.auth_header, args.ledger_pg, args.ledger_pg_password, args.ledger_token_file,
                 args.ledger_spec, args.ledger_init, args.ledger_schema, args.hooks_secret_file, args.hooks_port,
                 args.hooks_repos, args.commands_token_file, args.site_origins)
    return 0


if __name__ == "__main__":
    sys.exit(main())
