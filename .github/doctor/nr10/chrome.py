"""Use original NR5, with a specific test binary in an isolated profile."""
import os,sys,subprocess
from pathlib import Path
src=Path(__file__).resolve().parents[1]
chrome,folder,sha,*ids=sys.argv[1:]
assert __debug__ and not os.getenv('NR5_OVERLAY')
assert subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip()==sha
assert not subprocess.check_output(['git','status','--porcelain'])
p=src/'nr5/ui.py'
t=p.read_text()
assert t.count("'/usr/bin/chromium'")==1
sys.argv=[str(p),sha,folder,*ids]
exec(compile(t.replace("'/usr/bin/chromium'",repr(chrome)),str(p),'exec'),{'__file__':str(p),'__name__':'__main__'})
