#!/usr/bin/env python3
"""A fake gcloud for the archive-offload tests: the few `gcloud storage` calls the tool makes,
on a directory instead of a bucket.

Semantics modelled on Cloud Storage as the design describes it:
- objects are only created, never overwritten by the service account: a create with
  --if-generation-match=0 on a live name fails, an overwrite without it needs delete
  permission;
- every failure exits 1 (as gcloud does), with a message on stderr;
- a wrong --content-md5 is refused and creates nothing;
- objects are read by generation (`gs://b/o#gen`);
- a call with --impersonate-service-account=SA has the permissions that the bucket policy
  (<root>/iam.json) grants serviceAccount:SA, through the predefined roles below and the custom
  roles in <root>/roles.json ({"projects/<p>/roles/<id>": [permissions]}). With the policy the
  tests write, the service account can create and read objects and read the bucket settings
  and policy (the custom reader role, OD-D476), but cannot delete, so a client-side hash
  mismatch leaves the corrupt object behind; without the reader binding, `buckets describe`
  and `get-iam-policy` are refused;
- a call without impersonation acts as the owner, who can delete (soft delete) and restore;
  the tests use it to play "a principal with delete rights deleted the object". A restore
  makes a new live object with a new generation (wave 0, item 0.13), as Cloud Storage does.

Faults are read from <root>/faults.json, a list of {"op", "match", "action", "count"}.
Every call is appended to <root>/calls.jsonl.
"""

import base64
import fnmatch
import hashlib
import json
import os
import sys

ROOT = sys.argv[1]
ARGS = sys.argv[2:]
NOT_FOUND = 1
SA_FLAG = "--impersonate-service-account="
# predefined roles, the permissions the tool's calls need (Cloud Storage IAM roles)
ROLE_PERMISSIONS = {
    "roles/storage.objectCreator": {"storage.objects.create"},
    "roles/storage.objectViewer": {"storage.objects.get", "storage.objects.list"},
    "roles/storage.objectAdmin": {"storage.objects.create", "storage.objects.delete",
                                  "storage.objects.get", "storage.objects.list",
                                  "storage.objects.restore", "storage.objects.update",
                                  "storage.objects.setRetention"},
    "roles/storage.legacyBucketReader": {"storage.buckets.get", "storage.objects.list"},
    "roles/storage.legacyBucketOwner": {"storage.buckets.get", "storage.buckets.getIamPolicy",
                                        "storage.buckets.setIamPolicy", "storage.buckets.update",
                                        "storage.objects.create", "storage.objects.delete",
                                        "storage.objects.list"},
    "roles/storage.legacyObjectOwner": {"storage.objects.get", "storage.objects.update"},
}


def load(path, default):
    try:
        with open(path) as f:
            return json.load(f)
    except FileNotFoundError:
        return default


def save(path, obj):
    tmp = path + ".tmp"
    with open(tmp, "w") as f:
        json.dump(obj, f, indent=1, sort_keys=True)
    os.replace(tmp, path)


def crc32c(data: bytes) -> str:
    poly = 0x82F63B78
    table = []
    for i in range(256):
        c = i
        for _ in range(8):
            c = (c >> 1) ^ poly if c & 1 else c >> 1
        table.append(c)
    crc = 0xFFFFFFFF
    for b in data:
        crc = table[(crc ^ b) & 0xFF] ^ (crc >> 8)
    return base64.b64encode((crc ^ 0xFFFFFFFF).to_bytes(4, "big")).decode()


def die(msg, code=1):
    sys.stderr.write("ERROR: " + msg + "\n")
    sys.exit(code)


def sa_permissions(sa):
    """What the bucket policy grants serviceAccount:<sa>."""
    roles = dict(ROLE_PERMISSIONS)
    roles.update({k: set(v) for k, v in load(os.path.join(ROOT, "roles.json"), {}).items()})
    perms = set()
    for b in load(os.path.join(ROOT, "iam.json"), {"bindings": []}).get("bindings", []):
        if f"serviceAccount:{sa}" in b.get("members", []):
            perms |= roles.get(b["role"], set())
    return perms


def need(sa, perms, perm):
    if sa is not None and perm not in perms:
        die(f"HTTPError 403: {sa} does not have {perm} access to the Google Cloud Storage "
            "bucket. Permission '" + perm + "' denied on resource (or it may not exist).")


def fault(op, name):
    faults = load(os.path.join(ROOT, "faults.json"), [])
    for f in faults:
        if f["op"] == op and fnmatch.fnmatch(name, f.get("match", "*")) and f.get("count", 1) > 0:
            f["count"] = f.get("count", 1) - 1
            save(os.path.join(ROOT, "faults.json"), faults)
            return f["action"]
    return None


def parse_url(url):
    if not url.startswith("gs://"):
        die(f"not a gs:// URL: {url}", 2)
    rest = url[5:]
    bucket, _, name = rest.partition("/")
    gen = None
    if "#" in name:
        name, _, gen = name.partition("#")
    return bucket, name, gen


def db():
    return load(os.path.join(ROOT, "objects.json"), {"next": 1791000000000000, "objects": []})


def find(d, bucket, name, gen=None, live=True):
    for o in d["objects"]:
        if o["bucket"] == bucket and o["name"] == name and (gen is None or o["generation"] == gen):
            if live and not o["live"]:
                continue
            return o
    return None


def data_path(o):
    return os.path.join(ROOT, "data", o["generation"])


def describe_json(o):
    d = {"bucket": o["bucket"], "name": o["name"], "generation": o["generation"],
         "size": o["size"], "md5_hash": o["md5"], "crc32c_hash": o["crc32c"],
         "storage_class": o["storage_class"], "custom_fields": o["meta"],
         "storage_url": f"gs://{o['bucket']}/{o['name']}#{o['generation']}"}
    if o.get("component_count"):  # a composite object (the tests set it by hand)
        d["component_count"] = o["component_count"]
    return d


def create(d, bucket, name, data, storage_class, meta):
    gen = str(d["next"])
    d["next"] += 1
    os.makedirs(os.path.join(ROOT, "data"), exist_ok=True)
    with open(os.path.join(ROOT, "data", gen), "wb") as f:
        f.write(data)
    o = {"bucket": bucket, "name": name, "generation": gen, "size": len(data),
         "md5": base64.b64encode(hashlib.md5(data).digest()).decode(), "crc32c": crc32c(data),
         "storage_class": storage_class, "meta": meta, "live": True, "soft_deleted": False}
    d["objects"].append(o)
    return o


def main():
    flags = {}
    pos = []
    for a in ARGS:
        if a.startswith("--"):
            k, _, v = a[2:].partition("=")
            flags[k] = v
        else:
            pos.append(a)
    sa = next((a[len(SA_FLAG):] for a in ARGS if a.startswith(SA_FLAG)), None)
    perms = sa_permissions(sa) if sa is not None else set()
    with open(os.path.join(ROOT, "calls.jsonl"), "a") as f:
        f.write(json.dumps({"args": ARGS, "as": "sa" if sa else "owner"}) + "\n")
    if pos[:1] == [] and "version" in flags:
        print("Google Cloud SDK 583.0.0\nbq 2.1.38\ncore 2026.12.01")
        return
    cmd = pos[:3]
    d = db()
    if pos[:2] == ["storage", "cp"]:
        src, url = pos[2], pos[3]
        bucket, name, _ = parse_url(url)
        act = fault("cp", name)
        if act == "fail_before":
            die("simulated network failure before the upload")
        with open(src, "rb") as f:
            data = f.read()
        md5 = base64.b64encode(hashlib.md5(data).digest()).decode()
        if "content-md5" in flags and flags["content-md5"] != md5:
            die("HTTPError 400: Provided MD5 hash does not match the calculated MD5 hash")
        need(sa, perms, "storage.objects.create")
        live = find(d, bucket, name)
        if live is not None:
            if flags.get("if-generation-match") == "0":
                die("HTTPError 412: At least one of the pre-conditions you specified did not hold.")
            need(sa, perms, "storage.objects.delete")
            live["live"] = False
            live["soft_deleted"] = True
        meta = {}
        if flags.get("custom-metadata"):
            for kv in flags["custom-metadata"].split(","):
                k, _, v = kv.partition("=")
                meta[k] = v
        if act == "corrupt":
            data = data[:-1] + bytes([data[-1] ^ 0xFF]) if data else b"x"
        o = create(d, bucket, name, data, flags.get("storage-class", "STANDARD"), meta)
        save(os.path.join(ROOT, "objects.json"), d)
        if act == "corrupt":
            if sa is None or "storage.objects.delete" in perms:
                o["live"] = False
                o["soft_deleted"] = True
                save(os.path.join(ROOT, "objects.json"), d)
                die("Hash mismatch: the object was deleted")
            die("Hash mismatch: deleting the object... HTTPError 403: caller does not have "
                "storage.objects.delete access")
        if act == "fail_after_create":
            die("simulated network failure after the object was created")
        return
    if cmd == ["storage", "objects", "describe"]:
        need(sa, perms, "storage.objects.get")
        bucket, name, gen = parse_url(pos[3])
        o = find(d, bucket, name, gen)
        if o is None:
            die(f"gs://{bucket}/{name} not found: 404.", NOT_FOUND)
        print(json.dumps(describe_json(o)))
        return
    if pos[:2] == ["storage", "cat"]:
        need(sa, perms, "storage.objects.get")
        bucket, name, gen = parse_url(pos[2])
        o = find(d, bucket, name, gen)
        if o is None:
            die(f"gs://{bucket}/{name} not found: 404.")
        act = fault("cat", name)
        if act == "fail":
            die("simulated read failure")
        with open(data_path(o), "rb") as f:
            data = f.read()
        if act == "truncate":
            data = data[: len(data) // 2]
        sys.stdout.buffer.write(data)
        return
    if pos[:2] == ["storage", "hash"]:
        with open(pos[2], "rb") as f:
            print(json.dumps({"crc32c_hash": crc32c(f.read()), "url": pos[2]}))
        return
    if pos[:2] == ["storage", "rm"]:
        bucket, name, gen = parse_url(pos[2])
        need(sa, perms, "storage.objects.delete")
        o = find(d, bucket, name, gen)
        if o is None:
            die(f"gs://{bucket}/{name} not found: 404.")
        o["live"] = False
        o["soft_deleted"] = True
        save(os.path.join(ROOT, "objects.json"), d)
        return
    if pos[:2] == ["storage", "restore"]:
        # as Cloud Storage does (wave 0, item 0.13): the restored object is a new live object
        # with a new generation and the same bytes, MD5, CRC32C, storage class and metadata;
        # the soft-deleted generation is not described any more
        bucket, name, gen = parse_url(pos[2])
        need(sa, perms, "storage.objects.restore")
        for o in d["objects"]:
            if o["bucket"] == bucket and o["name"] == name and o["generation"] == gen \
                    and o["soft_deleted"] and not o.get("restored_as"):
                if find(d, bucket, name) is not None:
                    die("HTTPError 412: a live object of that name exists")
                with open(data_path(o), "rb") as f:
                    data = f.read()
                n = create(d, bucket, name, data, o["storage_class"], dict(o["meta"]))
                n["md5"], n["crc32c"] = o["md5"], o["crc32c"]
                o["restored_as"] = n["generation"]
                save(os.path.join(ROOT, "objects.json"), d)
                sys.stderr.write(f"Restoring gs://{bucket}/{name}#{gen}...\n")
                return
        die("no soft-deleted object")
    if cmd == ["storage", "objects", "update"]:
        need(sa, perms, "storage.objects.setRetention")
        die("not modelled", 2)
    if cmd == ["storage", "buckets", "describe"]:
        need(sa, perms, "storage.buckets.get")
        print(json.dumps(load(os.path.join(ROOT, "bucket.json"), {})))
        return
    if cmd == ["storage", "buckets", "get-iam-policy"]:
        need(sa, perms, "storage.buckets.getIamPolicy")
        print(json.dumps(load(os.path.join(ROOT, "iam.json"), {"bindings": []})))
        return
    if pos[:2] == ["config", "get"]:
        return
    if pos[:3] == ["iam", "service-accounts", "keys"]:
        print("[]")
        return
    die(f"fake gcloud: unsupported call {ARGS}", 2)


if __name__ == "__main__":
    main()
