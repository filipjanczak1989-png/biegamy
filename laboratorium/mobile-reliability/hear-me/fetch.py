"""Explicit opt-in model preparation, separate from offline workers."""
import sys,json,hashlib,os,urllib.request,shutil,tempfile,zipfile
from pathlib import Path
root=Path(os.environ['M'])
spec=json.loads(Path('models.json').read_text())
def valid(path,digest):
    if not path.is_file():return False
    with path.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()==digest
for key in sys.argv[1:]:
    part=spec[key]
    for name,digest in part['files'].items():
        dest=root/name if key=='vosk' else root/(key+'-model')/name
        dest.parent.mkdir(parents=True,exist_ok=True)
        if not valid(dest,digest):
            with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
                new=Path(tmp)/'download'
                with urllib.request.urlopen(part['url']+name,timeout=180) as r,new.open('wb') as f:
                    shutil.copyfileobj(r,f)
                if not valid(new,digest):raise ValueError(name)
                new.replace(dest)
        if key=='vosk':
            with zipfile.ZipFile(dest) as z:z.extractall(root)
        print(dest,flush=True)
