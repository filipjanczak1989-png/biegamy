"""RC2-12, lokalny serwer żywego laboratorium, bez zapisu treści użytkownika."""
import os, re, sys, tempfile, subprocess
from contextlib import contextmanager
from playwright.sync_api import sync_playwright, expect

@contextmanager
def laboratory(role='Zawodnik'):
    with tempfile.TemporaryDirectory() as tmp:
        proc = subprocess.Popen(['node','--no-warnings','one/zywe/start.mjs'], stdin=subprocess.PIPE,
            stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf8',
            env={**os.environ,'BM_ZYWE':tmp})
        try:
            url = next(re.match(r'http://127\.0\.0\.1:\d+',line)[0] for line in proc.stdout
                       if re.match(r'http://127\.0\.0\.1:\d+',line))
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM') or None)
                try:
                    context = browser.new_context(locale='pl-PL',timezone_id='Europe/Warsaw',service_workers='block')
                    denied=[]
                    def restrict(route):
                        if route.request.url.startswith(('http://127.0.0.1:', 'data:', 'blob:')):
                            route.continue_()
                        else:
                            denied.append(True)
                            route.abort()
                    context.route('**/*',restrict)
                    p=context.new_page()
                    p.set_default_timeout(20000)
                    p.goto(url)
                    p.locator('.osoby article',has=p.get_by_role('heading',name='Filip',exact=True)).get_by_role('button',name=role,exact=True).click()
                    p.wait_for_selector('header select')
                    ready(p)
                    yield p
                    if denied:
                        raise RuntimeError('Ruch poza laboratorium')
                finally:
                    browser.close()
        finally:
            proc.stdin.close()
            try:
                proc.wait(20)
            except subprocess.TimeoutExpired:
                proc.kill()
                proc.wait()

def ready(p):
    expect(p.locator('[aria-busy=true], [inert]')).to_have_count(0, timeout=20000)

def journal(p):
    p.evaluate("""()=>[...document.querySelectorAll('.sig-nawigacja button,.sig-menu button')]
      .find(b=>b.textContent.trim()==='Dziennik treningów').click()""")
    ready(p)
    entry=p.locator('main [data-wpis=bieg]').first
    entry.locator(':scope > summary').click()
    entry.locator('input[type=time]').fill('08:01')
    entry.locator('[data-pole=dystans]').fill('5.123')
    entry.locator(':scope > .wiersz input[type=number]').nth(1).fill('26')
    entry.locator(':scope > .wiersz input[type=number]').nth(2).fill('17')
    entry.locator('select').select_option('Start')
    entry.get_by_text('Sprawdź bieg',exact=True).click()
    expect(entry.get_by_text('Zapisz bieg ręczny',exact=True)).to_be_visible()

SNAP="""()=>{
 const el=document.querySelector('main [data-wpis=bieg]')
 return [window.__rdDocument, location.pathname, document.querySelector('header select')?.value,
   el?.open, el?.getClientRects().length>0, ...[...el?.querySelectorAll('input,select')??[]]
   .map(e=>e.type==='checkbox'?e.checked:e.value),!!el?.querySelector('[aria-live] button')]
}"""

def check(p, fault=None):
    journal(p)
    p.evaluate('window.__rdDocument=crypto.randomUUID()')
    original=p.evaluate(SNAP)
    if not all(original[:5]) or not original[-1] or '5.123' not in original:
        raise RuntimeError('Brak stanu początkowego')
    navigations=[]
    def request(r):
        if r.is_navigation_request() and r.frame==p.main_frame:
            navigations.append(True)
    p.on('request',request)
    for step in ('focus','resize','settle'):
        if step=='focus':
            other=p.context.new_page()
            other.bring_to_front()
            p.bring_to_front()
            other.close()
        if step=='resize':
            p.set_viewport_size({'width':390,'height':844})
            if fault=='reload':
                p.reload()
            elif fault=='loss':
                p.locator('main [data-pole=dystans]').first.fill('')
        p.wait_for_timeout(3000 if step=='settle' else 350)
        if p.is_closed():
            return 'CLOSED'
        current=p.evaluate(SNAP)
        if navigations or current[0]!=original[0]:
            return 'RELOAD'
        if current!=original:
            return 'STATE_LOSS'
    return 'STABLE'

if __name__=='__main__':
    expected={'normal':'STABLE','reload':'RELOAD','loss':'STATE_LOSS'}
    mode=sys.argv[1] if len(sys.argv)>1 else 'normal'
    with laboratory() as p:
        result=check(p,mode)
    print('RC2-12',mode,result,flush=True)
    if result!=expected[mode]:
        sys.exit(1)
