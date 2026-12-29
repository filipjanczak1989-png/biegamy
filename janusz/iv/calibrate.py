from lab import *
from rules import *
out=W/'wyniki'/sys.argv[1];out.mkdir()
good=dict(feature=True,time='01:01',feed='Trening 7,31 km',stored=7310,total=8310,close=True)
bad=dict(feature=False,time='1:01 PM',feed='',stored=None,total=831,close=False)
template="""<meta charset=utf-8><main></main><script>
async function run(){
let x=await (await fetch('/data')).json()
if(!sessionStorage.visit)localStorage.m=x.stored
sessionStorage.visit=1
let m=Number(localStorage.m)
document.querySelector('main').innerHTML=(x.feature?'<button>Skanuj trening</button>':'')+'<time>'+x.time+'</time><article>'+x.feed+'</article><p>'+m+'</p><output>'+(m+1000)+'</output>'+(x.close?'<button>Zamknij</button>':'')
}
run()</script>"""
mutation=dict(feature=('<button>Skanuj trening</button>',''),time=('x.time',"'1:01 PM'"),feed=('x.feed',"''"),stored=('if(!sessionStorage.visit)',"if(sessionStorage.visit)localStorage.clear();else "),total=('m+1000','m-1000'),close=('<button>Zamknij</button>',''))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 rows=[]
 for group in ('HTTP','Chromium'):
  for case in ['control',*good]:
   html=template;data=good.copy()
   if case!='control':
    if group=='HTTP':data[case]=bad[case]
    else:html=html.replace(*mutation[case])
   d=out/(group+'-'+case);d.mkdir();(d/'index.html').write_text(html);put(d/'input.json',data)
   c=b.new_context(viewport=dict(width=390,height=800))
   c.route('**/*',lambda r:r.fulfill(json=data) if r.request.url.endswith('/data') else r.fulfill(body=html,content_type='text/html'))
   p=c.new_page();p.goto('http://127.0.0.1:8123/');p.wait_for_selector('output');p.reload();p.wait_for_selector('output')
   p.screenshot(path=d/'ui.png')
   ui=dict(feature=p.get_by_text('Skanuj trening').is_visible(),time=p.inner_text('time'),feed=p.inner_text('article'),stored=p.evaluate('Number(document.querySelector("p").textContent)||null'),total=p.evaluate('Number(document.querySelector("output").textContent)||null'),close=p.get_by_text('Zamknij').is_visible())
   got=p.evaluate("fetch('/data').then(r=>r.json())") if group=='HTTP' else ui
   flags=defects(got,good)
   rows.append(dict(group=group,case=case,got=got,flags=flags,detected=case in flags,screen=ui));c.close()
 put(out/'scores.json',rows)
 b.close()
