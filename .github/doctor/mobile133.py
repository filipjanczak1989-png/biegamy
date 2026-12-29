"""Porównanie wejść bez usług zewnętrznych. Start po zalogowaniu."""
from state import laboratory,ready,expect,subprocess
import os, re
assert subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip()==os.environ.get('DOCTOR_SHA','50cdf1ccb0f2f9414a4f47531252896050dcc9ca')
with laboratory() as p:
 p.set_viewport_size(dict(width=390,height=844))
 p.set_default_timeout(3500)
 def summary():
  return p.locator('main').evaluate("m=>[...m.querySelectorAll('h1,h2,h3')].filter(e=>e.offsetWidth).map(e=>e.innerText).slice(0,4).join(' / ')")[:115]
 def home():
  p.context.set_offline(False)
  p.goto(base)
  ready(p)
  p.locator('.sig-rozwin').wait_for()
 base=p.url.split('#')[0]
 print(base.split('/')[-1],summary(),flush=True)
 for name in ['Kalendarz','Dziennik treningów','Starty','Forma i analiza','Profil sportowy','Porównywarka','Odznaki','Jedzenie','Wiadomości','Historia','Wiesław','Plan i wykonanie','Sprzęt','Dziennik żywieniowy','Cele','Wyzwania','Ból i dyskomfort','Powiadomienia','Siła','Generator planu']:
  try:
   home()
   def go():
    n=1
    target=p.locator('.sig-nawigacja,.sig-menu').get_by_role('button',name=name,exact=True)
    if not target.count() or not target.first.is_visible() or target.first.evaluate("e=>!!e.closest('.sig-menu') && getComputedStyle(e.closest('.sig-menu')).maxHeight!=='none'"):
     p.locator('.sig-rozwin').click()
     n+=1
    target.first.click()
    ready(p)
    p.wait_for_timeout(300)
    return n
   n=go()
   a=summary()
   p.reload()
   ready(p)
   p.wait_for_timeout(400)
   b=summary()
   home()
   p.context.set_offline(True)
   go()
   c=summary()
   print(name,n,a,'|',b,'|',c,flush=True)
  except Exception as e: print(name,'?',str(e)[:105],flush=True)
 p.context.set_offline(False)
