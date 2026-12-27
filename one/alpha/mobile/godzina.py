"""Rzeczywista godzina ścienna z zamrożonym rendererem Chromium, bez urządzenia."""
import os,time,json,subprocess,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
here=Path(__file__).resolve().parent
with tempfile.TemporaryDirectory() as d,sync_playwright() as pw:
 config=Path(d)/'wydanie.json'
 m=json.loads((here/'przyklad.json').read_text())
 config.write_text(json.dumps(m))
 proc=subprocess.Popen(['node','--no-warnings','one/product-first/director.mjs'],cwd=here.parents[2],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,env=dict(os.environ,BM_DIRECTOR_HOME=d,BM_ONE_ALPHA=str(config)))
 try:
  for line in proc.stdout:
   if line.startswith('http://127.0.0.1:'):break
  else:raise RuntimeError('Brak startu Director')
  b=pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
  p=b.new_page(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True)
  p.goto(line.split()[0])
  p.locator('.osoby article',has=p.get_by_role('heading',name='Filip',exact=True)).get_by_role('button',name='Zawodnik',exact=True).click()
  p.wait_for_selector('.pf-view')
  expect(p.locator('#one-mobile strong')).to_contain_text('Uruchomiono')
  c=p.context.new_cdp_session(p)
  c.send('Page.setWebLifecycleState',{'state':'frozen'})
  start=time.monotonic()
  print('Zamrożono',time.ctime(),flush=True)
  m.update(version='1.0.1',sequence=2,changes=['Laboratoryjna próba powrotu do karty.'])
  config.write_text(json.dumps(m))
  for k in range(1,13):
   time.sleep(max(0,start+300*k-time.monotonic()))
   print(round(time.monotonic()-start,1),'s',flush=True)
  c.send('Page.setWebLifecycleState',{'state':'active'})
  p.wait_for_timeout(3500)
  print('Po powrocie',p.url.split('/')[-1].split('#')[0],p.locator('#one-mobile strong').text_content(),flush=True)
  print('Wybór konta',p.locator('.osoby').count(),'pulpit',p.locator('.pf-view').count(),flush=True)
  b.close()
 finally:
  proc.stdin.close();proc.wait(30)
