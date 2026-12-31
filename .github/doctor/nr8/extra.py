"""Non-overlapping Doctor 9 supplemental probes."""
from pathlib import Path
import subprocess as sp,sys,os,concurrent.futures as cf,json
T,out=map(Path,sys.argv[1:3])
sha='db5785954e252a2d7feb81374f271eba37c54613'
os.environ.update(DOCTOR_SHA=sha,BM_FILM='0',TZ='Europe/Warsaw',PYTHONDONTWRITEBYTECODE='1')
out.mkdir()
def one(key):
    for p,s in [('.',sha),(T,'4ad3d4921cc293262324f85f379895648272a750')]:
        assert __debug__ and sp.check_output(['git','-C',p,'rev-parse','HEAD'],text=True).strip()==s and not sp.check_output(['git','-C',p,'status','--porcelain'])
    cmd=([sys.executable,T/(key+'.py')]+{'calc133':['.','.'],'legacy9':[]}.get(key,[sha])) if key in ['return7','journey7','scan6','calc133','legacy9'] else ['node','--no-warnings',T/(key+'.mjs'),sha]+(['1800'] if key=='years6' else [])
    with (out/(key+'.log')).open('wb') as f:
        try:rc=sp.run(cmd,stdout=f,stderr=sp.STDOUT,timeout=210).returncode
        except sp.TimeoutExpired:rc=124
    print(key,rc,flush=True)
    return key,rc
with cf.ThreadPoolExecutor(3) as pool:
    result=dict(pool.map(one,'return7 history9 coverage6 people7 years6 race7 equipment7 journey7 scan6 calc133 legacy9'.split()))
(out/'results.json').write_text(json.dumps(dict(product=sha,exit=result),indent=2))
