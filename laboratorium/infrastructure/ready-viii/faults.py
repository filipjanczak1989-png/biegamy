from vault import *
import subprocess,sys,shutil,signal,errno
from cryptography.exceptions import InvalidTag
os.umask(0o077)
with tempfile.TemporaryDirectory() as work:
 p=Path(work);d=p/'host';(d/'live').mkdir(parents=True)
 def media(src,phase):
  r=subprocess.run([sys.argv[2],'--no-warnings','media.mjs',sys.argv[1],src/'live',phase],text=True,stdout=subprocess.PIPE)
  if r.returncode:raise ValueError(r.stdout)
  r=r.stdout
  return [l for l in r.splitlines() if l.startswith('JPEG')]
 media(d,'base')
 v=Vault(p/'remote',p/'ctrl',True)
 v.save(d,'lab')
 v.pending()
 expected=media(d,'write')
 before=v.head()
 for code in (errno.ENOSPC,errno.EIO):
  def fail(step):
   if step=='before-commit':raise OSError(code,'injected')
  try:v.save(d,'lab',fault=fail);raise AssertionError()
  except OSError as e:assert e.errno==code
  assert v.head()==before
  print('HOLD simulated',code)
 pid=os.fork()
 if pid==0:
  v.save(d,'lab',fault=lambda s:os.kill(os.getpid(),9) if s=='before-commit' else None)
  os._exit(1)
 assert os.waitpid(pid,0)[1]==signal.SIGKILL and v.head()==before
 try:v.restore(p);raise AssertionError()
 except ValueError:print('HOLD SIGKILL')
 v.save(d,'lab')
 h=v.head()
 obj=p/'remote'/h['id'];b=obj.read_bytes();put(obj,b[:-1])
 try:v.restore(p);raise AssertionError()
 except InvalidTag:print('HOLD truncated')
 put(obj,b)
 shutil.rmtree(d)
 dest=v.restore(p)
 assert expected and media(dest,'read')==expected
 print('PASS message, photo, digest, third party denied')
