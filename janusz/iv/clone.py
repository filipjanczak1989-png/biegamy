from lab import *
from rules import *
out=W/'wyniki'/sys.argv[2];out.mkdir()
with env(sys.argv[1]) as (b,u,sha):
 p=page(b,u);rows=[]
 for stage,selector in [('start','button'),('form','button'),('social','article')]:
  if stage=='form':click(p,'^Dodaj')
  if stage=='social':
   p.keyboard.press('Escape');click(p,'^Społeczność');wait_text(p,'Treningi znajomych')
  wait_text(p)
  # Kopia renderowanego drzewa, bez skryptów i bez dostępu do studia
  tree=p.evaluate("""()=>{let doc=document.documentElement.cloneNode(true);doc.querySelectorAll('script,iframe,meta,link,style').forEach(e=>e.remove());return doc.querySelector('body').innerHTML}""")
  for change in (False,True):
   c=b.new_context(viewport=dict(width=390,height=800),service_workers='block')
   c.route('**/*',lambda r:r.abort())
   q=c.new_page();q.set_content('<meta http-equiv="Content-Security-Policy" content="default-src \'none\'">'+tree)
   key={'start':'Dodaj aktywność','form':'Zamknij','social':'Trening · 2,98 km · 21:22'}[stage]
   control=q.get_by_text(key,exact=True).first
   initial=control.is_visible()
   if change and initial:control.evaluate("e=>e.remove()")
   got=q.get_by_text(key,exact=True).first.is_visible()
   rows.append(dict(sha=sha,stage=stage,key=key,mutation=change,initial=initial,flags=defects({key:got},{key:True})))
   q.screenshot(path=out/f'{stage}-{change}.png');c.close()
   put(out/'scores.json',rows)
