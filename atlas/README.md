# casxi-atlas

Private tracker for the casξ project. It generates its whole data model from casxi-build (plans,
status pages, ADRs, history records, proposals) and the component repositories at fixed commits,
and renders it as an interactive site: version roadmap, dependency graphs, time line with
arbitrary periods, and linked pages for every project, version, milestone, task, criterion, ADR,
finding, owner decision, record, document and PR.

- Design: [docs/design.md](docs/design.md)
- Data contract: [shared/model.ts](shared/model.ts)
- casxi-build metadata schema: [docs/metadata-schema.md](docs/metadata-schema.md)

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

The site runs as a private internal service behind authentik login; see [deploy/README.md](deploy/README.md).
The image (`deploy/Dockerfile`, built by `.github/workflows/image.yml`) holds the built site and a
Python standard-library server, never data. A Mac regenerates the bundle from its own mirror clones
whenever casxi-build `main` or a component repository changes and uploads it with a token
(`python3 -m atlas_pusher` in `deploy/`, a launchd agent). Server and pusher tests:
`cd deploy && python3 -m unittest discover -s tests -t .`.
