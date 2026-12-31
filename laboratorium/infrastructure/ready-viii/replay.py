import os,sys,shutil,tempfile,subprocess,time
from vault import Vault,Path,tree
os.umask(0o077)
data,code=map(lambda p:Path(p).resolve(),sys.argv[1:3])
with tempfile.TemporaryDirectory() as work:
 p=Path(work)
 v=Vault(p/'remote',p/'ctrl',True)
 for name in ['snap0','snap1','snap2','live']:
  src=p/name
  shutil.copytree(data/name,src/'live')
  if name=='live':shutil.copytree(data/'swiadek-one',src/'swiadek-one')
  print(name,v.save(src,'37a8c607'),flush=True)
  hashes=tree(src)
  shutil.rmtree(src)
 t=time.monotonic()
 dest=v.restore(p)
 assert tree(dest)==hashes
 print('verified files',len(hashes),'restore_s',round(time.monotonic()-t,3),flush=True)
 subprocess.run([sys.argv[3],'--no-warnings',code/'verify.mjs',dest],check=True)
 print('including HTTP_s',round(time.monotonic()-t,3))
