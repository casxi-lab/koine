# summary.py <diff.json> <from data> <to data>: the differences by kind and by the fields that differ, and the search shards' documents per group
import collections, json, os, sys

d = json.load(open(sys.argv[1]))
print('sameInput', d.get('sameInput'))
GONE = object()


def paths(a, b, at=''):
    if a == b:
        return []
    if isinstance(a, dict) and isinstance(b, dict):
        return [p for k in sorted({*a, *b}) for p in paths(a.get(k, GONE), b.get(k, GONE), f'{at}.{k}' if at else k)]
    return [f'{at} ' + ('added' if a is GONE else 'removed' if b is GONE else 'changed')]


for part in ('entities', 'edges', 'diagnostics'):
    x = d[part]
    print(part, {k: (len(v) if isinstance(v, list) else v) for k, v in x.items()})
    for how in ('added', 'removed'):
        for k, n in collections.Counter((i['value'].get('kind') or i['value'].get('code')) for i in x[how]).most_common():
            print(' ', how, k, n)
    by = collections.defaultdict(list)
    for c in x['changed']:
        a, b = c['from']['value'], c['to']['value']
        by[(b.get('kind') or b.get('code'), b.get('project'), tuple(paths(a, b)))].append(b.get('id') or b.get('message'))
    for (kind, project, fields), ids in sorted(by.items(), key=str):
        print(' ', 'changed', kind, project, len(ids), '; '.join(fields), 'e.g.', ids[:3])

for side in sys.argv[2:4]:
    m = json.load(open(os.path.join(side, 'search.json')))
    of, kinds = {}, collections.Counter()
    for s in m['shards']:
        for doc in json.load(open(os.path.join(side, s['file']))):
            of[doc['id']] = s['group']
            if doc['id'].startswith(('OD-', 'KD-', 'WD-', 'UD-')):
                kinds[s['group']] += 1
    print(side, 'documents', len(of), 'shards', len(m['shards']), 'groups', dict(sorted(collections.Counter(of.values()).items())))
    print('  decisions by group', dict(sorted(kinds.items())))
