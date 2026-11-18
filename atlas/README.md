# atlas

Private tracker for the casξ project. It generates its whole data model from koine (plans,
status pages, ADRs, history records, proposals) and the component repositories at fixed commits,
and renders it as an interactive site: version roadmap, dependency graphs, time line with
arbitrary periods, and linked pages for every project, version, milestone, task, criterion, ADR,
finding, owner decision, record, document and PR.

- Design: [docs/design.md](docs/design.md)
- Data contract: [shared/model.ts](shared/model.ts)
- koine metadata schema: [docs/metadata-schema.md](docs/metadata-schema.md)

This directory is the `atlas/` part of the private `casxi-lab/koine` repository (the coordination
repository, formerly `casxi-build`); the site's own history before the move is the second parent of
the import merge. It is not a separate repository: it has no AGENTS or CONTRIBUTING of its own, and
the rules below apply to it and to `.github/workflows/atlas-image.yml`.

## Rules for this directory

- Write all documentation, code comments and commit messages in English; commits use Conventional
  Commits with subjects of at most 72 characters, as in the rest of the repository.
- Describe the current design, interfaces, data contract and limits; keep project tracking, task IDs
  and work narratives out of these files (they belong in the coordination documents outside `atlas/`).
- Keep tests and fixtures here. Fixtures under `tests/fixtures/` are copies of coordination documents;
  the repository's document checks (`scripts/check-docs.py`) skip `atlas/`, and the extractor does not
  index it as documents.
- Checks: `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, and the server and pusher tests
  (`cd deploy && python3 -m unittest discover -s tests -t .`); the image workflow runs all of them.

## Use

```sh
npm ci
npm run sync      # read the repositories, write public/data/
npm run dev       # local site
npm test          # parser tests
npm run build     # static build in dist/
```

Repositories are read from `$REPOSITORY_ROOT/projects/calculator/repos/` (default
`REPOSITORY_ROOT=$HOME/Documents/Repository`), at `origin/main`, without touching their working trees.

## Deployment

The site runs as a private service behind authentik login, on an internal and a public host name; see [deploy/README.md](deploy/README.md).
The image (`deploy/Dockerfile`, built by the repository's `.github/workflows/atlas-image.yml`) holds the built site and a
Python standard-library server, never data. A Mac regenerates the bundle from its own mirror clones
whenever koine `main` or a component repository changes and uploads it with a token
(`python3 -m atlas_pusher` in `deploy/`, a launchd agent). Server and pusher tests:
`cd deploy && python3 -m unittest discover -s tests -t .`.
