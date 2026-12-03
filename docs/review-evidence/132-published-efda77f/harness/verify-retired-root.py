"""Read-only HTTP status check for retired current-root lesson routes."""
import json, urllib.request, urllib.error, sys
base=sys.argv[1].rstrip("/")+"/"
removed=["addition","constants-and-inputs","register-reuse","instruction-order","zero-register","hexadecimal","signed-readings","building-constants","word-arithmetic"]
for route in removed:
    url=base+"lessons/"+route+"/"
    try:
        with urllib.request.urlopen(urllib.request.Request(url,headers={"Cache-Control":"no-cache"}),timeout=30) as r: code=r.status
    except urllib.error.HTTPError as e: code=e.code
    print(json.dumps({"route":route,"status":code}))
    assert code==404
