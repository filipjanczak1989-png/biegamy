"""Niezależna bramka nominacji RC2. Pliki audytora zawsze spoza kandydata."""
from pathlib import Path
import argparse, hashlib, json, os, re, signal, subprocess, sys, time

HERE = Path(__file__).resolve().parent
ONE = HERE.parent
REF = 'refs/heads/codex/biegamy-convergence-lab'
ZG = '9404d5633fc8573fb57ed703d786f0475c85f24e'
# Liczniki TAP obejmują testy nadrzędne. Nie sumować różnych przebiegów.
GROUPS = {
 'konto':('zero-ghosts/konto.mjs',12,'B10'),
 'granice':('zero-ghosts/granice.mjs',5,'B1 B2 B5 B13'),
 'ZG7':('zero-ghosts/utrata.mjs',18,'B4 B10'),
 'Genesis':('qa-rc2/genesis.mjs',6,'B1 B3 B5'),
 'tetno':('qa-rc2/tetno.mjs',1,'B2'),
 'kontrakty':('qa-rc2/kontrakty.mjs',7,'B1 B2 B5 B6 B8 B9'),
 'b10':('qa-rc2/b10.mjs',1,'B10'),
 'login':('black-box/login.mjs',3,'B3 B13'),
 'usuwanie':('black-box/usuwanie.mjs',4,'B10'),
 'hosting':('black-box/hosting.mjs',1,'B4'),
 'moderacja':('black-box/moderacja.mjs',1,'B9'),
 'korekta':('black-box/korekta.mjs',1,'B8'),
 'odznaki':('qa-rc2/odznaki.mjs',5,'B8'),
 'kopia':('qa-rc2/kopia.mjs',2,'B4 B5'),
 'migracja':('qa-rc2/migracja.mjs',1,'B5'),
 'studio':('rc2-gate/studio.mjs',1,'B14'),
}
MANUAL = {
 'B1':'Ocenić wspólny SHA i źródła złożenia.',
 'B2':'Sprawdzić wszystkie rozbieżności scenariuszy i brak pominięć.',
 'B3':'Odbiór rzeczywistego dostawcy na zatwierdzonym środowisku testowym.',
 'B4':'Potwierdzić działanie serwera, drugiej lokalizacji i niezależnego świadka.',
 'B5':'Porównać zmiany przyjęte w One, w tym uśpione profile i powrót po usunięciu.',
 'B6':'Potwierdzić decyzję operatora przy zatwierdzeniu i powtórzeniu.',
 'B7':'Sprawdzić prywatną korektę, historię rewizji i wycofanie w UI.',
 'B8':'Potwierdzić pochodzenie typu z planu i naliczenie po korekcie.',
 'B9':'Decyzja o moderatorach, zasadach, terminach i obsadzie odwoławczej.',
 'B10':'Zatwierdzenie retencji i polityki prywatności, zakres systemu zewnętrznego.',
 'B11':'Dowody z Androida, Windows, OBS i zegarka dla właściwej wersji.',
 'B12':'Porównać zabezpieczenia PR 10 z docelowym procesem publikacji bez wdrażania.',
 'B13':'Ocenić limity organizacji i sesji oraz czasy odpowiedzi.',
 'B14':'Zmiana celu w One, historia tygodni, własne zajęcia i przydział wejść.',
 'B15':'Czy zawodnik widzi dawne jednostki bez udostępniania ich nowemu trenerowi?',
}

def git(*args,cwd=HERE):
    return subprocess.check_output(['git',*args],cwd=cwd,text=True,timeout=180).strip()

def remote(ref):
    rows=git('ls-remote','--exit-code','origin',ref,ref+'^{}').splitlines()
    refs=dict(line.split()[::-1] for line in rows)
    return refs.get(ref+'^{}',refs.get(ref))

def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

def tap(log,n):
    counts={k:int(v) for k,v in re.findall(r'^# (tests|pass|fail|cancelled|skipped|todo) (\d+)$',log,re.M)}
    return counts==dict(tests=n,**{'pass':n},fail=0,cancelled=0,skipped=0,todo=0)

def steps(log,n):
    marks=re.findall(r'^\s*(\d+)\. (zaliczony|częściowy|niezaliczony)\s',log,re.M|re.I)
    return marks==[(str(i),'zaliczony') for i in range(1,n+1)]

def load_ok(log,n):
    try:
        d=json.loads(log)
        operations=['login','wejdz','kontekst','skrzynka','importuj','rozstrzygnij','sport','powiadomienia','stan']
        return (d['N']==n and d['sesje']==n and d['jawneBlokady']==0 and
                all(d[k]['kody']=={'200':n} for k in operations) and
                (n!=100 or (d['dodatkowaSesja']==200 and d['dodatkoweLogowanie']==200 and d['numeryOdmow']==[])))
    except (ValueError,TypeError,KeyError):
        return False

def full_stats(folder):
    log=(folder/'pełna-regresja.log').read_text(errors='replace')
    counts={k:int(v) for k,v in re.findall(r'^(?:ℹ|#) (tests|pass|fail|cancelled|skipped|todo) (\d+)$',log,re.M)}
    skips=[x.strip() for x in log.splitlines() if x.strip().startswith('﹣') or '# SKIP' in x]
    return counts,skips

def regression(log,folder,sha):
    try:
        state=json.loads((folder/'stan.json').read_text())
        counts,skips=full_stats(folder)
        if (counts['tests']<5300 or counts['pass']+counts['skipped']!=counts['tests'] or
                counts['fail'] or counts['cancelled'] or counts['todo'] or len(skips)!=counts['skipped']):
            return False
        parts=state['bramki']
        names={p['nazwa'] for p in parts}
        required=['pełna regresja','20 kroków','15 kroków','C1 i C2','Heritage z wymaganym',
                  'bramka Beta','restart trzech','aktualizacja','docelowy kontrakt FIT','hosting','Chromium',
                  'mutacje Genesis','mutacje Convergence, część 1','mutacje Convergence, część 2',
                  'mutacje Heritage','mutacje One','mutacje akcji One','mutacje IX One']
        return (state['commit']==sha and state['node']=='24.12.0' and
                'KANDYDAT: komplet' in log and 'NIEZALICZONA' not in log and
                all(any(name.startswith(prefix) for name in names) for prefix in required) and
                all(p['ok'] is True for p in parts) and
                all((folder/(re.sub(r'[\W_]+','-',name)+'.log')).is_file() for name in names))
    except (OSError,ValueError,KeyError,TypeError):
        return False

def nomination(sha,ref):
    if not re.fullmatch('[a-f0-9]{40}',sha) or sha==ZG or sha=='49e5fcff864a40f5f4745a5d3f44ba10b9a6a832':
        raise ValueError('Wymagany nowy pełny SHA nominacji RC2')
    if ref!=REF and not re.fullmatch(r'refs/tags/[a-zA-Z0-9_.-]*[Rr][Cc]2[a-zA-Z0-9_.-]*',ref):
        raise ValueError('Wymagany ref Convergence lub tag RC2')

def matrix(groups):
    rows={}
    for b,note in MANUAL.items():
        names=[k for k,v in groups.items() if b in v['blokady']]
        bad=[k for k in names if not groups[k]['ok']]
        rows[b]=dict(proby=names,bledy=bad,status='BLOCK' if bad else 'DO OCENY',wymagane=note)
    return rows

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('sha')
    parser.add_argument('wyniki',type=Path)
    parser.add_argument('--ref',default=REF)
    a=parser.parse_args()
    nomination(a.sha,a.ref)
    out=a.wyniki.resolve()
    if out.is_relative_to(Path(git('rev-parse','--show-toplevel'))) or out.exists():
        sys.exit('Wymagany nowy katalog poza drzewem audytora')
    if remote(a.ref)!=a.sha or git('status','--porcelain'):
        sys.exit('Niepotwierdzony SHA lub zmienione drzewo audytora')
    if subprocess.check_output(['node','-v'],text=True).strip()!='v24.12.0':
        sys.exit('Wymagany Node 24.12.0')
    git('fetch','--no-tags','--no-write-fetch-head','origin',a.sha)
    out.mkdir(parents=True)
    tree=out/'kandydat'
    git('worktree','add','--detach',str(tree),a.sha)
    env={k:os.environ[k] for k in ['PATH','LANG','LD_LIBRARY_PATH','BM_CHROMIUM','PLAYWRIGHT_BROWSERS_PATH','DENO_DIR','DENO_NO_UPDATE_CHECK','TMPDIR'] if k in os.environ}
    env.update(TZ='Europe/Warsaw',HOME=str(out),NODE_OPTIONS='--dns-result-order=ipv4first')
    groups={}
    files=list(HERE.glob('*.py'))+[ONE/x[0] for x in GROUPS.values()]+[HERE/'historia.mjs',ONE/'black-box/obciazenie.mjs',ONE/'black-box/ekrany.py',ONE/'qa-rc2/widoki.py',ONE/'qa-rc2/serwer.mjs']
    report=dict(sha=a.sha,ref=a.ref,audytor=git('rev-parse','HEAD'),status='NIEUKOŃCZONY',grupy=groups,
                skroty={str(p.relative_to(ONE)):digest(p) for p in files})
    def save():
        report['blokady']=matrix(groups)
        tmp=out/'wyniki.tmp'
        tmp.write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
        tmp.replace(out/'wyniki.json')
    def clean():
        return git('rev-parse','HEAD',cwd=tree)==a.sha and not git('status','--porcelain','--untracked-files=all',cwd=tree)
    def run(name,cmd,ids,check,limit=300):
        if not clean():
            sys.exit('Zmiana drzewa przed '+name)
        log=out/(name+'.log')
        start=time.monotonic()
        with log.open('wb') as f:
            p=subprocess.Popen(cmd,cwd=tree,env=env,stdout=f,stderr=subprocess.STDOUT,start_new_session=True)
            try:
                code=p.wait(timeout=limit)
            except subprocess.TimeoutExpired:
                os.killpg(p.pid,signal.SIGKILL)
                p.wait()
                code=124
        ok=code==0 and check(log.read_text(errors='replace')) and clean()
        groups[name]=dict(ok=ok,kod=code,sekundy=round(time.monotonic()-start,3),blokady=ids.split(),sha256=digest(log))
        save()
        print(name,'OK' if ok else 'BLOCK',flush=True)
    save()
    for name,(file,n,ids) in GROUPS.items():
        run(name,['node','--test','--test-reporter=tap',ONE/file],ids,lambda log:tap(log,n))
    for label,n in [('B7',2),('B15',1)]:
        run(label,['node','--test','--test-reporter=tap','--test-name-pattern=^'+label+' ',HERE/'historia.mjs'],label,lambda log:tap(log,n))
    for file,n in [('odbior',20),('final',15)]:
        run('kroki'+str(n),['node','--test','--test-reporter=spec','one/convergence-'+file+'.test.mjs'],
            'B2 B5 B14'+(' B15' if n==15 else ''),lambda log:steps(log,n))
    for n in (20,50,100):
        run('obciazenie'+str(n),['node','--no-warnings',ONE/'black-box/obciazenie.mjs',str(n)],
            'B13',lambda log:load_ok(log,n))
    run('ekrany',[sys.executable,ONE/'black-box/ekrany.py',out/'png'],'B2 B9 B11',
        lambda log:len(list((out/'png').glob('*.png')))==41 and 'Błędy []' in log)
    run('Pages',['node','--test','--test-reporter=tap','tests/blizna-319-publikacja-bez-zaplecza.test.js'],'B12',
        lambda log:tap(log,5) and 'Pages • prawdziwy rsync' in log)
    run('regresja',['node','one/convergence/kandydat.mjs','--mutacje','--logi',out/'regresja'],
        'B1 B2 B4 B5 B6 B8 B10 B11 B13',lambda log:regression(log,out/'regresja',a.sha),43200)
    if (out/'regresja'/'pełna-regresja.log').is_file():
        report['regresja'],report['pominiete']=full_stats(out/'regresja')
    report['dowody']={str(p.relative_to(out)):digest(p) for d in ['regresja','png']
                      for p in (out/d).glob('*') if p.is_file()}
    report['koniec']=remote(a.ref)
    report['czysto']=clean()
    report['status']='DO OCENY' if (report['czysto'] and report['koniec']==a.sha and
        all(v['ok'] for v in groups.values()) and not git('status','--porcelain') and
        all(digest(ONE/f)==h for f,h in report['skroty'].items())) else 'BLOCK'
    save()
    return 0 if report['status']=='DO OCENY' else 2

if __name__=='__main__':
    sys.exit(main())
