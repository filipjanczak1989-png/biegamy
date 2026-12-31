"""Instrument the original in-memory RC probe with two new status fields."""
import sys
from pathlib import Path
src=Path(__file__).resolve().parents[1]/'nr6'
sys.path.insert(0,str(src))
code=(src/'micro.py').read_text()
old="script.write_text(setup+read(M,path+'/v/'+script.name).decode())"
assert __debug__ and code.count(old)==1
code=code.replace(old,'''payload=read(M,path+'/v/'+script.name).decode()
            if f=='outbound':
                assert payload.count('count:s.ile,')==1
                payload=payload.replace('count:s.ile,','count:s.ile,sent:s.wyslano,review:s.doSprawdzenia.map(e=>e.powod),')
            script.write_text(setup+payload)''')
exec(compile(code,str(src/'micro.py'),'exec'))
