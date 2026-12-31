"""Only after a clean stop. New empty destinations, never overwrite."""
from vault import Vault,Path,require,tree,os
import sys,shutil,tempfile,fcntl
os.umask(0o077)
cmd=sys.argv[1]
a,b=map(lambda p:Path(p).resolve(),sys.argv[2:4])
require(not(a.is_relative_to(b) or b.is_relative_to(a)))
if cmd=='export':
 root=Path.cwd()/'one-ready-test'
 require(not root.is_symlink() and (root/'.lab').read_text()=='ONE-DISPOSABLE-8:'+str(os.getuid()))
 require(all(not p.exists() and not p.is_relative_to(root) for p in (a,b)))
 lock=open(root/'.lock','a')
 fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
 source=Vault(root/'objects',root/'control')
 h=source.head()
 require(not h['pending'],'HOLD pending')
 if a.parent.stat().st_dev==b.parent.stat().st_dev:print('LAB only / same filesystem')
 shutil.copytree(root/'objects',a)
 shutil.copytree(root/'control',b)
 with tempfile.TemporaryDirectory() as tmp:
  v=Vault(a,b)
  require(v.head()==h and source.head()==h)
  require(v.matches(v.restore(Path(tmp))))
 print('verified',h['generation'])
elif cmd=='recover':
 dest=Path(sys.argv[4]).resolve()
 dest.mkdir(mode=0o700)
 v=Vault(a,b)
 result=v.restore(dest,review=True)
 require(v.matches(result))
 print('HOLD',result.name,'release',v.head()['release'],'generation',v.head()['generation'])
else:raise ValueError('export or recover')
