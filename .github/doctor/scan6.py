"""Uruchamia istniejącą próbę syntetyczną z siecią ograniczoną do pętli lokalnej."""
from playwright.sync_api import Browser
import runpy,subprocess,sys
from urllib.parse import urlparse
if subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip()!=sys.argv[1] or subprocess.check_output(['git','status','--porcelain']):
    raise RuntimeError('Sprawdź SHA i stan kopii')
create=Browser.new_context
blocked=[]
def isolated(self,**kwargs):
    context=create(self,**dict(kwargs,service_workers='block'))
    def check(route):
        url=urlparse(route.request.url)
        if url.scheme=='http' and url.hostname=='127.0.0.1':
            return route.continue_()
        blocked.append(url.scheme)
        route.abort()
    context.route('**/*',check)
    return context
Browser.new_context=isolated
try:
    runpy.run_path('one/skan/odbior.py',run_name='__main__')
finally:
    print('Blokady zewnętrzne',len(blocked))
