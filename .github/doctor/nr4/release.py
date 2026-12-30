"""Single invocation, no polling. Separate product and tool worktrees."""
import sys,os,shutil
from decisions import *
import suites

def supplement(root,product,tool):
    for old in OLD:
        require(git('cat-file','-t',old)=='commit','Brak bazy')
    result=consent.conditional(Path.cwd(),product)
    write(root/'scope23.json',dict(tool=tool,**result))
    write(root/'lab23.json',consent.lab())
    write(root/'lab22.json',run.persistent.lab())

def main(mode,product,folder,versions):
    proof=run.check(mode,product)
    require(sys.flags.optimize==0,'Wymagane asercje')
    require([git('rev-parse','HEAD',root=x) for x in versions]==PREV+OLD,'Kolejność źródeł')
    require(all(shutil.which(x) for x in ['node','psql','age-keygen','age']),'Brak narzędzi')
    require(not any(folder.is_relative_to(Path(git('rev-parse','--show-toplevel',root=x))) for x in [A,'.',*versions]),'Katalog poza repo')
    tool=git('rev-parse','HEAD',root=A)
    require(not git('status','--porcelain',root=A),'Brudne narzędzia')
    folder.mkdir()
    write(folder/'decision.json',dict(product=product,status='INCOMPLETE'))
    os.environ.update(TZ='Europe/Warsaw',BM_FILM='0',NO_COLOR='1')
    with (folder/'doctor.log').open('wb') as f:
        code=sp.run([sys.executable,'-B',A.parent/'nr146/run.py',mode,product,versions[4],folder/'base'],stdout=f,stderr=sp.STDOUT).returncode
    require(code in (0,1,2) and (folder/'base/macierz.csv').exists(),'Zestaw przerwany')
    suites.main(mode,product,folder/'extra',versions[:5])
    with (folder/'older.txt').open('wb') as f:
        rc=sp.run(['node','--no-warnings',A/'upgrade.mjs',product,*versions[5:]],stdout=f,stderr=sp.STDOUT,timeout=180).returncode
    write(folder/'older.json',dict(exit=rc,tool=tool,sha256=sha(folder/'older.txt')))
    supplement(folder,product,tool)
    require(proof==run.check(mode,product) and tool==git('rev-parse','HEAD',root=A) and not git('status','--porcelain',root=A),'Zmiana podstawy')
    seal(folder)
    return panel(folder,product)
if __name__=='__main__':
    status=main(sys.argv[1],sys.argv[2],Path(sys.argv[3]).resolve(),sys.argv[4:])
    print(status)
    sys.exit({'BLOCK':1,'INCOMPLETE':2,'PASS':0}[status])
