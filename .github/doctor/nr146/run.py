"""One-shot extension. Reuse the frozen Doctor's scheduler and ledger adapters."""
from pathlib import Path
import sys,re,json,csv,os,subprocess
A=Path(__file__).resolve().parent
D=A.parent
sys.path.insert(0,str(D/'nr145'))
import doctor as core
import rc19
from doctor import git,require,read
BASE='9ed3b0cbcf952614b4c6026b0c611b89d56666ab'
sport=core.SPORT[1:]
HEALTH='^(propozycja sprzed alarmu|drugi zamek:|powrót do 1.4.4|każda sprawa zamyka)'
jobs={
 'team':(['XV-01','Integrator XV-05'],[D/'nr145/after/xv01.mjs']),
 'privacy':(['MEM-SCOPE','MEM-KEEP','MEM-DELETE'],[A/'privacy.mjs']),
 'memory':(12,['--test','one/czeslaw-pamiec.test.mjs']),
 'coach14':(10,['--test','one/rc14-trener.test.mjs']),
 'coach15':(7,['--test','one/rc15-trener.test.mjs']),
 'safety':(4,['--test','--test-name-pattern='+HEALTH,'one/rc17-bezpieczenstwo.test.mjs'])}
extra=['Integrator XV-05','MEM-SCOPE','MEM-KEEP','MEM-DELETE','memory','coach14','coach15','safety']
extra+=rc19.KEYS
def qualify(r,sha):
    require(r['schema']==1 and r['kandydat']==sha and sha!=BASE,'Brak nominacji')
    c=[e for e in r['wydania'] if e['stan']=='kandydat']
    require(len(c)==1 and c[0]['wersja']=='1.4.6' and c[0]['sha']==sha and c[0]['integrator']=='Klaudiusz I','Brak jednoznacznej nominacji 1.4.6')
    return c[0]
def check(mode,sha):
    require(mode in ('before','after') and re.fullmatch('[a-f0-9]{40}',sha),'Tryb lub SHA')
    require(git('rev-parse','HEAD')==sha and not git('status','--porcelain'),'Kopia produktu')
    if mode=='before':
        require(sha==BASE,'BEFORE tylko 1.4.5')
        return {}
    remote=git('ls-remote','--exit-code','origin',core.MASTER).split()[0]
    doc=json.loads(git('show',remote+':'+core.REG))
    return dict(registry=remote,nomination=qualify(doc,sha))
def suite(n,log,code):
    counts=dict(re.findall(r'^ℹ (tests|pass|fail|skipped|todo|cancelled) (\d+)$',log,re.M))
    require(all(counts.get(k)=='0' for k in ('skipped','todo','cancelled')) and counts.get('tests')==str(n),'Niepełny zestaw lub zmiana liczby prób')
    failures=int(counts['fail'])
    require(int(counts['pass'])+failures==n and code==int(bool(failures)),'Niespójny wynik')
    if failures:require(log.count('AssertionError')>=failures,'Sprawdź błąd wykonania')
    return 'BLOCK' if failures else 'PASS'
def extras(job,sha,report):
    for name,(expected,args) in jobs.items():
        native=isinstance(expected,int)
        try:
            code,log=job(name,['node','--no-warnings',*args]+([] if native else [sha]),120)
            if native:states={name:suite(expected,log,code)}
            else:
                require(log.startswith('product '+sha+' '),'Inny SHA')
                states=core.parse(log,expected,code)
            report['checks'].update(states)
        except Exception as exc:
            report['checks'].update(dict.fromkeys([name] if native else expected,'INCOMPLETE'))
            report['jobs'].setdefault(name,{})['error']=str(exc)
    try:
        report['checks'].update(rc19.execute(Path(sys.argv[4]).resolve()/'rc19',sha,git))
    except Exception as exc:
        report['checks'].update(dict.fromkeys(rc19.KEYS,'INCOMPLETE'))
        report['jobs']['rc19']={'error':str(exc)}
def matrix(out,report):
    require(set(report['checks'])==set(core.KEYS+extra),'Bramki')
    from matrix import build
    build(out,report)
if __name__=='__main__':
    try:sys.exit(core.run(sys.argv[1],sys.argv[2],Path(sys.argv[3]).resolve(),Path(sys.argv[4]).resolve(),sys.modules[__name__]))
    except Exception as e:
        print('INCOMPLETE',e,file=sys.stderr)
        sys.exit(2)
