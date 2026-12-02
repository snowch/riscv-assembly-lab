"""Recheck only transport-failed current files, keeping original results intact."""
import urllib.request, json, hashlib
base='https://snowch.github.io/riscv-assembly-lab/'
expected='8ce729d1168786ed281b9985783eb5d8584fc275'
def read(path):
    with urllib.request.urlopen(urllib.request.Request(base+path,headers={'Cache-Control':'no-cache'}),timeout=60) as r:
        return r.read()
m=json.loads(read('release.json'))
assert m['commit']==expected
entries={r['path']:r for r in m['files']}
failed=[r for r in map(json.loads,open('published-integrity.ndjson')) if r.get('match')==False]
for f in failed:
    assert f['kind'] in ('current-root','current-immutable') and f['error']=='HTTP Error 503: Service Unavailable'
    p=f['path']; rel=p.removeprefix('releases/'+m['id']+'/'); e=entries[rel]
    raw=read(p); h=hashlib.sha256(raw).hexdigest(); ok=len(raw)==e['bytes'] and h==e['sha256']
    print(json.dumps(dict(path=p,match=ok,bytes=len(raw),sha256=h,expectedBytes=e['bytes'],expectedSha256=e['sha256'],retryOf=f['error'])),flush=True)
    assert ok
assert json.loads(read('release.json'))['commit']==expected
