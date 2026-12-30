import os,json,sys,time
from playwright.sync_api import sync_playwright
url,trainer,athlete=json.load(sys.stdin)
assert url.startswith('http://127.0.0.1:')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
    p=b.new_page(service_workers='block',locale='pl-PL',timezone_id='Europe/Warsaw')
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort())
    p.set_default_timeout(7000)
    p.add_init_script('sessionStorage.setItem("one-wejscie",'+json.dumps(trainer)+')')
    p.goto(url+'/')
    def button(name):return p.get_by_role('button',name=name,exact=True).first
    def pain():return p.locator('button:visible').filter(has_text='Zgłoszenia bólu').all_inner_texts()
    def post(typ,q,sid):
        def send(body):
            r=p.request.post(url+'/v1',headers={'origin':url},data={**body,'sesja':sid})
            assert r.status==200,(typ,r.status)
            return r.json()
        return send(dict(typ=typ,q=q,rewizja=send(dict(typ='kontekst',q={}))['rewizja']))
    print(p.title(),p.locator('body').inner_text()[:70])
    button('Warsztat planów').wait_for()
    print('przed',pain())
    assert not pain()
    calls=[]
    p.on('request',lambda r:calls.append(r.post_data_json.get('typ')) if r.method=='POST' else None)
    post('zapiszBol',dict(id='1'*32,wersja=0,dzien='2026-12-21',miejsce='Kolano',strona='lewa',nasilenie='Lekki',wplyw='Trenuję mniej',opis='próba',stan='trwa',koniec=None,dlaTrenera=True),athlete)
    assert post('noweBole',{},trainer)['nowe']==1
    start=time.monotonic()
    p.wait_for_timeout(65000)
    auto=pain()
    print('po',round(time.monotonic()-start,1),'s',auto,'odczyty',calls.count('noweBole'))
    p.reload()
    p.locator('button:visible').filter(has_text='Zgłoszenia bólu').first.wait_for()
    print('po przeładowaniu',pain())
    print('konta',p.locator('button:visible').all_inner_texts()[-24:])
    button('Konto ania').click()
    button('Notatki i bloki').click()
    p.get_by_text('Zmień blok',exact=True).first.click()
    p.get_by_label('Nazwa bloku').first.fill('Baza II')
    button('Zapisz blok').click()
    p.get_by_text('Baza II · Baza',exact=True).first.wait_for()
    block=post('blokiPlanu',{},athlete)['bloki'][0]
    print('po zmianie nazwy',block['nazwa'],block['metryTygodnia'],block.get('celeTygodni'))
    b.close()
    issues=[]
    if not any('1' in x for x in auto):issues.append('RC14-B')
    if block.get('celeTygodni')!=[30001,0,41002,34997]:issues.append('RC14-G')
    print('RC14-UI',json.dumps(issues))
    assert not issues,issues
