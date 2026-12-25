import os,time,subprocess,resource,sys
from pathlib import Path
out=Path(__file__).parent.resolve()
for root,script,sizes in [('gc2','convergence/pomiar-panelu','1 10 50 100 500'),('flag','hosting/pomiar-studia','5x1000 20x1000 100x1000')]:
 for size in sizes.split():
  f=out/'logs'/f'{root}-{size}'
  t=time.monotonic()
  with f.open('w') as log:
   p=subprocess.Popen(['node',f'one/{script}.mjs',size],cwd=out.parent/root,stdout=log,stderr=subprocess.STDOUT)
   _,s,r=os.wait4(p.pid,0)
   p.returncode=os.waitstatus_to_exitcode(s)
   print(root,size,p.returncode,round(time.monotonic()-t,2),r.ru_maxrss,round(r.ru_utime+r.ru_stime,2),flush=True)
