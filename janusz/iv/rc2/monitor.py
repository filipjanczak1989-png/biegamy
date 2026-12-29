import sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]))
from lab import *
def monitor(b,url,out,sha,seconds,mode,actions=None):
 out.mkdir()
 c=b.new_context(locale='pl-PL',timezone_id='Europe/Warsaw',viewport={'width':1366,'height':768},record_video_dir=str(out),record_video_size={'width':1024,'height':576},service_workers='allow')
 c.route('**/*',lambda r:r.continue_() if urlparse(r.request.url).hostname=='127.0.0.1' else r.abort())
 f=(out/'events.jsonl').open('x',buffering=1)
 def log(type,**data):print(json.dumps(dict(type=type,ts=round(time.time()*1000),**data),ensure_ascii=False),file=f)
 c.expose_binding('sample',lambda source,row:log(**row) if source['page']==p and source['frame']==p.main_frame else None)
 c.add_init_script(path=str(Path(__file__).with_name('observe.js')))
 log('video',sha=sha,mode=mode)
 p=c.new_page();p.set_default_timeout(20000)
 def request(r):
  op=''
  if r.method=='POST' and r.url.endswith('/v1'):
   try:op=str(r.post_data_json.get('typ',''))[:60]
   except Exception:pass
  log('req',path=urlparse(r.url).path.split('/')[-1][:48] if '/auth/' not in r.url else 'auth',op=op,method=r.method)
 p.on('request',request);p.on('requestfailed',lambda r:log('failed',reason=r.failure))
 p.on('response',lambda r:log('response',status=r.status))
 p.on('framenavigated',lambda fr:log('nav',main=fr==p.main_frame,path=urlparse(fr.url).path[:55]))
 p.on('console',lambda msg:log('console',level=msg.type,chars=len(msg.text),message=re.sub(r'[\w-]{25,}','[…]',msg.text[:150]) if msg.type in ('warning','error') else ''))
 p.on('pageerror',lambda e:log('error',message=str(e)[:120]))
 try:
  p.goto(url,wait_until='domcontentloaded')
  if mode!='control':
   if sha.startswith('50cdf1cc'):assert p.locator('meta[name=one-alpha]').get_attribute('data-sha')==sha
   p.locator('.osoby article',has=p.get_by_role('heading',name='Filip',exact=True)).get_by_role('button',name='Zawodnik',exact=True).click()
   p.locator('.pf-view').first.wait_for(timeout=35000);wait_text(p);p.wait_for_timeout(1700)
  p.screenshot(path=out/'start.png')
  log('begin');start=time.monotonic()
  if actions:actions(p,log)
  while time.monotonic()-start<seconds:p.wait_for_timeout(500)
  log('end',elapsed=time.monotonic()-start)
  p.screenshot(path=out/'end.png')
 except Exception as e:
  log('abort',reason=str(e)[:400]);raise
 finally:
  c.close();f.close()
  (out/'main.video').write_text(Path(p.video.path()).name)
if __name__=='__main__':
 tag,key,mode,seconds=sys.argv[1:5]
 with env(tag) as (b,u,sha):
  if mode=='active':from active import actions
  else:actions=None
  monitor(b,u,W/key,sha,float(seconds),mode,actions)
