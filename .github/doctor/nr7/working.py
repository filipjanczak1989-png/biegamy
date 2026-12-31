"""Run VI jobs on the working build. Never register the run as AFTER."""
import sys,os,subprocess,json
from pathlib import Path
src=Path(sys.argv[1]).resolve()
sha='9ccb2a7ab692e52afa8e980d9f2ef21ce854beb3'
sys.path.insert(0,str(src))
import after6
def working(s):
    after6.clean(s)
    assert s==sha and after6.git('rev-parse','HEAD',cwd=src)=='b04d111e1b9462bb3a2dddeb4d30cb94d4ecb0ef'
    return {'scope':'WORKING ONLY','sha':sha}
assert __debug__
after6.qualify=working
sys.exit(after6.main(sha,Path(sys.argv[2]).resolve(),sys.argv[3:]))
