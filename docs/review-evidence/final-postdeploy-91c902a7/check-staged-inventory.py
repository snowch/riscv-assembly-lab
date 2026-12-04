"""Local-only exact Git-tree inventory/link parser sanity check, not public smoke."""
import ast,hashlib,json,pathlib,subprocess,os
from html.parser import HTMLParser
from urllib.parse import urljoin,urlsplit,unquote
root=pathlib.Path(__file__).resolve().parent
repo=os.environ["EXACT_GIT_REPO"]
commit="91c902a779f1a684f94f8b1e29a2bddf5f76b51b";approved="9d39041ace176badf969a6725def98e3c347fdf5"
base="https://snowch.github.io/riscv-assembly-lab/"
git=lambda *args:subprocess.check_output(["git","-C",repo,*args])
tree=git("rev-parse",commit+"^{tree}");assert tree==git("rev-parse",approved+"^{tree}")
paths={x.removeprefix("site/") for x in git("ls-tree","-r","--name-only",commit,"site").decode().splitlines()}
assert len(paths)==502
assert git("show",commit+":site/course/catalog.json")== (root/"expected-catalogue.json").read_bytes()
assert git("show","2e6347f0ef7f8bfb9b990dfe7082b0c8722f7734:site/course/catalog.json")== (root/"pre-clean-catalogue.json").read_bytes()
rows=[]
for f in sorted((root/"approved").rglob("*")):
 if f.is_file():
  path=str(f.relative_to(root/"approved"))
  data=git("show",commit+":"+path);assert data==f.read_bytes()
  rows.append({"path":path,"blob":git("rev-parse",commit+":"+path).decode().strip(),"sha256":hashlib.sha256(data).hexdigest()})
# Extract the public harness's HTML parser definition only, not its execution.
code=ast.parse((root/"verify-final-publication.py").read_text());fragment=ast.Module(body=[n for n in code.body if isinstance(n,ast.ClassDef) and n.name=="Links"],type_ignores=[])
exec(compile(fragment,"verify-final-publication.py","exec"),globals())
html={}
for path in sorted(paths):
 if path.endswith(".html"):
  parser=Links();parser.feed(git("show",commit+":site/"+path).decode("utf8"));html[path]=parser
assert len(html)==123
dangling=[];links=0
for page,parsed in html.items():
 for tag,attribute,value in parsed.links:
  target=urlsplit(urljoin(base+page,value));origin=urlsplit(base)
  if target.netloc!=origin.netloc or target.scheme not in ("https","http") or not target.path.startswith(origin.path):continue
  relative=unquote(target.path[len(origin.path):])
  if not relative or relative.endswith("/"):relative+="index.html"
  elif relative not in paths and relative+"/index.html" in paths:relative+="/index.html"
  fragment=unquote(target.fragment);ok=relative in paths
  if ok and fragment and relative in html:ok=fragment in html[relative].targets
  links+=1
  if not ok:dangling.append({"page":page,"target":relative,"fragment":fragment,"attribute":attribute,"original":value})
report={"approved":approved,"main":commit,"tree":tree.decode().strip(),"zeroTreeDelta":True,"trackedSitePaths":len(paths),"htmlPages":len(html),"references":links,"dangling":dangling,"sourceProvenance":rows,"scope":"local Git-only inventory/parser sanity; no live HTTP or browser"}
(root/"exact-main-comparison.json").write_text(json.dumps(report,indent=2)+"\n")
print(json.dumps({k:v for k,v in report.items() if k!="sourceProvenance"}))
assert not dangling
