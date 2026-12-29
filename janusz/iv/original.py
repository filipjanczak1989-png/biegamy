from lab import *
out=W/'wyniki'/sys.argv[1];out.mkdir()
with env('A4') as (b,u,sha):
 c=b.new_context(java_script_enabled=False,viewport={'width':390,'height':800},locale='pl-PL')
 def serve(r):
  x=urlparse(r.request.url)
  f=(W/'A4'/x.path.lstrip('/')).resolve()
  if x.netloc==urlparse(u).netloc and f.is_relative_to(W/'A4') and f.is_file():return r.fulfill(path=f)
  r.abort()
 c.route('**/*',serve)
 p=c.new_page();p.goto(u)
 p.screenshot(path=out/'static.png')
 put(out/'static.json',dict(sha=sha,staticOnly=True,ocr=p.locator('#ocr-btn').all_text_contents(),files=p.locator('#ocr-file').get_attribute('accept'),types=p.locator('#modal-bg button').all_text_contents()[:25]))
 c.close()
 p=page(b,u,video=str(out));p.wait_for_timeout(4500)
 put(out/'active.json',dict(sha=sha,path=urlparse(p.url).path,text=body(p)[:750]))
 p.screenshot(path=out/'active.png')
 p.context.close()
