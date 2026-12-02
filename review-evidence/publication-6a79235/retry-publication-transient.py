"""Retry only transient HTTP 503 failures from actual retained/current integrity scan."""
import urllib.request, json, hashlib
base='https://snowch.github.io/riscv-assembly-lab/'
expected='6a79235a3201afebf4a8d0a53506896dd5f84717'
def read(path):
    with urllib.request.urlopen(urllib.request.Request(base+path,headers={'Cache-Control':'no-cache'}),timeout=60) as r: return r.read()
m=json.loads(read('release.json'))
assert m['commit']==expected
manifests={i:json.loads(read('releases/'+i+'/release.json')) for i in m['retainedReleases']}
manifests[m['id']]=m
failed=[r for r in map(json.loads,open('published-integrity.ndjson')) if r.get('match')==False]
for f in failed:
    assert f['error']=='HTTP Error 503: Service Unavailable'
    p=f['path']
    if p.startswith('releases/'):
        _,release,rel=p.split('/',2)
    else:
        release,rel=m['id'],p
    e=next(r for r in manifests[release]['files'] if r['path']==rel)
    raw=read(p); h=hashlib.sha256(raw).hexdigest(); ok=len(raw)==e['bytes'] and h==e['sha256']
    print(json.dumps(dict(path=p,match=ok,bytes=len(raw),sha256=h,expectedBytes=e['bytes'],expectedSha256=e['sha256'],retryOf=f['error'])),flush=True)
    assert ok
assert json.loads(read('release.json'))['commit']==expected
