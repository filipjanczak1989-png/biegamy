"""Porównanie wejść bez usług zewnętrznych. Start po zalogowaniu."""
from state import laboratory,ready,expect,subprocess
import os, re
assert subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip()==os.environ.get('DOCTOR_SHA','50cdf1ccb0f2f9414a4f47531252896050dcc9ca')
with laboratory() as p:
 p.set_viewport_size(dict(width=390,height=844))
 def click(label):
  p.get_by_role('button',name=label,exact=isinstance(label,str)).first.click(timeout=5500)
  ready(p)
  p.wait_for_timeout(600)
 def view():
  return p.locator('h1:visible,h2:visible,h3:visible,[aria-current=page]:visible').all_inner_texts()[:3]
 click('Układ dnia')
 print('Dzisiaj',view())
 for label in ['Otwórz trening','Forma i analiza',re.compile('^Jutro'),re.compile('^Ostatni bieg',re.I),'Miasto Dobra','Wiesław','Społeczność','Ja','Dodaj aktywność']:
  try:
   click(label)
   a=view()
   p.reload()
   p.get_by_role('button',name='Dzisiaj',exact=True).first.wait_for(timeout=10000)
   ready(p)
   p.wait_for_timeout(900)
   print(str(label),a,'F5',view(),flush=True)
   click('Dzisiaj')
  except Exception as e:
   print(str(label),'?',str(e)[:90])
   p.reload()
   click('Dzisiaj')
