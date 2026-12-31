"""Probe the result of clicking recovery, not just the presence of the button."""
import sys
from pathlib import Path
src=Path(__file__).resolve().parents[1]/'nr6'
sys.path.insert(0,str(src))
code=(src/'active.py').read_text()
needle="if d['other']!=dict(text='',offers=0):return 'BLOCK'"
assert __debug__ and code.count(needle)==1
code=code.replace(needle,"""if btn.count():btn.first.click()
        d['otherAfter']=field.input_value()
        d['denied']='inna osoba' in p.locator('body').inner_text()
        if d['otherAfter'] or d['other']['text']:return 'BLOCK'
        if btn.count() and not d['denied']:return 'INCOMPLETE'""")
exec(compile(code,str(src/'active.py'),'exec'))
