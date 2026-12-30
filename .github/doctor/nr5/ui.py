from playwright.sync_api import sync_playwright
import subprocess,json,sys,os,re,contextlib
from pathlib import Path
A=Path(__file__).resolve().parent
def click(p,name):
    p.get_by_role('button',name=name,exact=True).filter(visible=True).first.click()
def info(p):
    p.wait_for_timeout(350)
    print(p.locator('body').inner_text()[:620])
    print(p.locator('button:visible,summary:visible').all_inner_texts()[:70])
@contextlib.contextmanager
def scene(browser,sha,uid='ania'):
    h=subprocess.Popen(['node','--no-warnings',A/'host.mjs',sha],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
    def ask(cmd=None,arg=None):
        if cmd:h.stdin.write(json.dumps([cmd,arg])+'\n');h.stdin.flush()
        for line in h.stdout:
            if line.startswith('JSON '):return json.loads(line[5:])
            if not line.startswith('product'):print(line.strip())
        raise RuntimeError('host')
    url=ask()
    assert url.startswith('http://127.0.0.1:')
    c=browser.new_context(service_workers='block',locale='pl-PL',timezone_id='Europe/Warsaw')
    c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort())
    if os.getenv("NR5_OVERLAY"):
        def overlay(r):
            path=Path(os.environ["NR5_OVERLAY"])/"one"/r.request.url.split("?")[0].split("/")[-1]
            if path.name in ("panel.mjs","widok.mjs","widok-bol.mjs","wpis-biegu.mjs"):
                r.fulfill(content_type="text/javascript",body=path.read_bytes())
            else:r.fallback()
        c.route(url+"/**",overlay)
    def login(user,p=None):
        if p is None:
            p=c.new_page()
            p.set_default_timeout(3200)
            p.on('dialog',lambda d:d.accept())
            p.clock.set_fixed_time('2026-12-30T12:00:00Z')
            p.goto(url+'/')
        p.evaluate("s=>sessionStorage.setItem('one-wejscie',s)",ask('login',user))
        p.reload()
        p.wait_for_timeout(400)
        return p
    try:yield login(uid),ask,login
    finally:
        c.close()
        h.stdin.write('["end"]\n');h.stdin.flush()
        output=h.communicate(timeout=10)[0]
        if h.returncode:raise RuntimeError(output[-400:])
def form(p,kind,fill):
    if kind=='run':
        click(p,'Dziennik treningów')
        p.get_by_text('Dodaj bieg ręcznie',exact=True).first.click()
        f=p.get_by_label('Dystans biegu (km)',exact=True).first
        if fill:
            p.get_by_label('Data biegu').first.fill('2026-12-29')
            p.get_by_label('Start biegu').first.fill('07:30')
            f.fill('5.427')
            p.get_by_label('Czas (minuty)',exact=True).first.fill('36')
        return f,'5.427','Sprawdź bieg','Zapisz bieg ręczny'
    if kind=='pain':
        click(p,'Ból i dyskomfort')
        p.get_by_text('Zgłoś ból lub dyskomfort',exact=True).click()
        f=p.get_by_label('Opis (opcjonalny)').first
        if fill:
            p.get_by_label('Miejsce').first.select_option('Kolano')
            p.get_by_label('Strona ciała').select_option('lewa')
            f.fill('Próba NR5 schody')
        return f,'Próba NR5 schody',None,'Zapisz zgłoszenie'
    if kind=='message':
        click(p,'Wiadomości')
        f=p.get_by_label('Własna wiadomość').first
        if fill:f.fill('Próba NR5 tempo')
        return f,'Próba NR5 tempo',None,'Wyślij tekst'
    click(p,'Konto ania');click(p,'Kalendarz treningowy');click(p,'Zaplanuj pojedynczy dzień')
    f=p.get_by_label('Opis trenera').first
    if fill:
        p.get_by_label('Rodzaj treningu').first.select_option(label='Spokojny bieg')
        p.get_by_label('Dystans w km').first.fill('8')
        f.fill('Próba NR5 plan')
    return f,'Próba NR5 plan','Sprawdź trening','Zatwierdź trening'
def enter(p,ask,user):
    p.evaluate("s=>sessionStorage.setItem('one-wejscie',s)",ask('login',user))
    click(p,'Zaloguj się')
    p.wait_for_timeout(450)

def trial(browser,sha,kind,trigger,folder,d):
    uid='piotr' if kind=='plan' else 'ania'
    with scene(browser,sha,uid) as (p,ask,login):
        tabs=[p,login(uid)] if trigger=='tabs' else [p]
        for j,t in enumerate(tabs):
            t.bring_to_front()
            f,value,preview,save=form(t,kind,True)
            if j:f.fill('Karta druga')
            assert f.input_value()==('Karta druga' if j else value)
            if preview:click(t,preview)
            t.get_by_role('button',name=save,exact=True).first.wait_for()
            t.wait_for_timeout(350)
        seen=[[] for _ in tabs]
        for j,t in enumerate(tabs):
            def note(r,z=seen[j]):
                if r.request.method=='POST':z.append([r.request.post_data_json.get('typ'),r.status])
            t.on('response',note)
        if trigger=='tabs':
            held=[]
            def hold(r):
                if r.request.method=='POST' and r.request.post_data_json.get('typ')=='wiadomosc' and len(held)<2:held.append(r)
                else:r.fallback()
            for t in tabs:
                t.route('**/*',hold)
                t.bring_to_front()
                click(t,save)
                t.wait_for_timeout(100)
            assert len(held)==2,'brak dwóch żądań'
            ask('revoke')
            for r in held:r.continue_()
        else:
            if trigger=='expire':ask('time',1800000)
            else:ask('revoke')
            click(p,save)
        for j,t in enumerate(tabs):
            t.bring_to_front()
            t.wait_for_timeout(600)
            responses=list(seen[j])
            notice=t.locator('body').inner_text()[:250]
            t.screenshot(path=folder/(kind+'-'+trigger+str(j)+'.png'))
            x=dict(requests=responses,message=notice)
            d['tabs'].append(x)
            if not any(code==401 and typ==dict(run='porownaj',pain='zapiszBol',message='wiadomosc',plan='zlecBieg')[kind] for typ,code in responses):raise ValueError('brak 401')
            if kind=='run':x['before']=ask('runs','ania')
            if kind!='run':x['preWrite']=ask('count',kind)
            enter(t,ask,'ela' if trigger=='switch' else uid)
            field=form(t,kind,False)[0]
            t.wait_for_timeout(650)
            buttons=t.get_by_role('button',name=re.compile('Przywróć ten bieg|Odzyskaj szkic'))
            x['offers']=buttons.all_inner_texts()
            if trigger!='switch' and x['offers']:
                buttons.first.click()
                t.wait_for_timeout(400)
            x['value']=field.input_value()
            x['hint']=[z for z in t.locator('body').inner_text().splitlines() if 'szkic' in z.lower()][:4]
            x['restored']=x['value']==('Karta druga' if j else value)
            if trigger!='switch' and x['restored'] and kind!='run' and len(tabs)==1:
                if preview:click(t,preview)
                click(t,save)
                t.wait_for_timeout(500)
                x['postWrite']=ask('count',kind)
                if x['preWrite'] or x['postWrite']!=[value]:return False
                x['retry']=seen[j][len(responses):]
                if [dict(pain='zapiszBol',message='wiadomosc',plan='zlecBieg')[kind],200] not in x['retry']:return False
            if trigger=='switch':
                x['safe']=not x['offers'] and not x['value'] and value not in t.locator('body').inner_text()
            if kind=='run' and trigger in ['expire','revoke']:
                if not x['restored']:
                    click(t,'Wróć do tygodnia')
                    form(t,kind,True)
                click(t,preview)
                click(t,save)
                t.wait_for_timeout(550)
                x['after']=ask('runs','ania')
        if trigger=='switch':return all(x['safe'] for x in d['tabs'])
        for x in d['tabs']:
            if not x['restored'] or 'Sesja wygasła' not in x['message']:return False
            if kind=='run' and (x['before'] or x['after']!=[[5427,2160]]):return False
            if kind!='run' and (x['preWrite'] or 'Nie zapisano' not in x['message']):return False
        return len(tabs)==len(d['tabs'])

def loss(browser,sha,d,kind):
    with scene(browser,sha,'piotr' if kind=='plan' else 'ania') as (p,ask,login):
        f,value,preview,save=form(p,kind,True)
        op=dict(run='zapiszReczny',plan='zlecBieg',pain='zapiszBol',message='wiadomosc')[kind]
        count=lambda:ask('runs','ania') if kind=='run' else ask('count',kind)
        if preview:click(p,preview)
        def lost(r):
            if r.request.method=='POST' and r.request.post_data_json.get('typ')==op and 'write' not in d:
                d['write']=r.fetch().status
                r.abort()
            else:r.fallback()
        p.route('**/*',lost)
        click(p,save)
        p.wait_for_timeout(950)
        d['before']=count()
        d['notice']=p.locator('body').inner_text()[:220]
        if p.get_by_role('button',name='Odzyskaj formularz',exact=True).is_visible():click(p,'Odzyskaj formularz')
        click(p,save)
        p.wait_for_timeout(600)
        d['after']=count()
        d['retry']=p.locator('body').inner_text()[:250]
        return d['write']==200 and d['after']==d['before']==([[5427,2160]] if kind=='run' else [value]) and any(n in d['notice'] for n in ['niepotwierdzony','nie wiem','nie wysłano','Brak potwierdzenia','Nie wiem'])

if __name__=='__main__':
    folder=Path(sys.argv[2])
    folder.mkdir()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
        for k,t in [(k,t) for t in ['revoke','expire'] for k in ['run','message','pain','plan']]+[('message','tabs'),('run','switch'),('message','switch'),('pain','switch'),('run','loss'),('message','loss'),('plan','loss'),('pain','loss')]:
            if sys.argv[3:] and k+'-'+t not in sys.argv[3:]:continue
            d=dict(overlay=bool(os.getenv('NR5_OVERLAY')),id=k+'-'+t,sha=sys.argv[1],chromium=browser.version,tabs=[],status='INCOMPLETE')
            try:
                ok=loss(browser,sys.argv[1],d,k) if t=='loss' else trial(browser,sys.argv[1],k,t,folder,d)
                d['status']='PASS' if ok else 'BLOCK'
            except Exception as e:d['error']=str(e)[:320]
            print(d['id'],d['status'],d.get('error',''),flush=True)
            (folder/(d['id']+'.json')).write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
