"""Supply root assets and directories required by the HTTP fixture from the same commit."""
from pathlib import Path
import subprocess,sys
out=Path(sys.argv[1])
for line in subprocess.check_output(['git','ls-tree','-rz','--full-tree',sys.argv[2]]).split(b'\0'):
 if not line:continue
 meta,f=line.decode().split('\t',1)
 if '/' in f and not f.startswith(('one/world/','one/skan/','css/')):continue
 if (out/f).exists():continue
 assert meta.split()[1]=='blob' and (out/f).resolve().is_relative_to(out.resolve())
 (out/f).parent.mkdir(exist_ok=True,parents=True)
 (out/f).write_bytes(subprocess.check_output(['git','cat-file','blob',meta.split()[-1]]))
