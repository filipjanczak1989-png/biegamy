"""One nominated build, one new evidence folder. Both suites must report on that SHA."""
import sys,json,re,subprocess as sp,os
from pathlib import Path
A=Path(__file__).resolve().parent
sys.path.insert(0,str(A.parent/'nr9'))
from collect import proof,git
def after(sha,out):
    assert __debug__ and re.fullmatch('[a-f0-9]{40}',sha)
    out=Path(out).resolve()
    assert not out.exists() and not out.is_relative_to(Path.cwd()) and not out.is_relative_to(A.parents[2])
    def guard():
        assert git('rev-parse','HEAD')==sha and not git('status','--porcelain')
        assert sp.run(['git','symbolic-ref','-q','HEAD']).returncode==1
        pin=proof('after',sha)
        assert not git('status','--porcelain',cwd=A)
        return pin
    pin=guard()
    out.mkdir()
    d=dict(product=sha,tool=git('rev-parse','HEAD',cwd=A),nomination=pin,status='INCOMPLETE',groups={})
    def save():(out/'receipt.json').write_text(json.dumps(d,ensure_ascii=False,indent=2))
    save()
    for name,args in [('XI',[sys.executable,'-B',A/'probe.py']),('X',['bash',A.parent/'nr10/after.sh'])]:
        assert guard()==pin
        with (out/(name+'.log')).open('xb') as f:
            code=sp.run([*args,sha,out/name],stdout=f,stderr=sp.STDOUT).returncode
        file=out/name/'decision.json'
        data=json.loads(file.read_text()) if file.exists() else {}
        status=data.get('status',data.get('result'))
        ok=data.get('product')==sha and status in ['BLOCK','INCOMPLETE'] and code=={'BLOCK':1,'INCOMPLETE':2}.get(status)
        d['groups'][name]=dict(exit=code,verified=ok,result=status if ok else 'INCOMPLETE')
        save()
    if (out/'XI/decision.json').exists():
        sp.run([sys.executable,'-B',A/'build.py',out/'XI',out],check=True)
        sp.run([sys.executable,'-B',A/'verify.py',out],check=True)
    assert pin==guard() and d['tool']==git('rev-parse','HEAD',cwd=A)
    if any(v['result']=='BLOCK' for v in d['groups'].values()):d['status']='BLOCK'
    d['finished']=all(v['verified'] for v in d['groups'].values())
    save()
    print(d)
    return 1 if d['status']=='BLOCK' else 2
if __name__=='__main__':sys.exit(after(*sys.argv[1:]))
