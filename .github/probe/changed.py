# changed.py <diff.json>: every added, removed, changed and moved item, one line each, a changed one with the values of its fields cut
import json, sys

d = json.load(open(sys.argv[1]))
cut = lambda v: (lambda s: s if len(s) <= 160 else s[:157] + '...')(json.dumps(v, ensure_ascii=False))
for part in ('entities', 'edges', 'diagnostics'):
    for how in ('added', 'removed'):
        for i in d[part][how]:
            print(part, how, i['key'][:200], cut(i['value']) if part == 'diagnostics' else '')
    for how in ('changed', 'moved'):
        for c in d[part][how]:
            print(part, how, c['key'][:200], '; '.join(f"{f}: {cut(c['from']['value'].get(f))} -> {cut(c['to']['value'].get(f))}" for f in c['fields']))
