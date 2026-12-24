# Deploying archive-offload

These steps install the tool in its state directory, set up the bucket and the identities
once, and run wave 0. Nothing here runs before the owner has approved it: the session shows
each block of commands to the owner first, and the owner runs the cloud commands with their
own login, unless they authorize a session to run section 1 (below). Usage, thresholds and
failures are in [`README.md`](README.md).

```sh
R="$HOME/Documents/Repository"                           # the stable link to the Repository volume
A="$R/projects/calculator/artifacts/archive-offload"     # state directory (mode 0700)
S=<koine tools/archive-offload at the reviewed commit>   # the files and SHA256SUMS
P=obsidian-373501
B=obsidian-373501-repository-archive
SA=repo-archive-offload@$P.iam.gserviceaccount.com
```

## 0. Preconditions

1. The Repository volume is mounted and the link resolves:
   `[ "$(readlink "$R")" = /Volumes/Repository ]`.
2. The files are the reviewed ones: `$S/SHA256SUMS`, committed and reviewed with them, lists
   `archive-offload.py`, `archive-offload`, `archive-offload.toml`, `README.md` and
   `RECOVERY.md`; `(cd "$S" && shasum -a 256 -c SHA256SUMS)` passes.
3. The programs are the configured ones: `zstd`, `age`, `age-keygen` (Homebrew), `gcloud`,
   `bsdtar`, `shasum`, `lsof`, `git`. `doctor --offline` (step 2) checks each path and version
   range. Python 3.12 or newer at an absolute path, for example Homebrew's
   `/opt/homebrew/bin/python3.14` (not `/usr/bin/python3`, which is 3.9 on this Mac).

## 1. One-time cloud setup (owner)

Show this block to the owner; the owner runs it with their own login, or authorizes a session
to run it with the gcloud login already on this Mac (owner decision OD-D480, which authorized
one such run; without the owner's authorization a session never runs it). It creates the
bucket with 90-day soft delete and per-object retention enabled (no object is ever sealed by
the tool: owner decision), the upload service account with create and read rights on this
bucket only, a custom role with read rights on the bucket's settings and IAM policy bound to
the service account on this bucket only (owner decision OD-D476: the freeze check, `doctor`
and `audit --remote` read them as the service account and never fall back to the owner's
login; neither `roles/storage.objectCreator` nor `roles/storage.objectViewer` holds
`storage.buckets.get` or `storage.buckets.getIamPolicy`), and the owner's right to impersonate
the service account.

A session the owner has authorized runs the block one command at a time, not as a script:
it saves each command's output to a log file, writes the logs' SHA-256 to a `SHA256SUMS` beside
them, and stops at the first error and reports it to the owner. A new service account is not
readable at once (`gcloud iam service-accounts describe $SA` returns NOT_FOUND for a few
seconds after `create`), so the session waits until `describe` reads it before adding any
binding for it.

```sh
gcloud storage buckets create gs://$B --project=$P --location=us-west1 --default-storage-class=ARCHIVE \
  --uniform-bucket-level-access --public-access-prevention --soft-delete-duration=90d --enable-per-object-retention
# No bucket labels (owner decision OD-D481). Once per-object retention is enabled,
# `gcloud storage buckets update --update-labels` (gcloud 583.0.0) fails with HTTPError 503,
# "Object retention config is immutable once enabled", and gsutil does not start on this Mac
# (its CA bundle is missing); the tool reads no label. Logs: 02-bucket.txt and
# 04-labels-gsutil.txt in the project group's artifacts,
# doc-governance-2026-11-17/koine-03/archive-offload/deploy/s1/.
for R2 in roles/storage.legacyBucketOwner roles/storage.legacyObjectOwner; do
  gcloud storage buckets remove-iam-policy-binding gs://$B --member=projectEditor:$P --role=$R2; done
for R2 in roles/storage.legacyBucketReader roles/storage.legacyObjectReader; do
  gcloud storage buckets remove-iam-policy-binding gs://$B --member=projectViewer:$P --role=$R2; done
# projectOwner's two bindings (legacyBucketOwner, legacyObjectOwner) stay: the owner restores
# soft-deleted objects, runs the gc-report lines and reads without the service account with them
gcloud iam service-accounts create repo-archive-offload --project=$P \
  --display-name="Repository archive offload (create+read, no delete)"
gcloud storage buckets add-iam-policy-binding gs://$B --member=serviceAccount:$SA --role=roles/storage.objectCreator
gcloud storage buckets add-iam-policy-binding gs://$B --member=serviceAccount:$SA --role=roles/storage.objectViewer
# OD-D476: read-only custom role for the bucket settings and IAM policy, bound on this bucket only
gcloud iam roles create archiveOffloadBucketReader --project=$P \
  --title="archive-offload bucket settings reader" \
  --description="Reads the archive bucket's settings and IAM policy; no object or bucket changes" \
  --permissions=storage.buckets.get,storage.buckets.getIamPolicy --stage=GA
gcloud storage buckets add-iam-policy-binding gs://$B --member=serviceAccount:$SA \
  --role=projects/$P/roles/archiveOffloadBucketReader
gcloud iam service-accounts add-iam-policy-binding $SA --project=$P \
  --member=user:<owner account> --role=roles/iam.serviceAccountTokenCreator
```

The bucket policy is then exactly `gcs.bucket_iam` in `archive-offload.toml`: projectOwner's
two legacy bindings and the service account's `objectCreator`, `objectViewer` and
`projects/$P/roles/archiveOffloadBucketReader`. `doctor`, the freeze check and `audit --remote`
fail on a missing binding or any other one. The service account cannot read the role's
definition; the owner checks it once here and in wave 0, item 0.8:
`gcloud iam roles describe archiveOffloadBucketReader --project=$P` lists exactly those two
permissions.

## 2. Install the tool (session)

```sh
PY=/opt/homebrew/bin/python3.14                         # the chosen interpreter: absolute, 3.12+
umask 077; mkdir -p "$A/bin"; chmod 700 "$A" "$A/bin"
for f in archive-offload.py archive-offload archive-offload.toml README.md RECOVERY.md SHA256SUMS; do
  cp "$S/$f" "$A/bin/$f.new"; done
(cd "$A/bin" && sed 's/  \(.*\)$/  \1.new/' SHA256SUMS.new | shasum -a 256 -c -)
for f in archive-offload.py archive-offload archive-offload.toml README.md RECOVERY.md SHA256SUMS; do
  mv "$A/bin/$f.new" "$A/bin/$f"; done
ln -s "$PY" "$A/bin/python3.new" && mv -f "$A/bin/python3.new" "$A/bin/python3"
chmod 0500 "$A/bin/archive-offload" "$A/bin/archive-offload.py"
"$A/bin/archive-offload" --version
"$A/bin/archive-offload" doctor --offline     # reports what step 3 has not set up yet
```

The wrapper runs `bin/python3`, so the commands written into the stubs work from any shell
whatever its `PATH`; `doctor` checks that the link is absolute and points to Python 3.12 or
newer. The link is not in `SHA256SUMS` (it is this Mac's choice, not reviewed code). Each file
changes only by `rename(2)` of a complete file; a run already going keeps the code it
started with. An update repeats this step with the new reviewed files. To go back, install the
previous reviewed commit the same way.

## 3. Keys and site facts (owner, then session)

1. The working identity, on this Mac (owner; the owner keeps a copy elsewhere):

   ```sh
   mkdir -m 700 -p ~/.config/archive-offload && age-keygen -o ~/.config/archive-offload/age-identity.txt \
     && chmod 600 ~/.config/archive-offload/age-identity.txt
   ```

2. The breakglass identity: the owner runs `age-keygen` on another machine and hands over only
   its `age1…` public key.
3. `recipients.txt`: exactly two lines, the working identity's public key
   (`age-keygen -y ~/.config/archive-offload/age-identity.txt`) and the breakglass key; written
   to a temporary file in `$A` and moved into place as `$A/recipients.txt`.
4. `site.toml`: the owner approves that file by its SHA-256; then
   `printf 'recipients_sha256 = "%s"\n' <sha256> > "$A/site.toml.new" && mv "$A/site.toml.new" "$A/site.toml"`.
   Packing refuses any other recipients file. After the canary's breakglass drill (wave 1) the
   value stands for the drill; any later change to `recipients.txt` needs a new drill and a new
   approved value.
5. `doctor` (now with the bucket checks) must report no problem except those the owner has
   accepted in writing.

## 4. Wave 0 (before any local removal)

Only test objects under `test/<UTC>/` and synthetic batches. Every item must pass; results go
into the adoption record and `$A/log/`.

| item | what is checked | how |
| --- | --- | --- |
| 0.1 | the service account can create (`--if-generation-match=0 --content-md5 --storage-class=ARCHIVE --custom-metadata`, no composite upload) | `selftest --remote` |
| 0.2 | the service account cannot delete, cannot overwrite with or without a precondition | `selftest --remote` |
| 0.3 | a wrong `--content-md5` is refused and creates nothing | `selftest --remote` |
| 0.4 | every gcloud failure exits 1; describing the name tells the cases apart | `selftest --remote` (exit codes and stderr printed) |
| 0.5 | an interrupted resumable upload and the `ifGenerationMatch=0` timing; tracker files under `$A/work/gcloud-tracker` | owner and session: a ~100 MB test object, interrupted (Ctrl-C) and re-run with `gcloud storage cp` as the service account |
| 0.6 | describe returns generation, MD5 and CRC32C; `cat '#<generation>'` reads an ARCHIVE object; `gcloud storage hash --skip-md5 --format=json` gives `crc32c_hash` equal to describe's; how fast it hashes (`limits.crc32c`), timed on a local file of `limits.crc32c_probe_mib` (256 MiB, never uploaded) net of gcloud's start (the second 1 KiB call's time; the first is its cold start); truncation is caught | `selftest --remote` (prints the CRC32C, the seconds, the MiB/s and the time for one part of `limits.part_max_mib`, which goes into the adoption record; a hash less than 0.5 s beyond gcloud's start is faster than it can measure: no MiB/s then, only an upper bound for one part; minutes per part rather than seconds mean gcloud hashes without a compiled CRC32C: tell the owner before wave 1); the tests cover truncation with the fake |
| 0.7 | the service account cannot set a retention; the bucket's per-object retention is on (write the field name into `gcs.retention_field`) | `selftest --remote`; owner: `gcloud storage buckets describe gs://$B --format=json` |
| 0.8 | bucket IAM exactly as asserted (with the reader role, OD-D476), versioning off, soft delete 90 days, the service account has no user-managed keys, the reader role holds only its two permissions | `doctor`; owner: `gcloud iam service-accounts keys list --iam-account=$SA --managed-by=user` and `gcloud iam roles describe archiveOffloadBucketReader --project=$P` |
| 0.9 | the lien from per-object retention exists | owner, with the alpha component: `gcloud alpha resource-manager liens list --project=$P`; otherwise recorded as not checked |
| 0.10 | effective `storage/process_count`, `thread_count`, composite uploads, tracker directory, file logging | `doctor` prints them |
| 0.11 | the manual recipe and the wrapper work under zsh, bash and fish | `selftest` |
| 0.12 | the whole flow on a synthetic batch | the tests (fake gcloud) and `selftest` (pack, V1, restore); against the real bucket `selftest --remote`. The tool uploads batches only from the configured categories, so the first full flow on the real bucket is the canary, which stops before removal until the owner has reviewed it |
| 0.13 | soft-delete recovery | owner: `gcloud storage rm 'gs://$B/<test object>#<generation>'`; session: `audit --remote --include-test` must report it; owner: `gcloud storage restore 'gs://$B/<test object>#<generation>'`; session: `audit --remote --include-test` again (it names the live generation), and record whether the generation, the MD5 and the `sha256` metadata survived. The generation changes (first wave 0: the bytes and the metadata stay); the session maps it with `regen --object <test object> --old <generation>` (README.md, Restored objects: a test object is recorded after the checks and the owner told), and `audit --remote --include-test` is clean again |

**Timing the citation scan.** `plan` runs the citation scan (`_citations`: every note, the
memory directories and `origin/main` of every repository, whatever the batch) on heavy.sh's
short lane, which is for jobs known to end within 15 minutes, only when the scan is within
the short limits (README.md, The pipeline, V0); otherwise it takes a normal slot. On this Mac
it is far over them (2026-12-17: about 4.3 million files, 296 GiB to read; DD-399). Before
wave 1, the session runs `plan --batch calculator:disk-cleanup/20261027T060200Z` (local only:
nothing is uploaded or removed), keeps the lane line `plan` prints, and reads the job's lane
and run time in heavy.sh's event log (the `enqueue` line tagged `archive-offload _citations`
gives `class`, `short` or `normal`; the `release` line with the same `lease` gives `seconds`;
`tools/heavy/README.md`, Event log). A `short-overrun` line for it means the limits do not fit
the scan: do not plan further; lower them, or give the scan its own limit, in a reviewed
change (both limits also set the lane of `_plan`, of `audit --citations` and of `_remove`). The
lane and the time go into the adoption record.

After wave 0, `gc-report` prints the owner's delete lines for the test objects.

## 5. Canary and backfill

Wave by wave, one at a time; the next wave starts only when the last one's `audit --remote` is
clean, its answer file is written and its notices are sent.

1. **Canary** `disk-cleanup/20261027T060200Z`: `plan`, `run --deep all`; the owner runs a
   breakglass drill on one part on another machine (RECOVERY.md); a full `audit --remote`
   before the question (it checks the verified attempt); after the owner's approval
   `run --approval FILE --until stub`, which removes nothing; then `restore --all` and a full
   tree compare with the batch, still whole on disk (`restore` reads the stub's index and
   receipt, so it cannot come earlier). Restore to the default `<state>/restore/`, or to a
   `--dest` the citation scan does not read: a copy below `projects/*/artifacts` can hold the
   removal back as a new citation, found only after the whole scan. Then the owner reviews the
   receipt and `OFFLOADED.md`, then `run --approval FILE`. Check that the cited receipts stayed
   (K3b) and that `audit --citations` is clean.
2. **1b** `20261105T194340Z-line6-domains-batch2` (read-only files, bundles, a cited large
   directory): full restore and compare before wave 2.
3. **Waves 2–4** as the design lists them, at most 10 batches per question, oldest first.

## 6. Rule changes (owner approval)

Only after the canary, with the owner's approval: the pointer in the project group's
`AGENTS.md` (disk cleanup and heavy jobs), the sentence in `REPOSITORY-LAYOUT.md`, and the
memory pointer. About the bucket the pointer says that sessions never run `rm` on it and that
the generation-bound `rm` lines `gc-report` prints are run only by the owner. On the koine side
the tool came in as a koine maintenance PR with its record (OD-D472), and a koine session
operates it: the task session while a task row covers the work (`koine/0.4/A05/T06`: the fixes
of 1.0.3 and the canary, OD-D686), otherwise the project session of the current koine version.
None of them is changed by this tool or this page.
