"""One-shot Doctor extension. Run at clean product repository root."""
from pathlib import Path
import sys, subprocess as sp,os,re,json,hashlib
D=Path(__file__).resolve().parent
sha,out=sys.argv[1:]
out=Path(out).resolve()
def git(root,*args):
    return sp.check_output(['git','-C',root,*args],text=True).strip()
def guard():
    if not re.fullmatch('[a-f0-9]{40}',sha) or git('.','rev-parse','HEAD')!=sha or git('.','status','--porcelain'):
        raise SystemExit('INCOMPLETE: wymagane czyste wskazane SHA')
guard()
if any(out.is_relative_to(Path(git(r,'rev-parse','--show-toplevel'))) for r in ['.',D]):raise SystemExit('Wyniki poza repozytorium')
out.mkdir()
names=['XVII-0'+str(i) for i in range(1,6)]+['XV-01','ALARM-DATA','ALARM-ERASE']
res=dict(product=sha,files={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in (D/'gate.mjs',D/'run.py',D.parent/'sport8.mjs')},status='INCOMPLETE',checks=dict.fromkeys(names,'NOT TESTED'))
def save():
    (out/'results.json').write_text(json.dumps(res,indent=2)+'\n')
save()
try:
    proc=sp.run(['node','--no-warnings',D/'gate.mjs',sha],stdout=sp.PIPE,stderr=sp.STDOUT,timeout=120,env=dict(os.environ,TZ='Europe/Warsaw',BM_FILM='0',NO_COLOR='1'))
except sp.TimeoutExpired as e:
    (out/'node.txt').write_bytes(e.output or b'')
    raise SystemExit(2)
log=proc.stdout.decode().replace(str(D),'Doctor').replace(str(Path.cwd()),'One')
log='\n'.join(line.rstrip() for line in log.splitlines())+'\n'
(out/'node.txt').write_text(log)
guard()
head,_,errors=log.partition('✖ failing tests:')
for key in names:
    marks=re.findall(r'^([✔✖]) '+key+r' \(',head,re.M)
    if marks==['✔']:res['checks'][key]='PASS'
    elif marks==['✖']:
        part=errors.partition('✖ '+key+' (')[2].split('test at ')[0]
        res['checks'][key]='BLOCK' if 'AssertionError' in part and 'at Object.ok' not in part else 'INCOMPLETE'
bad=list(res['checks'].values()).count('BLOCK')
if (set(res['checks'].values())<={'PASS','BLOCK'} and proc.returncode==int(bool(bad))
    and all(f'ℹ {k} {v}\n' in head for k,v in [('tests',8),('pass',8-bad),('fail',bad),('cancelled',0),('skipped',0),('todo',0)])):
    res['status']='BLOCK' if bad else 'PASS'
save()
print(res)
sys.exit({'PASS':0,'BLOCK':1,'INCOMPLETE':2}[res['status']])
