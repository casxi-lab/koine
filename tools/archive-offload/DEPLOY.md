# Deploying archive-offload

These steps install the tool in its state directory, set up the bucket and the identities
once, and run wave 0. Nothing here runs before the owner has approved it: the session shows
each block of commands to the owner first, and the owner runs the cloud commands with their
own login. Usage, thresholds and failures are in [`README.md`](README.md).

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
   range.

## 1. One-time cloud setup (owner)

Show this block to the owner; the owner runs it. It creates the bucket with 90-day soft delete
and per-object retention enabled (no object is ever sealed by the tool: owner decision), the
upload service account with create and read rights on this bucket only, and the owner's right
to impersonate it.

```sh
gcloud storage buckets create gs://$B --project=$P --location=us-west1 --default-storage-class=ARCHIVE \
  --uniform-bucket-level-access --public-access-prevention --soft-delete-duration=90d --enable-per-object-retention
gcloud storage buckets update gs://$B --update-labels=managed-by=archive-offload,purpose=repository-archive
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
gcloud iam service-accounts add-iam-policy-binding $SA --project=$P \
  --member=user:<owner account> --role=roles/iam.serviceAccountTokenCreator
```

**Reading the bucket settings (needs the owner's decision).** The freeze check before every
removal and `audit --remote` assert the bucket settings (soft delete 90 days, versioning off,
per-object retention on) and the exact bucket IAM policy, as the service account. Neither
`roles/storage.objectCreator` nor `roles/storage.objectViewer` holds `storage.buckets.get` or
`storage.buckets.getIamPolicy`, so with the setup above these checks fail, and the tool fails
closed: nothing is ever removed. The tool never falls back to the owner's login. One way that
adds read rights only: a custom role with exactly those two permissions, bound on this bucket
to the service account, and added to `gcs.bucket_iam` in `archive-offload.toml` (a reviewed
change):

```sh
gcloud iam roles create archiveOffloadBucketReader --project=$P \
  --title="archive-offload bucket settings reader" \
  --permissions=storage.buckets.get,storage.buckets.getIamPolicy
gcloud storage buckets add-iam-policy-binding gs://$B --member=serviceAccount:$SA \
  --role=projects/$P/roles/archiveOffloadBucketReader
```

## 2. Install the tool (session)

```sh
umask 077; mkdir -p "$A/bin"; chmod 700 "$A" "$A/bin"
for f in archive-offload.py archive-offload archive-offload.toml README.md RECOVERY.md SHA256SUMS; do
  cp "$S/$f" "$A/bin/$f.new"; done
(cd "$A/bin" && sed 's/  \(.*\)$/  \1.new/' SHA256SUMS.new | shasum -a 256 -c -)
for f in archive-offload.py archive-offload archive-offload.toml README.md RECOVERY.md SHA256SUMS; do
  mv "$A/bin/$f.new" "$A/bin/$f"; done
chmod 0500 "$A/bin/archive-offload" "$A/bin/archive-offload.py"
"$A/bin/archive-offload" --version
"$A/bin/archive-offload" doctor --offline     # reports what step 3 has not set up yet
```

Each file changes only by `rename(2)` of a complete file; a run already going keeps the code it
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
| 0.6 | describe returns generation, MD5 and CRC32C; `cat '#<generation>'` reads an ARCHIVE object; truncation is caught | `selftest --remote`; the tests cover truncation with the fake |
| 0.7 | the service account cannot set a retention; the bucket's per-object retention is on (write the field name into `gcs.retention_field`) | `selftest --remote`; owner: `gcloud storage buckets describe gs://$B --format=json` |
| 0.8 | bucket IAM exactly as asserted, versioning off, soft delete 90 days, the service account has no user-managed keys | `doctor` (after the decision in step 1); owner: `gcloud iam service-accounts keys list --iam-account=$SA --managed-by=user` |
| 0.9 | the lien from per-object retention exists | owner, with the alpha component: `gcloud alpha resource-manager liens list --project=$P`; otherwise recorded as not checked |
| 0.10 | effective `storage/process_count`, `thread_count`, composite uploads, tracker directory, file logging | `doctor` prints them |
| 0.11 | the manual recipe and the wrapper work under zsh, bash and fish | `selftest` |
| 0.12 | the whole flow on a synthetic batch | the tests (fake gcloud) and `selftest` (pack, V1, restore); against the real bucket `selftest --remote`. The tool uploads batches only from the configured categories, so the first full flow on the real bucket is the canary, which stops before removal until the owner has reviewed it |
| 0.13 | soft-delete recovery | owner: `gcloud storage rm 'gs://$B/<test object>#<generation>'`; session: `audit --remote --include-test` must report it; owner: `gcloud storage restore 'gs://$B/<test object>#<generation>'`; session: `audit --remote --include-test` again, and record whether the generation, the MD5 and the `sha256` metadata survived. If the generation changes, the tool needs a mapping (old to new generation) before wave 1: a reviewed change |

After wave 0, `gc-report` prints the owner's delete lines for the test objects.

## 5. Canary and backfill

Wave by wave, one at a time; the next wave starts only when the last one's `audit --remote` is
clean, its answer file is written and its notices are sent.

1. **Canary** `disk-cleanup/20261027T060200Z`: `plan`, `run --deep all`; the owner runs a
   breakglass drill on one part on another machine (RECOVERY.md); `restore --all --dest` and a
   full tree compare; a full `audit --remote` before the question; the owner reviews the receipt
   and `OFFLOADED.md` before the removal. Check that the cited receipts stayed (K3b) and that
   `audit --citations` is clean.
2. **1b** `20261105T194340Z-line6-domains-batch2` (read-only files, bundles, a cited large
   directory): full restore and compare before wave 2.
3. **Waves 2–4** as the design lists them, at most 10 batches per question, oldest first.

## 6. Rule changes (owner approval)

Only after the canary, with the owner's approval: the pointer in the project group's
`AGENTS.md` (disk cleanup and heavy jobs), the sentence in `REPOSITORY-LAYOUT.md`, and the
memory pointer. None of them is changed by this tool or this page.
