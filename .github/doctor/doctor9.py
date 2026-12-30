"""Jednorazowy odbiór. Uruchom z czystego worktree One."""
import json, os, re, subprocess as sp, sys, time
from pathlib import Path
D=Path(__file__).resolve().parent
def git(*a):
    return sp.check_output(['git',*a],text=True).strip()
def run(sha,out):
    def check():
        if not re.fullmatch('[a-f0-9]{40}',sha) or git('rev-parse','HEAD')!=sha or git('status','--porcelain'):
            raise RuntimeError('Inny SHA lub zmieniona kopia produktu')
    check()
    out=Path(out).resolve()
    if out.is_relative_to(Path(git('rev-parse','--show-toplevel'))):raise ValueError('Wskaż nowy katalog poza produktem')
    out.mkdir()
    env=dict(os.environ,BM_FILM='0',TZ='Europe/Warsaw',DOCTOR_SHA=sha,PYTHONDONTWRITEBYTECODE='1')
    nominee=json.loads(Path('one/koordynacja/REJESTR-WYDAN.json').read_text())['kandydat']
    steps={}
    def save(state):
        report=dict(product=sha,registryAtProduct=nominee,tools=git('-C',str(D),'rev-parse','HEAD'),status=state,steps=steps)
        (out/'doctor.json').write_text(json.dumps(report,indent=2))
    save('INCOMPLETE')
    for name in ['history9','coverage6','people7','years6','race7','equipment7','order4','trust8','return7','journey7','scan6','calc133','legacy9']:
        check()
        if name in ['return7','journey7','scan6','calc133','legacy9']:
            cmd=[sys.executable,str(D/(name+'.py'))]+({'calc133':['.','.'],'legacy9':[]}.get(name,[sha]))
        else:
            cmd=['node','--no-warnings',str(D/(name+'.mjs')),sha]+{'trust8':[str(out/'trust')],'years6':['1800']}.get(name,[])
        start=time.monotonic()
        p=sp.run(cmd,env=env,stdout=sp.PIPE,stderr=sp.STDOUT,text=True)
        log=p.stdout
        (out/(name+'.txt')).write_text(log)
        data=[json.loads(l) for l in log.splitlines() if l.startswith('{') and l.endswith('}')]
        done={'history9':'"bad":','coverage6':'"id":"30"','people7':'"turn":2,"mutation"','years6':'"turn":2','race7':'ℹ tests 1','equipment7':'ℹ tests 2','order4':'"mode":"staged"','trust8':'deletion4 ','return7':'Forma i analiza po F5','journey7':'sprzęt zachowany','scan6':'Blokady zewnętrzne 0','calc133':'One 5 × 4:30','legacy9':'po usunięciu'}[name] in log
        if name=='order4':done=sum('mode' in x for x in data)==12
        if name=='trust8':done=done and json.loads((out/'trust/summary.json').read_text())['status']!='INCOMPLETE'
        if name=='equipment7':done=done and sum('automatic' in x for x in data)==2
        status='INCOMPLETE' if not done or p.returncode not in (0,1) else 'BLOCK' if p.returncode else 'PASS'
        if name=='coverage6':
            status='BLOCK' if len(data)==30 and all(x.get('reason') and x.get('match') for x in data) else 'INCOMPLETE'
        steps[name]=dict(status=status,exit=p.returncode,seconds=round(time.monotonic()-start,2))
        print(name,status,flush=True)
        check()
        save('INCOMPLETE')
    status='INCOMPLETE' if any(r['status']=='INCOMPLETE' for r in steps.values()) else 'BLOCK' if any(r['status']=='BLOCK' for r in steps.values()) else 'REVIEW'
    save(status)
    print(status,'— przed przejściem sprawdź saldo starej akcji, zakres archiwum, sprzęt i powrót do formularza. Zmiana mapy wymaga ponownego audytu.')
    return {'INCOMPLETE':2,'BLOCK':1,'REVIEW':0}[status]
if __name__=='__main__':sys.exit(run(*sys.argv[1:]))
