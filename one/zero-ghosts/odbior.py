"""Odbiór dokładnego SHA Convergence. Uruchamiać z osobnego drzewa Cloud Lab."""
from pathlib import Path
import argparse, hashlib, json, os, re, subprocess, sys, time

base = '49e5fcff864a40f5f4745a5d3f44ba10b9a6a832'
ref = 'refs/heads/codex/biegamy-convergence-lab'
here = Path(__file__).resolve().parent
qa, bb = [here.parent / x for x in ('qa-rc2', 'black-box')]
parser = argparse.ArgumentParser()
parser.add_argument('sha')
parser.add_argument('wyniki', type=Path)
parser.add_argument('--odniesienie', action='store_true')
args = parser.parse_args()
out = args.wyniki.resolve()
tree = out / 'kandydat'

def git(*cmd, cwd=here):
    return subprocess.check_output(['git', *cmd], cwd=cwd, text=True, timeout=180).strip()

def remote():
    rows = git('ls-remote','--exit-code','origin',ref).splitlines()
    if len(rows) != 1 or rows[0].split()[1] != ref:
        sys.exit('Niejednoznaczny ref')
    return rows[0].split()[0]

if not re.fullmatch('[a-f0-9]{40}',args.sha) or (args.sha == base) != args.odniesienie:
    sys.exit('Wymagany pełny SHA. Wyłącznie dla 49e5fcff podaj --odniesienie.')
if out.is_relative_to(Path(git('rev-parse','--show-toplevel'))):
    sys.exit('Wyniki muszą leżeć poza repozytorium')
if remote() != args.sha:
    sys.exit('Zdalny SHA nie odpowiada wskazanej wersji')
git('fetch','--no-tags','--no-write-fetch-head','origin',args.sha)
out.mkdir(parents=True)
git('worktree','add','--detach',str(tree),args.sha)
def clean():
    return git('rev-parse','HEAD',cwd=tree)==args.sha and not git('status','--porcelain','--untracked-files=all',cwd=tree)

if not clean():
    sys.exit('Brudna kopia')
env = {'PATH':os.environ['PATH'],'TZ':'Europe/Warsaw','LANG':'C.UTF-8','HOME':str(out)}
report = dict(sha=args.sha,ref=ref,odniesienie=args.odniesienie,
              node=subprocess.check_output(['node','-v'],text=True).strip(),grupy={})
# Liczniki zawierają rodziców podtestów. Nie dodawać ich do liczby nieudanych scenariuszy.
for path,count in [(here/'konto.mjs',12),(here/'granice.mjs',5),(qa/'kontrakty.mjs',7),
                   (qa/'tetno.mjs',1),(qa/'genesis.mjs',6),(qa/'b10.mjs',1),
                   (bb/'login.mjs',3),(bb/'usuwanie.mjs',4)]:
    if not clean():
        sys.exit('Zmiana drzewa przed '+path.name)
    log = out / (path.stem+'.tap')
    start = time.monotonic()
    with log.open('wb') as f:
        try:
            code = subprocess.run(['node','--test','--test-reporter=tap',str(path)],cwd=tree,
                                  env=env,stdout=f,stderr=subprocess.STDOUT,timeout=180).returncode
        except subprocess.TimeoutExpired:
            code = 124
    stats = dict((k,int(v)) for k,v in re.findall(r'^# (tests|pass|fail|cancelled|skipped|todo) (\d+)$',log.read_text(),re.M))
    ok = code == 0 and stats == dict(tests=count,**{'pass':count},fail=0,cancelled=0,skipped=0,todo=0)
    report['grupy'][path.stem] = dict(ok=ok,kod=code,sekundy=round(time.monotonic()-start,3),
        oczekiwane=count,wyniki=stats,testSHA256=hashlib.sha256(path.read_bytes()).hexdigest(),
        logSHA256=hashlib.sha256(log.read_bytes()).hexdigest())
    print(path.stem,code,stats,flush=True)
report['czysto'] = clean()
report['koniec'] = remote()
ok = report['czysto'] and report['koniec']==args.sha and all(x['ok'] for x in report['grupy'].values())
report['status'] = 'DO OCENY' if ok and not args.odniesienie else 'BLOCK'
(out/'wyniki.json').write_text(json.dumps(report,indent=2)+'\n')
sys.exit(0 if report['status']=='DO OCENY' else 2)
