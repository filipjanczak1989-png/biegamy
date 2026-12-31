"""A separate diagnostic, only reader/offline and model/offline. Signal on the original ask response."""
from pathlib import Path
import os,subprocess
dest=Path('logs/strict').resolve()
dest.mkdir(exist_ok=True)
root=Path(os.environ['d'])/'strict'
root.mkdir()
subprocess.run(['git','-C','../../..','archive','9116ad77','laboratorium/mobile-reliability/check146/iv'],stdout=(root/'qa.tar').open('wb'),check=True)
subprocess.run(['tar','xf','qa.tar'],cwd=root,check=True)
q=root/'laboratorium/mobile-reliability/check146/iv'
race=q/'race.mjs'
source=race.read_text().replace("if(req.url==='/turn')res.on","""if(req.url!=='/turn')return
 let body=''
 req.on('data',data=>body+=data)
 res.on""").replace('lost&&!first&&calls.length&&!finished',"lost&&!first&&!finished&&JSON.parse(body).action==='ask'")
race.write_text(source)
ui=q/'ui.py'
s=ui.read_text().replace("            if phase=='mic' and", "            if phase not in ('reader','model') or action!='offline':continue\n            if phase=='mic' and")
s=s.replace("    assert select.select([proc.stdout],[],[],6)[0], 'barrier timeout'", """    for _ in range(120):
        if select.select([proc.stdout],[],[],0)[0]:break
        p.wait_for_timeout(50)
    else:raise AssertionError('barrier timeout')""")
ui.write_text(s)
os.environ['GIT_DIR']=subprocess.check_output(['git','rev-parse','--absolute-git-dir'],text=True).strip()
for flag in [[],['--voice']]:
 r=subprocess.run(['python3',q/'iii/check.py','3279b02d19feefb3417751a7297e0fc08b872757',*flag])
 print(flag,r.returncode)
for f in (q/'iii/logs').glob('3279*log'):(dest/f.name).write_bytes(f.read_bytes())
