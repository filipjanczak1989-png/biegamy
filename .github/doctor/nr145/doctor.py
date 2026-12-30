"""One-shot BEFORE / AFTER. Run from the prepared clean product worktree."""
from pathlib import Path
import csv,json,sys,os,re,subprocess as sp,signal,hashlib,time
from concurrent.futures import ThreadPoolExecutor

A=Path(__file__).resolve().parent
D=A.parent
BASE='e770292384c13fb8a69a72b2d4702ec649bf8480'
MASTER='refs/heads/codex/claudius-master-integration'
REG='one/koordynacja/REJESTR-WYDAN.json'
ALARM='XVII-01 XVII-02 KEEP DUAL STALE-DECISION LATE LATE-RESTART WRITE ALARM-DATA'.split()
SPORT='XV-01 XVII-03 XVII-04 XVII-05'.split()
TRUST='sport8 compare8 counters6 undo edit date remove deletion4'.split()
KEYS=ALARM+SPORT+TRUST+['order','goals14','live14']
def require(ok,why):
    if not ok:raise ValueError(why)
def git(*args,root='.'):
    return sp.check_output(['git','-C',root,*args],text=True,timeout=45).strip()
def qualify(r,sha):
    require(r['schema']==1 and r['kandydat']==sha and sha!=BASE,'Brak nominacji wskazanego SHA')
    c=[e for e in r['wydania'] if e['stan']=='kandydat']
    require(len(c)==1 and c[0]['wersja']=='1.4.5' and c[0]['sha']==sha and c[0]['integrator']=='Klaudiusz I','Nie jest to nominacja 1.4.5')
    return c[0]
def check(mode,sha):
    require(mode in ('before','after') and re.fullmatch('[a-f0-9]{40}',sha),'Tryb lub SHA')
    require(git('rev-parse','HEAD')==sha and not git('status','--porcelain'),'Kopia produktu')
    if mode=='before':
        require(sha==BASE,'BEFORE tylko 1.4.4')
        return {}
    remote=git('ls-remote','--exit-code','origin',MASTER).split()[0]
    doc=json.loads(git('show',remote+':'+REG))
    return dict(registry=remote,nomination=qualify(doc,sha))
def read(p):return json.loads(p.read_text())
def write(p,v):p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
def parse(log,names,code):
    head,_,errors=log.partition('✖ failing tests:')
    checks={}
    for name in names:
        marks=re.findall(r'^([✔✖]) '+re.escape(name)+r' \(',head,re.M)
        if marks==['✔']:checks[name]='PASS'
        elif marks==['✖']:
            part=errors.partition('✖ '+name+' (')[2].split('test at ')[0]
            checks[name]='BLOCK' if 'AssertionError' in part and 'at Object.ok' not in part else 'INCOMPLETE'
    n=len(names)
    bad=sum(v!='PASS' for v in checks.values())
    require(len(checks)==n and code==int(bool(bad)) and all(f'ℹ {k} {v}\n' in head for k,v in [('tests',n),('fail',bad),('pass',n-bad),('skipped',0),('cancelled',0),('todo',0)]),'Niepełny raport Node')
    return checks
def run(mode,sha,prev,out,profile=None):
    evidence=(profile.check if profile else check)(mode,sha)
    keys=KEYS+(profile.extra if profile else [])
    tool=git('rev-parse','HEAD',root=D)
    require(not git('status','--porcelain',root=D),'Niezatwierdzone narzędzia')
    require(git('rev-parse','HEAD',root=prev)=='67ac501016b0b6adc14a75a888d15707eaa6a471' and not git('status','--porcelain',root=prev),'Baza RC14')
    require(not any(out.is_relative_to(Path(git('rev-parse','--show-toplevel',root=p))) for p in (D,'.',prev)),'Katalog poza repo')
    out.mkdir()
    report=dict(mode=mode,product=sha,tool=tool,**evidence,status='INCOMPLETE',checks=dict.fromkeys(keys,'NOT TESTED'),jobs={})
    save=lambda:write(out/'results.json',report)
    save()
    os.environ.update(TZ='Europe/Warsaw',BM_FILM='0',DOCTOR_SHA=sha,NO_COLOR='1',PYTHONDONTWRITEBYTECODE='1')
    def job(name,args,limit):
        start=time.monotonic()
        require(git('rev-parse','HEAD')==sha and not git('status','--porcelain'),'Zmiana SHA lub kopii')
        p=sp.Popen(args,stdout=sp.PIPE,stderr=sp.STDOUT,start_new_session=True)
        try:raw=p.communicate(timeout=limit)[0]
        except sp.TimeoutExpired:
            os.killpg(p.pid,signal.SIGKILL)
            raw=p.communicate()[0]
        log=raw.decode(errors='replace').replace(str(D),'Doctor').replace(str(Path.cwd()),'One')
        log='\n'.join(l.rstrip() for l in log.splitlines())+'\n'
        (out/(name+'.txt')).write_text(log)
        report['jobs'][name]=dict(exit=p.returncode,s=round(time.monotonic()-start,3))
        return p.returncode,log
    def collect(name,args,limit=120):
        names={'rc14':['goals14','live14'],'trust':TRUST,'order':['order'],'alarm':ALARM,'sport':profile.sport if profile else SPORT}[name]
        try:
            code,log=job(name,args,limit)
            require(code in (0,1,2),'Proces przerwany')
            if name in ('sport','alarm'):
                require(log.startswith('product '+sha+' '),'Inny produkt')
                states=parse(log,names,code)
            elif name=='order':
                rows=[json.loads(l) for l in log.splitlines() if l.startswith('{')]
                rows=[r for r in rows if 'mode' in r]
                require(len(rows)==12 and len({(tuple(r['order']),r['mode']) for r in rows})==12 and code in (0,1),'Niepełne kolejności')
                states={name:'PASS' if not code and all(r['ok'] and r['sameSource'] for r in rows) else 'BLOCK'}
            else:
                tr=name=='trust'
                r=read(out/('trust/summary.json' if tr else 'rc14/results.json'))
                require(r['sha' if tr else 'product']==sha and r['tool' if tr else 'doctor']==tool and not r.get('toolDirty'),'Obce wyniki')
                states={v['name']:v['status'] for v in r['steps']} if tr else {k:v['status'] for k,v in r['steps'].items()}
                require(set(states)==set(names) and code=={'PASS':0,'BLOCK':1,'INCOMPLETE':2}[r['status']],'Brak grup')
                if tr:
                    for k in ('undo','date','edit','remove'):
                        rows=r['steps'][names.index(k)]['rows']
                        require(rows and all(v['book']=='legacy/dla-fabianka' for v in rows),'Brak historii')
            report['checks'].update(states)
        except Exception as exc:
            report['checks'].update(dict.fromkeys(names,'INCOMPLETE'))
            report['jobs'].setdefault(name,{})['error']=str(exc)
    node=['node','--no-warnings']
    with ThreadPoolExecutor(1) as pool:
        future=pool.submit(collect,'rc14',[sys.executable,D/'doctor14.py',prev,sha,out/'rc14'],240)
        collect('alarm',node+[A/'alarm.mjs',sha])
        if profile:
            collect('sport',node+['--test-name-pattern=^XVII-0[345]$',D/'xvii/gate.mjs',sha])
            profile.extras(job,sha,report)
        else:
            collect('sport',node+['--test-name-pattern=^(XVII-0[345]|XV-01)$',D/'xvii/gate.mjs',sha])
        collect('trust',node+[D/'trust8.mjs',sha,out/'trust'],360)
        collect('order',node+[D/'order4.mjs',sha],180)
        future.result()
    save()
    require(git('rev-parse','HEAD')==sha and not git('status','--porcelain') and git('rev-parse','HEAD',root=D)==tool and not git('status','--porcelain',root=D),'Zmiana kopii')
    values=set(report['checks'].values())
    if values<={'PASS','BLOCK'}:report['status']='BLOCK' if 'BLOCK' in values else 'PASS'
    (profile.matrix if profile else matrix)(out,report)
    save()
    print(report)
    return {'PASS':0,'BLOCK':1,'INCOMPLETE':2}[report['status']]
def matrix(out,report):
    with (D/'xvii/macierz.csv').open(encoding='utf-8-sig') as f:h,*rows=csv.reader(f,delimiter=';')
    require(len(rows)==len(set(r[0] for r in rows))==290 and all(r[-1]==BASE for r in rows),'Macierz BEFORE')
    mapping={k:k for k in ALARM+SPORT if k.startswith('XVII-')}
    for k,ids in {'live14':'XIV-08 XIV-09','goals14':'XIV-12 XIV-13 XIV-14 XIV-15 XIV-16 XIV-17','deletion4':'Z24','undo':'VI-01 VI-02 Z19 Z20 S23','edit':'M5 W5 Z21','date':'D5','remove':'VI-04','order':'O9','counters6':'Z22 Z23','compare8':'A13'}.items():
        mapping.update(dict.fromkeys(ids.split(),k))
    require(mapping.keys()<={r[0] for r in rows},'ID macierzy')
    after=report['mode']=='after'
    with (out/'macierz.csv').open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.writer(f,delimiter=';',lineterminator='\n')
        w.writerow(h+['Bramka','Zakres bramki BEFORE powtórzenie','AFTER SHA','AFTER wynik grupy','Log bieżącego przebiegu'])
        for r in rows:
            k=mapping.get(r[0],'')
            log=('alarm.txt' if k in ALARM else 'sport.txt' if k in SPORT else 'trust/'+k+'.log' if k in TRUST else 'order.txt' if k=='order' else 'rc14/'+k+'.txt') if k else ''
            status=report['checks'].get(k,'NOT TESTED')
            w.writerow(r+[k,(read(A/'before/results.json') if after else report)['checks'].get(k,'NOT TESTED'),report['product'] if after else '',status if after else 'NOT TESTED',log])
if __name__=='__main__':
    try:sys.exit(run(sys.argv[1],sys.argv[2],Path(sys.argv[3]).resolve(),Path(sys.argv[4]).resolve()))
    except Exception as e:sys.exit('INCOMPLETE '+str(e))
