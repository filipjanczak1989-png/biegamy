from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json
out=Path(os.environ['RESULTS'])
data=json.loads((out/'voice.json').read_text())
module=(Path(os.environ['ONE'])/'one/convergence/widok-historii.mjs').read_text()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page()
 p.route('**/*',lambda r:r.abort())
 p.set_content('<main></main>')
 p.evaluate("""async ([src,rows])=>{
 let lib=await import(URL.createObjectURL(new Blob([src],{type:'text/javascript'})))
 function el(p,t,v){let x=document.createElement(t);if(v)x.textContent=v;p.append(x);return x}
 await lib.historia(document.querySelector('main'),{rodzaje:[{id:'wiadomosc',nazwa:'Rozmowy',ile:rows.lista.length}]},{one:async()=>rows,el,przycisk:()=>{},wybor:p=>el(p,'select'),kiedy:t=>new Date(t).toISOString()})
 }""",[module,data['rows']])
 p.screenshot(path=out/'voice.png')
 (out/'07.json').write_text(json.dumps(dict(text=p.inner_text('main'),audio=p.locator('audio').count(),buttons=p.locator('button').count()),ensure_ascii=False,indent=2))
 b.close()
