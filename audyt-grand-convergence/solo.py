"""Osobna sesja po zakończeniu innych prób, z własnymi katalogami bazy i kadrów."""
from pathlib import Path
import tempfile,subprocess as sp,sys,os,shutil
d=Path(__file__).resolve().parent
with tempfile.TemporaryDirectory() as t:
 tmp=Path(t)
 path=tmp/'world.py'
 shutil.copy(d/'world.py',path)
 dest=d/'img-solo'
 dest.mkdir()
 (tmp/'img').symlink_to(dest,target_is_directory=True)
 p=sp.Popen(['node','one/zywe/start.mjs'],stdin=sp.PIPE,stdout=sp.PIPE,stderr=sp.STDOUT,text=True,env={**os.environ,'BM_ZYWE':str(tmp/'studio')})
 try:
  for line in p.stdout:
   print(line,end='',flush=True)
   if line.startswith('http://127.0.0.1:'):
    sp.run([sys.executable,'-u',path,line.split()[0]],check=True,timeout=1190)
    break
  else:raise RuntimeError('brak adresu')
 finally:
  p.stdin.close()
  p.wait(timeout=30)
