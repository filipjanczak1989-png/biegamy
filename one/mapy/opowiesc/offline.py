from pathlib import Path
from zipfile import ZipFile
from playwright.sync_api import sync_playwright,expect
import tempfile,hashlib
with tempfile.TemporaryDirectory() as d,sync_playwright() as pw:
 with ZipFile(Path(__file__).with_name('Powtorka.zip')) as f:
  for line in f.read('SHA256SUMS').decode().splitlines():
   sha,k=line.split('  ');assert hashlib.sha256(f.read(k)).hexdigest()==sha
  f.extract('Powtorka.html',d)
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page(offline=True,locale='en-US',viewport={'width':360,'height':740})
 bad=[];p.on('request',lambda r:bad.append('request') if r.url!='http://127.0.0.1:4333/' else None)
 p.on('pageerror',lambda e:bad.append(str(e)))
 p.on('console',lambda msg:print(msg.text[:110]) if msg.type=='error' else None)
 p.route('**/*',lambda r:r.fulfill(path=Path(d)/'Powtorka.html',content_type='text/html') if r.request.url=='http://127.0.0.1:4333/' else r.abort())
 p.goto('http://127.0.0.1:4333/')
 p.get_by_role('button',name='Pokaż ten fragment').click(timeout=4000)
 expect(p.locator('h2')).to_contain_text('25:00 – 29:10')
 p.get_by_role('button',name='Odtwórz fragment',exact=True).click()
 p.wait_for_function('()=>Number(document.querySelector("input[type=range]").value)>1500',timeout=4000)
 assert not bad,bad
 print('Pełna treść HTML po rozpakowaniu przez przechwycony localhost, bez sieci, wybór i ruch · OK',b.version)
