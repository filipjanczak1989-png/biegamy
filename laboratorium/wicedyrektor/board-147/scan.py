"""List changed remote branches and find public evidence. Never execute files from other branches."""
import subprocess as sp, json, hashlib, re, sys, pathlib
def run(*a):return sp.check_output(['git','-C','../../..',*a],timeout=150).decode('utf8','replace')
def key(s):return hashlib.sha256(s.encode()).hexdigest()
d=json.loads(pathlib.Path('stan.json').read_text())
cache=pathlib.Path('branches.json')
old=json.loads(cache.read_text()) if cache.exists() else {}
heads={s.removeprefix('refs/heads/'):h for h,s in (l.split() for l in run('ls-remote','--heads','origin').splitlines()) if s!='refs/heads/wicedyrektor/board-of-directors'}
assert heads['wydanie/one-1.4.7']==d['one'],'Zmiana gałęzi wydania'
def fetch(h):
 assert re.fullmatch('[a-f0-9]{40}',h)
 if sp.run(['git','cat-file','-e',h+'^{commit}'],stderr=sp.DEVNULL).returncode:run('fetch','-q','--no-tags','origin',h)
for h in {d['registry'],d['native'],d['rc'],heads['codex/claudius-master-integration'],*(x[1] for x in d.get('reports',{}).values())}:fetch(h)
reg=json.loads(run('show',heads['codex/claudius-master-integration']+':one/koordynacja/REJESTR-WYDAN.json'))
if reg.get('kandydat')!=d['one']:print('UWAGA: rejestr zmienił kandydata. Nie przenoś wyników.')
current={key(b)[:24]:key(h)[:24] for b,h in heads.items()}
print('Liczba gałęzi poza panelem',len(current))
for b,h in heads.items():
 if old.get(key(b)[:24])==key(h)[:24] and not ('--team' in sys.argv and re.search(r'(astra-cloud-i/nothing|beautiful-product|never-lose-a-run|ruszamy-infrastructure|science-of-running|your-running-companion|native-run-integration|claudius-master-integration|wicedyrektor/rc40|janusz-xvii-|astra-lokalna)',b)):continue
 if not old and not re.search(r'(astra-cloud-|claude-cloud/|native-run|janusz|lokaln|claudius-|wicedyrektor/rc40|odbior.*147)',b,re.I):continue
 print('ŹRÓDŁO',b,h,flush=True)
 fetch(h)
 paths=run('ls-tree','-r','--name-only',h).splitlines()
 paths=[p for p in paths if re.search(r'\.(md|json|txt|csv|mjs|cjs|py)$',p,re.I) and not re.search(r'prywat|private|bank|secret|node_modules|vendor|\.jsonl',p,re.I) and not p.startswith('"')]
 for i in range(0,len(paths),150):
  q=sp.run(['git','-C','../../..','grep','-IilF',d['one'],h,'--',*paths[i:i+150]],capture_output=True,timeout=90)
  if q.returncode not in (0,1):raise RuntimeError(q.stderr[:200])
  for f in q.stdout.decode(errors='replace').splitlines():
   path=f.split(':',1)[-1]
   print('  KOD, bez werdyktu' if path.lower().endswith(('.mjs','.cjs','.py')) else '  SHA',path)
print('Usunięte gałęzie',len(set(old)-set(current)))
if '--record' in sys.argv: cache.write_text(json.dumps(current,sort_keys=True,indent=1)+'\n')
