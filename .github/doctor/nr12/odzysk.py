"""NR X: powtórzenie tylko agregacji w nowym katalogu, po wykryciu kolizji S13."""
from pathlib import Path
import tempfile,shutil,sys,subprocess
doctor,wynik,cel=map(Path,sys.argv[1:])
assert __debug__ and not cel.exists()
with tempfile.TemporaryDirectory() as d:
 d=Path(d)/'doctor'
 shutil.copytree(doctor,d,ignore=shutil.ignore_patterns('nr12'))
 shutil.copytree(wynik,cel)
 path=d/'nr10/report.py'
 s=path.read_text()
 assert s.count('assert k in rows and k not in obs and s')==1
 s=s.replace('assert k in rows and k not in obs and s',"""if k=='S13' and k in obs:
            print('KOLIZJA',obs[k],(s,path,scope),flush=True)
            assert path=='node.log' and s=='FAIL' and (out/path).is_file()
            scope+=' · wcześniejszy dowód ograniczony do '+str(obs.pop(k))
        assert k in rows and k not in obs and s""")
 path.write_text(s)
 sys.exit(subprocess.call([sys.executable,'-B',path,cel]))
