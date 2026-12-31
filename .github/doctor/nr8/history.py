"""Non-overlapping supplements to immutable run7. Launch inside the product checkout."""
from pathlib import Path
import subprocess as sp,sys,time,json,os
D=Path(sys.argv[1]).resolve()
E=Path(sys.argv[2]).resolve()
S='db5785954e252a2d7feb81374f271eba37c54613'
def git(path,*args):return sp.check_output(['git','-C',path,*args],text=True).strip()
def guard():
    for path,s in [('.',S),(D,'4ad3d4921cc293262324f85f379895648272a750')]:
        assert git(path,'rev-parse','HEAD')==s and not git(path,'status','--porcelain')
assert __debug__
guard()
sys.path.insert(0,str(D/'nr4'))
import suites
E.mkdir()
os.environ.update(TZ='Europe/Warsaw',BM_FILM='0',DOCTOR_SHA=S,NO_COLOR='1')
tasks=dict(alarm=[D/'nr145/alarm.mjs',S],sport=['--test-name-pattern=^XVII-0[345]$',D/'xvii/gate.mjs',S],privacy=[D/'nr146/privacy.mjs',S],xv=[D/'nr145/after/xv01.mjs',S],scale=[D/'nr4/scale.mjs',S,*suites.SIZES])
files={k:v[0] for k,v in suites.GROUPS.items()}
files.update(memory='czeslaw-pamiec',medals='odznaki los-medalu przerwanie-medali heritage-medale',accountPlus='convergence-usuwanie zgody-osoby',pause='wstrzymanie rc35-powrot szkic-pol',coach='rc19-przeglad',queue='kolejka-raportow',fit='rc19-fit fit-wiarygodnosc',limits='rc17-bezpieczenstwo')
tasks.update({k:['--test','--test-concurrency=1',*['one/'+x+'.test.mjs' for x in v.split()]] for k,v in files.items()})
report={'product':S,'tool':git(D,'rev-parse','HEAD'),'jobs':{}}
for k,args in tasks.items():
    guard()
    t=time.monotonic()
    with (E/(k+'.log')).open('wb') as f:
        try:rc=sp.run(['node','--no-warnings',*args],stdout=f,stderr=sp.STDOUT,timeout=360).returncode
        except sp.TimeoutExpired:rc=124
    report['jobs'][k]=dict(rc=rc,seconds=round(time.monotonic()-t,3))
    print(k,report['jobs'][k],flush=True)
    (E/'jobs.json').write_text(json.dumps(report,indent=2))
guard()
