"""Jednorazowy dodatek do Doctor 9. Dwa czyste worktree, bez aktualizacji produktu."""
import subprocess as sp,sys,os,re,json
from pathlib import Path
if not __debug__:raise SystemExit('Włącz asercje Pythona')
D=Path(__file__).resolve().parent
prev,sha,folder=sys.argv[1:]
def git(root,*args):return sp.check_output(['git','-C',root,*args],text=True).strip()
def verify():
    if not re.fullmatch('[a-f0-9]{40}',sha):raise ValueError('SHA')
    for root,rev in [(prev,'67ac501016b0b6adc14a75a888d15707eaa6a471'),('.',sha)]:
        if git(root,'rev-parse','HEAD')!=rev or git(root,'status','--porcelain'):raise ValueError('Nieprawidłowa kopia')
verify()
out=Path(folder).resolve()
if any(out.is_relative_to(Path(git(r,'rev-parse','--show-toplevel'))) for r in [prev,'.',D]):raise ValueError('Wyniki poza repo')
out.mkdir()
report={'from':git(prev,'rev-parse','HEAD'),'product':sha,'doctor':git(D,'rev-parse','HEAD'),'status':'INCOMPLETE','steps':{}}
def save():
    (out/'results.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
save()
for name,count,args in [('goals14',5,[prev,sha]),('live14',1,[sha])]:
    verify()
    proc=sp.run(['node','--no-warnings',D/(name+'.mjs'),*args],env={**os.environ,'TZ':'Europe/Warsaw','BM_FILM':'0','PYTHONDONTWRITEBYTECODE':'1'},stdout=sp.PIPE,stderr=sp.STDOUT,text=True)
    text=proc.stdout.replace(str(D),'Doctor').replace(str(Path.cwd()),'One').replace(str(Path(prev).resolve()),'Previous')
    (out/(name+'.txt')).write_text('\n'.join(x.rstrip() for x in text.splitlines())+'\n')
    verify()
    full=all('ℹ '+k+' '+str(n)+'\n' in text for k,n in [('tests',count),('skipped',0),('cancelled',0),('todo',0)])
    if name=='live14':full=full and 'RC14-UI ' in text
    state='INCOMPLETE'
    if full and proc.returncode==0 and 'ℹ fail 0' in text:state='PASS'
    if full and proc.returncode==1 and ('AssertionError' in text or 'ERR_ASSERTION' in text):state='BLOCK'
    report['steps'][name]={'status':state,'exit':proc.returncode,'evidence':[l for l in text.splitlines() if l.startswith(('RC14-UI','restart Baza','✔','✖ ','ℹ fail'))][:10]}
    print(name,state,flush=True)
    save()
states=[s['status'] for s in report['steps'].values()]
report['status']=next((s for s in ['INCOMPLETE','BLOCK'] if s in states),'PASS')
save()
sys.exit({'INCOMPLETE':2,'BLOCK':1,'PASS':0}[report['status']])
