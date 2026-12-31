from pathlib import Path
import sys,subprocess
sys.path.insert(0,str(Path(sys.argv[1])/'nr146'))
import rc19,persistent,json
def git(*a):return subprocess.check_output(['git',*a],text=True).strip()
out=Path(sys.argv[2])
print(rc19.execute(out,sys.argv[3],git))
print(persistent.derive(out,json.loads((out/'report.json').read_text())))
