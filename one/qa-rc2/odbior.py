"""Uruchomić spoza drzewa testów, w czystej kopii kandydata."""
from pathlib import Path
import argparse, datetime, json, os, re, subprocess, sys, time

p = argparse.ArgumentParser()
p.add_argument('sha')
p.add_argument('wyniki', type=Path)
p.add_argument('--raport', help='pełny SHA bezpośrednio następującego raportu')
mode = p.add_mutually_exclusive_group(required=True)
mode.add_argument('--kalibracja', action='store_true')
mode.add_argument('--rc2', metavar='REF')
args = p.parse_args()
here = Path(__file__).resolve().parent
out = args.wyniki.resolve()

def git(*a):
    return subprocess.check_output(['git', *a], text=True, timeout=60).strip()

def clean():
    return git('rev-parse','HEAD') == args.sha and not git('status','--porcelain','--untracked-files=all')

if not re.fullmatch('[0-9a-f]{40}',args.sha) or not clean() or out.is_relative_to(Path.cwd()):
    sys.exit('Wymagany czysty SHA i nowy katalog wyników poza kopią')
if args.raport:
    if not args.rc2 or not re.fullmatch('[a-f0-9]{40}',args.raport):
        sys.exit('Raport wymaga pełnego SHA i refu wydawcy')
    if git('show','-s','--format=%P',args.raport)!=args.sha:
        sys.exit('Raport musi mieć jednego rodzica równego SHA kodu')
    pliki=set(git('diff','--name-only',args.sha,args.raport).splitlines())
    if not pliki or not pliki <= {'one/convergence/'+n for n in ('KANDYDAT.json','ODBIOR-NEW-YEAR.md','SIEC.json')}:
        sys.exit('Raport zmienia inne pliki')
if args.rc2:
    ref = args.rc2
    if not ref.startswith(('refs/heads/','refs/tags/')):
        sys.exit('Podaj pełny ref')
    remote = dict(line.split()[::-1] for line in git('ls-remote','origin',ref,ref+'^{}').splitlines())
    if remote.get(ref+'^{}',remote.get(ref)) != (args.raport or args.sha):
        sys.exit('Ref nie potwierdza SHA RC2')
out.mkdir()
env = {k:os.environ[k] for k in ('PATH','HOME','LANG','PLAYWRIGHT_BROWSERS_PATH') if k in os.environ}
env['TZ'] = 'Europe/Warsaw'
report = dict(sha=args.sha, raport=args.raport, ref=args.rc2, start=datetime.datetime.now(datetime.timezone.utc).isoformat(),
              node=subprocess.check_output(['node','-v'],text=True).strip(), tests={})

def run(label, cmd, count=None):
    start = time.monotonic()
    with (out/(label+'.log')).open('wb') as log:
        try:
            code = subprocess.run(cmd, env=env, stdout=log, stderr=subprocess.STDOUT, timeout=300).returncode
        except (OSError,subprocess.TimeoutExpired) as e:
            log.write(str(e).encode())
            code = -1
    data = (out/(label+'.log')).read_text(errors='replace')
    ok = code == 0
    if count:
        stats = dict(re.findall(r'^# (tests|pass|fail|cancelled|skipped|todo) (\d+)$',data,re.M))
        ok = ok and stats == dict(tests=str(count), **{'pass':str(count)}, fail='0',cancelled='0',skipped='0',todo='0')
    else:
        ok = ok and len(list((out/'chromium').glob('*.png'))) == 41
    report['tests'][label] = dict(exit=code, seconds=round(time.monotonic()-start,3), ok=ok)
    print(label, report['tests'][label], flush=True)

for name,n in [('genesis',6),('tetno',1),('kontrakty',7),('migracja',1),('kopia',2),('odznaki',5),('b10',1)]:
    run(name,['node','--test','--test-reporter=tap',here/(name+'.mjs')],n)
run('widoki',[sys.executable,'-u',here/'widoki.py',out/'chromium'])
report['clean'] = clean()
ok = report['clean'] and all(x['ok'] for x in report['tests'].values())
report['status'] = ('KALIBRACJA' if args.kalibracja else 'DO OCENY' if ok else 'BLOCK')
(out/'wyniki.json').write_text(json.dumps(report,indent=2)+'\n')
sys.exit(0 if ok else 2)
