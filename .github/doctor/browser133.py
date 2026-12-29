"""Odizolowany pomiar klienta bez logowania. Nie ocenia zainstalowanej PWA."""
from state import subprocess,os,tempfile,sync_playwright
import json,re,pathlib,sys
sha='50cdf1ccb0f2f9414a4f47531252896050dcc9ca'
if subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip()!=sha or subprocess.check_output(['git','status','--porcelain']):
 raise RuntimeError('Wymagana czysta 1.3.3')
with tempfile.TemporaryDirectory() as d:
 m=pathlib.Path(d)/'wydanie.json'
 m.write_text(json.dumps({**json.loads(pathlib.Path('one/alpha/mobile/wydanie.json').read_text()),'sha':sha}))
 proc=subprocess.Popen(['node','--no-warnings','one/zywe/start.mjs','--director'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,env={**os.environ,'BM_DIRECTOR_OPEN':'0','BM_ZYWE':d+'/klub','BM_ONE_ALPHA':str(m)})
 try:
  url=next(re.match(r'http://127\.0\.0\.1:\d+',s)[0] for s in proc.stdout if s.startswith('http://127.0.0.1:'))
  with sync_playwright() as pw:
   browser=pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM'))
   page=browser.new_page(service_workers='block',viewport={'width':390,'height':844})
   page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort())
   page.goto(url)
   result=page.evaluate("""async()=>{
    const m=document.querySelector('meta[name=one-alpha]'),x=await (await fetch('/alpha/release')).json()
    const {sha,version,sequence,api,build}=x
    return {'Serwer':{sha,version,sequence,api,build},'Przeglądarka':{version:m.content,sha:m.dataset.sha,sequence:+m.dataset.sequence,api:+m.dataset.api,build:m.dataset.build}}
   }""")
   with open(sys.argv[1],'x') as out: json.dump(result,out)
   browser.close()
 finally:
  proc.stdin.close()
  try: proc.wait(15)
  except subprocess.TimeoutExpired: proc.kill();proc.wait()
