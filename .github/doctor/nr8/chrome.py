"""Use original NR5 with only its executable path changed."""
import os,sys,subprocess
from pathlib import Path
src,chrome,folder,sha=sys.argv[1:]
assert __debug__ and sha=='db5785954e252a2d7feb81374f271eba37c54613' and not os.getenv('NR5_OVERLAY')
for path,commit in [('.',sha),(src,'4ad3d4921cc293262324f85f379895648272a750')]:
    assert subprocess.check_output(['git','-C',path,'rev-parse','HEAD'],text=True).strip()==commit
    assert not subprocess.check_output(['git','-C',path,'status','--porcelain'])
p=Path(src)/'nr5/ui.py'
t=p.read_text()
assert t.count("'/usr/bin/chromium'")==1
sys.argv=[str(p),sha,folder]
exec(compile(t.replace("'/usr/bin/chromium'",repr(chrome)),str(p),'exec'),{'__file__':str(p),'__name__':'__main__'})
