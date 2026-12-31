from pathlib import Path
import subprocess as sp,sys,json,os
def run(d,sha,out):
    codes={}
    for key in ['nr4/life','nr4/tabs','nr4/faults','nr6/edges','nr146/cold','nr4/scale','nr5/small.py','nr8/team.py','nr5/typing_probe.py']:
        assert __debug__ and sp.check_output(['git','rev-parse','HEAD'],text=True).strip()==sha and not sp.check_output(['git','status','--porcelain'])
        name=Path(key).stem
        args=([sys.executable,'-B',d/key]+([d,out/'team',sha] if name=='team' else [out/'small'] if name=='small' else [sha])) if key.endswith('.py') else ['node','--no-warnings',d/(key+'.mjs'),sha]+(['1','2','12','13','50','51','125','250','500','1000'] if name=='scale' else [])
        with (out/(name+'.log')).open('xb') as f:
            codes[name]=sp.run(args,stdout=f,stderr=sp.STDOUT,env=dict(os.environ,DOCTOR_SHA=sha,NO_COLOR='1',NR5_DETAILS='1')).returncode
        print(name,codes[name],flush=True)
        (out/'targeted.json').write_text(json.dumps(dict(product=sha,exit=codes),indent=2))
    return int(any(codes.values()))
if __name__=='__main__':sys.exit(run(Path(sys.argv[1]),sys.argv[2],Path(sys.argv[3])))
