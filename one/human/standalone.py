"""Porównanie wyboru adaptera na serwerze Director z włączonym profilem Alpha."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import tempfile,subprocess,os,sys
baza=len(sys.argv)>1
root=Path(sys.argv[1]).resolve() if baza else Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory() as d,sync_playwright() as pw:
 proc=subprocess.Popen(['node','--no-warnings','--import=./one/product-first/para.mjs','--import=./one/product-first/obsada.mjs','one/zywe/start.mjs','--director'],cwd=root,stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,env=dict(os.environ,BM_ZYWE=d,BM_ONE_ALPHA=str(root/'one/alpha/mobile/przyklad.json')))
 try:
  url=next(s.split()[0] for s in proc.stdout if s.startswith('http://127.0.0.1'))
  b=pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM'))
  p=b.new_page()
  p.on('pageerror',lambda e:print('JS',e,flush=True))
  p.set_default_timeout(12000)
  p.add_init_script("""const media=window.matchMedia.bind(window);window.matchMedia=q=>{
  let m=media(q);if(q==='(display-mode: standalone)')Object.defineProperty(m,'matches',{value:true});return m}
  window.SpeechRecognition=class{static async available(){return 'available'}get processLocally(){return true}}
  """)
  p.goto(url)
  p.locator('.osoby article',has=p.get_by_role('heading',name='Filip',exact=True)).get_by_role('button',name='Zawodnik',exact=True).click()
  p.locator('#one-mobile').wait_for(state='attached')
  p.locator('.pf-nav').get_by_text('Wiesław',exact=True).click()
  p.wait_for_timeout(900)
  wynik=p.evaluate("""[!!window.BM_GLOS_LOKALNY,document.querySelectorAll('.wi-audio').length,document.querySelector('.cz-glos button')?.disabled,document.documentElement.hasAttribute('data-director')]""")
  print('baza' if baza else 'po',wynik,flush=True)
  assert wynik==[baza,int(not baza),baza,True]
  p.close()
 finally:
  proc.stdin.close()
  try:proc.wait(timeout=10)
  except subprocess.TimeoutExpired:proc.terminate();proc.wait(timeout=8)
