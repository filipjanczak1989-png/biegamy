"""New form without a persisted revision. Reuse original RC35 fixture."""
import sys
from pathlib import Path
src=(Path(__file__).resolve().parents[1]/'nr7/transfer.py').read_text()
assert sys.argv[1]=='db5785954e252a2d7feb81374f271eba37c54613'
src=src.replace("    sp.run(['node','--no-warnings','konflikt.mjs'],cwd=p,check=True)",'').replace("['same','transfer','restart']","['transfer','restart']").replace("const {wersja,id}=await s.ok('zlecBieg',plan(cel),first)","const {wersja,id}=plan(cel)")
exec(compile(src,'zero.py','exec'))
