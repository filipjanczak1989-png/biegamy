from pathlib import Path
import os,sys
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=sys.argv[1]))
Thread(target=srv.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(srv.server_port)+'/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['BM_CHROMIUM'],headless=True)
 for w,h in [(390,844),(1280,860)]:
  p=b.new_page(viewport=dict(width=w,height=h))
  p.route('**/*',lambda r:r.continue_() if r.request.url.startswith((base,'data:')) else r.abort())
  for view in ['dzien','bieg','index']:
   for mode in ['dark','light']:
    p.goto(base+'v2/'+view+'.html?theme='+mode)
    p.wait_for_timeout(800)
    print(view,mode,p.evaluate('[innerWidth,document.documentElement.scrollWidth,document.documentElement.dataset.mode]'),p.inner_text('body')[:72])
    p.screenshot(path=Path(__file__).parent/'img'/f'v2-{view}-{w}-{mode}.png')
 b.close()
