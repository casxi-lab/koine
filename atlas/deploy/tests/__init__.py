"""The server's and the pusher's tests. The ledger's need a temporary PostgreSQL 17 with the test settings,
named by ATLAS_LEDGER_TEST_PG and ATLAS_LEDGER_TEST_PG_PASSWORD (deploy/pgtemp.py): without it the whole
run stops here with a usage error that says how to start one; nothing is skipped."""

import pgtemp

pgtemp.check(settings=True)
