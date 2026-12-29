from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from lab import *
from urllib.parse import urljoin
tag,key=sys.argv[1:3]
out=W/key;out.mkdir()
with env(tag) as (_,u,sha),tempfile.TemporaryDirectory() as profile:
 # Playwright z env ma już działającą pętlę
 manager=_.browser_type
 c=manager.launch_persistent_context(profile,executable_path='/usr/bin/chromium',locale='pl-PL',timezone_id='Europe/Warsaw',no_viewport=True)
 c.route('**/*',lambda r:r.continue_() if urlparse(r.request.url).hostname=='127.0.0.1' else r.abort())
 p=c.pages[0];p.goto(u);login(p,'Kasia','Wejdź')
 manifest=p.evaluate("async()=>await (await fetch(document.querySelector('link[rel=manifest]').href)).json()")
 put(out/'manifest.json',manifest)
 app=urljoin(u,manifest.get('id',manifest['start_url']))
 session=c.browser.new_browser_cdp_session() if c.browser else c.new_cdp_session(p)
 session.send('PWA.install',dict(manifestId=app,installUrlOrBundleUrl=u))
 session.send('PWA.changeAppUserSettings',dict(manifestId=app,displayMode='standalone'))
 def launch():
  with c.expect_page(timeout=14000) as ev:session.send('PWA.launch',dict(manifestId=app))
  page=ev.value;page.wait_for_load_state();page.wait_for_timeout(2500);return page
 def snap(k):
  wait_text(p);put(out/(k+'.json'),dict(sha=sha,app=p.evaluate("matchMedia('(display-mode: standalone)').matches"),text=body(p)[:1800],scroll=p.evaluate('scrollY'),filter=p.locator('input[type=search]').evaluate_all('es=>es.map(e=>e.value)'),selected=p.locator('details[data-analiza-wpisu][open]').count()))
  p.screenshot(path=out/(k+'.png'))
 def enter():
  if p.locator('.osoby article').count():login(p,'Kasia','Wejdź')
 p=launch();enter();click(p,'^Trening$');click(p,'^Historia$')
 p.get_by_text('Filtry, import i wpisy ręczne',exact=True).first.click();p.get_by_label(re.compile('Filtruj stronę')).first.fill('Tempo')
 a=p.locator('details[data-analiza-wpisu] > summary:visible').first
 a.click();a.evaluate("e=>e.scrollIntoView({block:'center'})");p.wait_for_timeout(700);snap('before')
 p.close();p=launch();snap('after');enter();snap('account');c.close()
