# atlas server image: the built site and the Python server (the standard library and, for the ledger,
# the PostgreSQL driver of deploy/requirements.txt), nothing else. No data bundle and no pusher: the
# Mac uploads the bundle to the volume at /data, so the upload token can change data but never code;
# the ledger is in pg-shared (--ledger-pg), the volume holds only derived data. Expects the authentik
# outpost in front of port 8080 and the Gateway's exact PUT /api/bundle route in front of port 8081;
# port 8082 (GitHub's deliveries) is opened only with --hooks-secret-file.
#
# Build from the repository root after `npx vite build` (the workflow builds dist/ from the
# lockfile first):
#   docker build -f deploy/Dockerfile --build-arg ATLAS_COMMIT="$(git rev-parse HEAD)" .
# deploy/Dockerfile.dockerignore admits only deploy/atlas_server/, deploy/requirements.txt and dist/
# without dist/data/.
# deploy/atlas_server/ledger_spec.json, the ledger spec of the commit built, is written before the
# build (`npm run ledger:spec -- --out deploy/atlas_server/ledger_spec.json`; not committed).

# python:3.13-slim at the digest the homelab delivery gate has pinned since 2026-09-13
# (homelab infrastructure/delivery/gate/pipeline-image.yaml); change it deliberately.
FROM docker.io/library/python:3.13-slim@sha256:9d2e5553305c7c7b0097999bb17187c69b921ccd6bc9d40e4bb5ebe652c00285

ARG ATLAS_COMMIT=unknown
# MALLOC_MMAP_THRESHOLD_: a block of 1 MiB or more is mapped by itself, and goes back when it is freed. By itself glibc raises that
# threshold up to 32 MiB as such blocks are freed; they then come from the arenas, one or more for each thread, which keep what was
# in use at once at any time: some 2 MiB more after every upload. ../../.github/workflows/upload.yml fails without it (job `pace`).
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    TMPDIR=/tmp \
    PSYCOPG_IMPL=binary \
    MALLOC_MMAP_THRESHOLD_=1048576 \
    ATLAS_COMMIT=${ATLAS_COMMIT}

# The driver (psycopg and its binary implementation, which brings its own libpq) from the lockfile, by
# hash, wheels only; the build fails when the binary implementation does not load.
COPY deploy/requirements.txt /tmp/requirements.txt
RUN python3 -m pip install --require-hashes --only-binary=:all: --no-deps --no-cache-dir -r /tmp/requirements.txt \
    && rm /tmp/requirements.txt \
    && python3 -c "import psycopg; assert psycopg.pq.__impl__ == 'binary', psycopg.pq.__impl__"

WORKDIR /app
COPY deploy/atlas_server/ atlas_server/
COPY dist/ site/
RUN test -f site/index.html && test ! -e site/data && test -f atlas_server/ledger_spec.json && test -f atlas_server/board_view.json \
    && useradd --uid 10001 --no-create-home --shell /usr/sbin/nologin app \
    && mkdir /data && chown 10001:10001 /data

USER 10001
EXPOSE 8080 8081 8082
VOLUME /data
ENTRYPOINT ["python3", "-m", "atlas_server"]
CMD ["serve", "--site", "/app/site", "--data", "/data", "--bind", "0.0.0.0", "--port", "8080", \
     "--upload-port", "8081", "--token-file", "/run/secrets/atlas/upload-token"]
