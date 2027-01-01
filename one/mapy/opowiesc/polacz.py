"""Kopia laboratoryjna na ff9cbce1. Bez automatycznego wypychania ani zastępowania gałęzi."""
from pathlib import Path
import sys,subprocess,shutil
here=Path(__file__).resolve().parent
dst=Path(sys.argv[1]).resolve()
def git(*a):return subprocess.check_output(['git',*a],cwd=dst,text=True).strip()
assert __debug__ and git('rev-parse','HEAD')=='ff9cbce1dd59786f9cfadcd83802fadee67cdf19'
assert (dst/'one/mapy').is_dir()
assert not subprocess.run(['git','symbolic-ref','-q','HEAD'],cwd=dst).returncode==0
assert not git('status','--porcelain')
files='os.mjs dopasuj.mjs widok.mjs widok.css most-one.mjs'.split()
out=dst/'one/mapy/opowiesc'
out.mkdir()
for name in files:shutil.copyfile(here/name,out/name)
subprocess.run(['git','apply',str(here/'most.patch')],cwd=dst,check=True)
