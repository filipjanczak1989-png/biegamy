import sys,runpy,shutil
from playwright.sync_api import BrowserType,BrowserContext
start=BrowserType.launch
new=BrowserContext.new_page
hosts=set()
def launch(self,*a,**kw):
 kw.update(executable_path=shutil.which('chromium'),args=kw.get('args',[])+['--disable-background-networking','--disable-sync','--disable-component-update','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--proxy-server=http://127.0.0.1:1','--proxy-bypass-list=127.0.0.1','--disable-quic'])
 b=start(self,*a,**kw)
 def add(c):
  c.on('request',lambda r: hosts.add(r.url.split('/')[2]) if r.url.startswith(('http:','https:')) else None)
 b.on('context',add)
 return b
BrowserType.launch=launch
sys.argv=sys.argv[1:]
runpy.run_path(sys.argv[0],run_name='__main__')
print('Hosty',hosts)
assert all(h.startswith('127.0.0.1:') for h in hosts)
