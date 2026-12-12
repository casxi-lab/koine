# Recovering offloaded files by hand

This page explains how to get files back from the archive bucket without the archive-offload
tool. It is uploaded unchanged to the bucket as `v1/_meta/RECOVERY-<sha256>.md`, so it names no
machine path, no project and no secret. `<bucket>`, `<identity>` and the other angle-bracket
words are placeholders.

## What you need

- `gcloud` (Google Cloud CLI) signed in as an account that can read the bucket.
- `age` 1.x and an age identity whose public key is in `v1/_meta/recipients-<sha256>.txt`
  (there are two: the working identity and the offline breakglass identity).
- `zstd` 1.5 or later (the payload was compressed with a long window: decompress with
  `--long=31`).
- A `tar` that reads PAX archives (bsdtar or GNU tar).
- `shasum -a 256` or `sha256sum`.
- A work directory on a disk with room for one part twice over (ciphertext plus plaintext; a
  part holds up to a few GiB). Do not use a small system disk or a RAM-backed `/tmp`.

## Bucket layout

```
v1/_meta/RECOVERY-<sha256>.md                 this page (one object per version)
v1/_meta/tool/archive_offload-<sha256>.py     every tool version that uploaded something
v1/_meta/recipients-<sha256>.txt              the age public keys
v1/<group>/<category>/<batch>/<attempt>/part-NNNN-<sha256>.tar.zst.age
v1/<group>/<category>/<batch>/<attempt>/index-<sha256>.jsonl.gz.age
v1/<group>/<category>/<batch>/<attempt>/manifest-<sha256>.json.age
v1/<group>/<category>/<batch>/<attempt>/receipt-<sha256>.json.age
test/<UTC>/...                                self-test objects only
```

- `<sha256>` in a name is the SHA-256 of that object's bytes (the ciphertext). Check it after
  every download.
- `<attempt>` is a UTC time. A batch can have several attempts; only some are complete.
- Objects are written once and never replaced. Read them by generation (`gs://...#<gen>`);
  the receipt and the manifest list the generation every object had when it was uploaded.
- Custom metadata on each part: `sha256`, `tar-sha256`, `plain-bytes`, `members`, `part`,
  `attempt`, `plan-sha256`, `tool`.

## Which attempt to use

An attempt is complete when it has a `receipt-*` object and every object its manifest lists is
still there. Use the latest complete attempt of a batch. An object that was deleted and then
restored within the soft-delete period comes back with a new generation (same bytes and
metadata; seen in the bucket's first tests): find it by name (`gcloud storage ls -a
'gs://<bucket>/<name>'` lists its live generation) and use it when `shasum -a 256` matches the
SHA-256 in the name. The batch's stub on disk lists such objects in `offload/events.jsonl`: each
line with `"event":"generation"` gives `object`, `old` and `new` (the stub's other files keep
the generation of the upload).

The manifest is written only after every part was read back and checked; the receipt is written
only after the owner approved the attempt (to remove the local copy, or to keep it with the
cloud copy as a backup). An attempt with a manifest but no receipt was verified but never
approved; its parts are still good copies of the files as they were when it was packed.

## Steps

```sh
mkdir -m 700 <work-dir> && cd <work-dir>

# 1. list every object of the batch, with generations
gcloud storage ls -r -a 'gs://<bucket>/v1/<group>/<category>/<batch>/'

# 2. fetch and open the receipt, the manifest and the index of the chosen attempt
gcloud storage cp 'gs://<bucket>/v1/.../<attempt>/receipt-<sha>.json.age#<gen>' r.age
shasum -a 256 r.age                                 # must equal <sha> in the name
age -d -i <identity> r.age > receipt.json
gcloud storage cp 'gs://<bucket>/v1/.../<attempt>/index-<sha>.jsonl.gz.age#<gen>' i.age
shasum -a 256 i.age
age -d -i <identity> i.age | gzip -dc > index.jsonl

# 3. find the part that holds a file: by path or by content SHA-256
grep -F '"p":"<path inside the batch>"' index.jsonl
grep -F '"h":"<sha256 of the file>"' index.jsonl      # the "part" field is the part number

# 4. fetch the part and check it
gcloud storage cp 'gs://<bucket>/v1/.../<attempt>/part-0003-<sha>.tar.zst.age#<gen>' p.age
shasum -a 256 p.age                                 # must equal <sha> in the name

# 5. decrypt, decompress and unpack (all of it, or name members after -C NEWDIR)
mkdir NEWDIR
age -d -i <identity> p.age | zstd -d --long=31 | tar -xpf - -C NEWDIR [<batch>/<path>]

# 6. check every file of the part against the list packed with it (skip this step when the
#    list is empty: a part of only directories and links has none, and shasum exits 1 on an
#    empty list)
cd NEWDIR/<batch> && shasum -a 256 -c .offload-parts/part-0003.SHA256SUMS
```

If your account cannot read the bucket directly but may act as the upload service account, add
`--impersonate-service-account=<service account>` to each `gcloud storage` command. When your
own account can read the bucket, leave it out.

## The index

`index.jsonl` starts with one header line (`schema`, `batch`, `attempt`, `plan_sha256`). Every
other line is one entry of the batch:

| key | meaning |
| --- | --- |
| `p` | path inside the batch, `/`-separated |
| `t` | `f` file, `d` directory, `l` symbolic link |
| `m` | permission bits, octal |
| `s` | size in bytes (files) |
| `mt`, `ct` | modification and change time, nanoseconds since 1970 |
| `dev`, `ino` | device and inode when it was planned (for the tool's own checks) |
| `h` | SHA-256 of the file's content |
| `l` | link text (links) |
| `part` | the part that holds it |
| `keep` | why it was kept on disk (empty when it was removed locally) |

Every part starts with a member `<batch>/.offload-parts/part-NNNN.SHA256SUMS` listing the
files of that part. That member is the tool's and is not one of the batch's files. Member
modification times in the tar are whole seconds; the index has them to the nanosecond.

## The stub's deletion log

A batch whose payload was removed keeps `offload/deleted.jsonl` on disk: one line per payload
file that is no longer there, with `p`, `h` and `s` as in the index and `t` the time. The
indexed version (`h`) of every such file is in the cloud. Two kinds of line say more:

- `"recovered": true`: the file went without a line once a removal of the batch had started,
  and the tool had not kept it or stopped on it since that removal started; the next run wrote
  the line. Normally the tool removed it and a crash lost its line (a file removed by hand in
  that window looks the same).
- `"moved_out": true`: the tool did not remove the file. It changed while the tool was removing
  the batch (also after a removal that was interrupted), so the tool kept it or stopped on it
  and said to move it out, and it was moved out of the batch by hand before any later removal
  started; that version is wherever it was moved to and is not in the cloud.

## A half-written log line

The stub's `offload/events.jsonl`, `offload/deleted.jsonl` and `offload/pins.jsonl`, like the
tool's own logs, hold one JSON object per line, each line written whole with its newline. A
crash or a power loss while a line is written can leave the last line cut off, without its
newline. The tool then stops before it changes anything and names the file, the line and the
byte it starts at (`<first byte>` below); it never repairs a log itself. Cut that line off and
keep the damaged file:

```sh
cd <directory of the file>
cp -p <file> <file>.cut-<UTC>                        # the damaged file, kept
head -c <first byte> <file>.cut-<UTC> > <file>.new   # every line before the cut-off one
chmod 600 <file>.new && mv <file>.new <file>
```

Then run the tool again. The kept copy shows what the lost line began with. The next run
writes a lost `deleted.jsonl` line again (`"recovered": true`); a lost `pins.jsonl` line is a
pin that was not recorded: pin that path again. A lost `generation` line of the stub's
`events.jsonl` is not written again: copy that line as it is from the tool's
`<state>/log/generations.jsonl`. A bad line that is not the last one, or that ends with a
newline, was not cut off this way: leave the file as it is and tell the owner.

## A full batch

The manifest gives each part a role. Unpack the `stub` parts first (part 0, and the next few
when the batch has very many directories: they hold every directory, every link and the files
that stayed on disk), then every `payload` part, into the same `NEWDIR`. Directory modification
times are in the index (`mt` of `d` entries); set them last if they matter.
