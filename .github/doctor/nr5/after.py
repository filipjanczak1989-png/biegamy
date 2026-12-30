"""One-off official AFTER. No changes to the product or registry."""
import sys,subprocess as sp,os,json
from pathlib import Path
A=Path(__file__).resolve().parent
sys.path.insert(0,str(A.parent/'nr4'))
import release as iv
def need(test,msg):
    if not test:raise RuntimeError(msg)
def git(*args,cwd='.'):return sp.check_output(['git',*args],cwd=cwd,text=True).strip()
def main(sha,out,versions):
    need(sys.flags.optimize==0 and not os.getenv('NR5_OVERLAY'),'Uruchom bez nakładki i -O')
    proof=iv.run.check('after',sha)
    need(len(versions)==11 and [git('rev-parse','HEAD',cwd=v) for v in versions]==iv.PREV+iv.OLD+['6dc69308bc083f9a7c6237d6fa47b196776a35fe','435b9ed0ec85294e34c8fb07e8a5224a76eb23fc','50cdf1ccb0f2f9414a4f47531252896050dcc9ca',iv.run.BASE],'Poprzednie wydania')
    tool=git('rev-parse','HEAD',cwd=A)
    need(not git('status','--porcelain',cwd=A),'Brudne narzędzia')
    need(not out.is_relative_to(Path(git('rev-parse','--show-toplevel'))) and not out.is_relative_to(Path(git('rev-parse','--show-toplevel',cwd=A))),'Zapis poza repo')
    out.mkdir()
    d=dict(sha=sha,tool=tool,proof=proof,status='INCOMPLETE',jobs={})
    def save():(out/'decision.json').write_text(json.dumps(d,indent=2,ensure_ascii=False)+'\n')
    save()
    os.environ.update(TZ='Europe/Warsaw',BM_FILM='0',NO_COLOR='1')
    def job(name,args):
        need(git('rev-parse','HEAD')==sha and not git('status','--porcelain'),'Kopia produktu')
        with (out/(name+'.log')).open('wb') as f:
            code=sp.run(args,stdout=f,stderr=sp.STDOUT).returncode
        d['jobs'][name]='INCOMPLETE' if code else 'PASS'
        save()
        return code
    python=[sys.executable,'-B']
    code=job('nr4',python+[A.parent/'nr4/release.py','after',sha,out/'iv',*versions[:7]])
    old=out/'iv/decision.json'
    if old.exists():
        status=json.loads(old.read_text())['status']
        d['jobs']['nr4']=status if {'PASS':0,'BLOCK':1,'INCOMPLETE':2}.get(status)==code else 'INCOMPLETE'
    else:d['jobs']['nr4']='INCOMPLETE'
    job('small',python+[A/'small.py',out/'rc'])
    job('refresh',python+[A/'midnight.py',sha])
    job('mail',python+[A/'mail.py',sha])
    job('typing',python+[A/'typing_probe.py',sha])
    typing=[json.loads(line) for line in (out/'typing.log').read_text().splitlines()]
    need(len(typing)==4 and {r['kind'] for r in typing}=={'run','message','pain','plan'} and all(r['sha']==sha for r in typing),'typing')
    for r in typing:d['jobs']['typing-'+r['kind']]=r['status']
    job('integrity',['node','--no-warnings',A/'integrity.mjs',sha])
    job('mutations',python+[A/'mutations.py',out/'integrity.log'])
    os.environ['NR5_DETAILS']='1'
    job('transition',['node','--no-warnings',A/'transition.mjs',sha,*versions])
    job('versions',python+[A/'versions.py',out/'allvers',*versions,Path.cwd()])
    job('inventory',python+[A/'inventory.py',sha,out])
    for path in [*versions,Path.cwd()]:
        s=git('rev-parse','HEAD',cwd=path)
        sample=json.loads((out/'allvers'/(s+'.json')).read_text())
        need(sample['sha']==s,'Wersja porównania')
        if sample.get('data')!=[[5427,2160]] or 'Wiadomość wysłana.' not in sample.get('message','') or 'Zapisano.' not in sample.get('pain',''):d['jobs']['versions']='INCOMPLETE'
    need(len(list((out/'allvers').glob('*.json')))==12,'Wersje')
    code=job('ui',python+[A/'ui.py',sha,out/'ui'])
    expected={f'{k}-{t}' for k in ('run','pain','message','plan') for t in ('revoke','expire','loss')}|{'message-tabs','run-switch','message-switch','pain-switch'}
    results=[json.loads(f.read_text()) for f in (out/'ui').glob('*.json')]
    need(not code and len(results)==len(expected) and {r['id'] for r in results}==expected and all(r['sha']==sha and not r['overlay'] for r in results),'Niepełne UI')
    del d['jobs']['ui']
    for r in results:
        need(r['status'] in ['PASS','INCOMPLETE','BLOCK'],'wynik')
        d['jobs'][r['id']]=r['status']
    for t in ['expire','revoke']:
        r=next(r for r in results if r['id']=='run-'+t)
        d['jobs']['message-run-'+t]=notice(r)
    need(proof==iv.run.check('after',sha) and tool==git('rev-parse','HEAD',cwd=A) and not git('status','--porcelain',cwd=A),'Zmiana podstawy')
    d['status']=max(d['jobs'].values(),key=['PASS','INCOMPLETE','BLOCK'].index)
    save()
    print(d)
    return {'PASS':0,'BLOCK':1,'INCOMPLETE':2}[d['status']]
def notice(r):
    if not r['tabs'] or r['status']=='INCOMPLETE':return 'INCOMPLETE'
    x=r['tabs'][0]
    if x.get('before')!=[] or ['porownaj',401] not in x['requests']:return 'INCOMPLETE'
    if 'Nie wysłano tego biegu' in x['message']:return 'PASS'
    return 'BLOCK' if 'sprawdź, czy zmiany zostały zapisane' in x['message'] else 'INCOMPLETE'
if __name__=='__main__':sys.exit(main(sys.argv[1],Path(sys.argv[2]).resolve(),sys.argv[3:]))
