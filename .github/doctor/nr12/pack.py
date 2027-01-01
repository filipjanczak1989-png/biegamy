"""Pakuj logi tylko z zamkniętego laboratorium. Uruchom w czystej kopii kandydata."""
from pathlib import Path
import sys,os,re,hashlib,json,subprocess
sha='4a26efa24c374c6832dfd71c248f0777e93240ae'
a,b,out=map(Path,sys.argv[1:])
def git(*a):return subprocess.check_output(['git',*a],text=True).strip()
assert __debug__ and git('rev-parse','HEAD')==sha and not git('status','--porcelain')
def read(p):return json.loads(p.read_text())
assert read(a/'XI/decision.json')['product']==read(a/'X/run.json')['product']==read(b/'ix/decision.json')['sha']==sha
assert read(a/'X/run.json')['finished'] and read(b/'ix/run.json')['finished']
assert (b/'chromium.rc').exists() and (b/'start/before').read_text().strip()==sha
out.mkdir(parents=True,exist_ok=False)
hashes={}
def copy(p,key):
 raw=p.read_bytes()
 if not raw:return
 text=raw.decode(errors='replace')
 text=re.sub('/home/[^/\\s]+/','/home/lab/',text)
 text=re.sub(r'(?i)([?&](?:code|key|token|sid|access_token|session)=)[^\s&"]+',r'\1[redacted]',text)
 text=re.sub(r'(?i)((?:cookie|authorization|set-cookie)\s*:\s*)[^\n]+',r'\1[redacted]',text)
 text=re.sub(r'(?i)("(?:token|access_token|secret|password|haslo|cookie|refresh_token|pin|apiKey|session)"\s*:\s*")[^"]+"',r'\1[redacted]"',text)
 assert not re.search(r'ghp_[A-Za-z0-9]{30}|github_pat_|-----BEGIN .*PRIVATE KEY|sk-proj-',text),p
 dst=out/key
 dst.parent.mkdir(parents=True,exist_ok=True)
 dst.write_text(text)
 hashes[str(key)]=hashlib.sha256(raw).hexdigest()
for folder,prefix in [(a,'suite'),(b,'extra')]:
 for f in sorted(folder.rglob('*')):
  if f.is_symlink() or not f.is_file():continue
  if f.suffix not in ['.log','.rc','.json','.txt','.csv'] and f.name not in ['list','components','before','after','sealXI']:continue
  if f.suffix in ['.json','.csv'] and f.stat().st_size>5000000:continue
  copy(f,Path(prefix)/f.relative_to(folder))
(out/'raw.json').write_text(json.dumps(hashes,indent=2))

# Zestawienie zawiera materiał historyczny spoza czynnej aplikacji.
import zipfile
summary=out/'suite/pakiet.json'
with zipfile.ZipFile(summary.with_suffix('.zip'),'w',zipfile.ZIP_DEFLATED) as z:
 z.write(summary,summary.name)
summary.unlink()
for table in out.rglob('*.csv'):
 table.write_bytes(table.read_bytes().replace(b'\r\n',b'\n'))
