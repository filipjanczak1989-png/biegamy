"""Probe the registry. Run the two-profile PWA round trip only on nomination."""
import json,re,subprocess as sp,sys
from pathlib import Path
here=Path(__file__).resolve().parent
def git(*args):
    return sp.check_output(['git',*args],cwd=here,text=True).strip()
def fetch(branch):
    git('fetch','-q','--no-tags','origin','refs/heads/'+branch)
    return git('rev-parse','FETCH_HEAD')
release='wydanie/one-1.4.6'
previous='9ed3b0cbcf952614b4c6026b0c611b89d56666ab'
candidates=set()
for branch in ['codex/native-run-integration','codex/claudius-master-integration','codex/claudius-stabilizacja-133']:
    commit=fetch(branch)
    reg=json.loads(git('show',commit+':one/koordynacja/REJESTR-WYDAN.json'))
    for row in reg['wydania']:
        if row['sha']!=reg['kandydat']:continue
        print(branch,commit,row['wersja'],row['sha'],flush=True)
        if row['wersja']=='1.4.6' and row['integrator']=='Klaudiusz I' and row['galaz']==release:
            candidates.add(row['sha'])
ref=git('ls-remote','origin','refs/heads/'+release).split()
if not ref or candidates!={ref[0]}:
    sys.exit('NOT TESTED — brak jednoznacznej nominacji 1.4.6')
sha=ref[0]
if not re.fullmatch('[a-f0-9]{40}',sha) or fetch(release)!=sha:sys.exit('SHA mismatch')
meta=json.loads(git('show',sha+':one/alpha/mobile/wydanie.json'))
if meta['version']!='1.4.6' or meta['sequence']<=22:sys.exit('Release metadata mismatch')
print('SHA',sha,flush=True)
if sys.argv[1:]==['probe']:sys.exit(0)
if sys.argv[1:]!=['after',sha]:sys.exit('Use after <confirmed SHA>')
status=sp.run([sys.executable,'sport.py',sha],cwd=here).returncode
with (here/'logs'/f'{sha[:8]}-pwa.log').open('w') as f:
    pwa=sp.run([sys.executable,'-u','pwa.py',previous,sha],cwd=here.parents[1]/'check145',stdout=f,stderr=sp.STDOUT,timeout=900)
print('Sport',status,'PWA',pwa.returncode)
sys.exit(int(bool(status or pwa.returncode)))
