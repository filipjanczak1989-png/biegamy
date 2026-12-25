"""Osobna kontrola autorki. Lokalny serwer SQLite według próby dluga, bez zmian kodu gry, zegara i wyników."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import tempfile,subprocess,sys,os,time,json,sqlite3,statistics
root=Path(os.environ.get('GI_OUT',Path(__file__).parent)).resolve()
serve=Path('one/world/qa/dluga.py').read_text().split('SERWER = """')[1].split('"""')[0]
def sql(file,q):
 with sqlite3.connect(t+'/'+file+'.sqlite',timeout=5) as db:return db.execute(q).fetchall()
def history():return sql('serie','SELECT * FROM migawka'),sql('klub','select count(*) from aktywnosci')
def data():return json.loads(sql('heritage','select dane from u3_stan')[0][0])
with tempfile.TemporaryDirectory() as t,sync_playwright() as pw:
 s=subprocess.Popen(['node','--no-warnings','--input-type=module','-e',serve,t],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
 url='http://127.0.0.1:'+s.stdout.readline().strip()
 b=pw.chromium.launch(executable_path=os.environ['BM_CHROMIUM'],headless=True)
 try:
  p=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
  p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort())
  p.goto(url)
  p.get_by_text('Zawodnik 02',exact=True).first.tap()
  old=history()
  zero=time.monotonic()
  p.get_by_text('World',exact=True).first.tap()
  q=p.frame_locator('iframe[title=World]').locator
  expect(q('#start')).to_be_enabled(timeout=90000)
  print('start',time.monotonic()-zero)
  for pole,val in [('grafika','Potato'),('tryb','rower'),('naped','symulator'),('format','trening')]:q('#'+pole).select_option(val)
  q('#atlas summary').tap()
  q('#marszruta').fill(sys.argv[1])
  q('#dodaj').tap()
  expect(q('#trasy button').first).to_be_visible(timeout=9000)
  p.wait_for_timeout(1200)
  print('jeden dotyk',data()['ulubione'])
  assert data()['ulubione']==[[int(i)-1 for i in sys.argv[1]]]
  p.screenshot(path=root/('ulubione'+sys.argv[1]+'.png'))
  if len(sys.argv)>2:sys.exit(0)
  q('#atlas summary').tap()
  p.set_viewport_size({'width':830,'height':840})
  q('#start').click()
  q('#kadencja').evaluate("e=>{e.value=e.max;e.dispatchEvent(new Event('input'))}")
  c=q('canvas')
  print(c.evaluate("""c=>{let gl=c.getContext('webgl2'),x=gl.getExtension('WEBGL_debug_renderer_info');window.gi=[];let last;requestAnimationFrame(function tick(t){if(last)gi.push(t-last);last=t;requestAnimationFrame(tick)});return x&&gl.getParameter(x.UNMASKED_RENDERER_WEBGL)}"""))
  start=time.monotonic()
  prev=pauses=0
  while time.monotonic()-start<2100:
   p.wait_for_timeout(2800)
   z=c.evaluate("""c=>({frames:gi.splice(0).map(x=>+x.toFixed(1)),heap:performance.memory.usedJSHeapSize,id:c.dataset.trasa,pause:c.dataset.pauza,game:document.body.classList.contains('gra'),fps:document.querySelector('#fps').textContent,m:parseInt(document.querySelector('#metry').innerText),info:document.querySelector('#info').textContent})""")
   z['t']=round(time.monotonic()-start,3)
   print(json.dumps(z),flush=True)
   if not z['game']:break
   assert z['m']>=prev
   prev=z['m']
   if q('#pauza').is_visible() and q('#pauza').inner_text()=='Wznów':
    pauses+=1
    q('#pauza').click()
  p.wait_for_timeout(1500)
  print('pauses',pauses,'state',list(data()),'trophy',data().get('trofea'),'history preserved',history()==old)
  p.screenshot(path=root/('meta'+sys.argv[1]+'.png'))
  assert 'Meta %d m'%(800*len(sys.argv[1])) in z['info']
  assert history()==old and data()['trofea']==[len(sys.argv[1])] and data()['etap'] is None
 finally:
  b.close()
  s.stdin.close()
  s.wait(timeout=15)
