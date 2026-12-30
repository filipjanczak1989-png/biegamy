"""One-shot IV suites. Each log belongs to this exact code and product."""
from pathlib import Path
import sys,os,subprocess as sp,json,time,hashlib
A=Path(__file__).resolve().parent
sys.path.insert(0,str(A.parent/'nr146'))
import run
from doctor import git,require,write
SIZES='1 2 12 13 50 125 250 500 1000'.split()
PREV=['c80e41ce24da238b5608997a4f97f1223bb71d90','d3617f9e8ec7ee3351771a27522d618a5e8830f0','0b7b19c182ebc90972280793eb5a30a73c1f9093','e2dbe4bac5204daa7b7a05bf10558a624999e177','67ac501016b0b6adc14a75a888d15707eaa6a471']
GROUPS={'restore':('hosting-kopie convergence-duchy korekta-importu',27),'more':('convergence-wejscie road-dysk genesis-usuwanie',16),'account':('genesis-integracja genesis-trwalosc jedno-konto',24),'migration':('migracja-powrot migracja-licznik migracja-one',24)}
def main(mode,sha,path,previous):
    proof=run.check(mode,sha)
    tool=git('rev-parse','HEAD',root=A)
    require(not git('status','--porcelain',root=A),'Brudne narzędzia')
    require([git('rev-parse','HEAD',root=x) for x in previous]==PREV,'Bazy')
    require(not any(path.is_relative_to(Path(git('rev-parse','--show-toplevel',root=x))) for x in [A,'.',*previous]),'Katalog poza repo')
    path.mkdir()
    report=dict(mode=mode,product=sha,tool=tool,previous=PREV,jobs={},**proof)
    os.environ.update(TZ='Europe/Warsaw',BM_FILM='0',NO_COLOR='1')
    args={'life':[],'tabs':[],'faults':[],'upgrade':previous,'scale':SIZES}
    jobs={k:[A/(k+'.mjs'),sha,*v] for k,v in args.items()}
    jobs.update({k:['--test',*['one/'+name+'.test.mjs' for name in files.split()]] for k,(files,n) in GROUPS.items()})
    for key,cmd in jobs.items():
        require(git('rev-parse','HEAD')==sha and not git('status','--porcelain'),'Produkt')
        start=time.monotonic()
        with (path/(key+'.txt')).open('wb') as f:
            try:code=sp.run(['node','--no-warnings',*cmd],stdout=f,stderr=sp.STDOUT,timeout=360).returncode
            except sp.TimeoutExpired:code=-1
        file=path/(key+'.txt')
        file.write_text('\n'.join(x.rstrip() for x in file.read_text().replace(str(A),'Doctor').replace(str(Path.cwd()),'One').splitlines())+'\n')
        report['jobs'][key]=dict(exit=code,seconds=round(time.monotonic()-start,3),sha256=hashlib.sha256(file.read_bytes()).hexdigest())
        write(path/'suites.json',report)
    require(git('rev-parse','HEAD')==sha and not git('status','--porcelain') and git('rev-parse','HEAD',root=A)==tool and not git('status','--porcelain',root=A),'Zmiana kopii')
    report['complete']=True
    write(path/'suites.json',report)
if __name__=='__main__':main(*sys.argv[1:3],Path(sys.argv[3]).resolve(),sys.argv[4:])
