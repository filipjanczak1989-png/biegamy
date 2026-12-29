"""Porównanie jednego syntetycznego biegu na tym samym serwerze i w dwóch rolach."""
from state import laboratory,ready
from datetime import date,timedelta
import subprocess,sys

def git(*args):
    return subprocess.check_output(['git',*args],text=True).strip()

if not __debug__ or git('status','--porcelain') or git('rev-parse','HEAD')!=(sys.argv[1] if len(sys.argv)>1 else '50cdf1ccb0f2f9414a4f47531252896050dcc9ca'):
    raise RuntimeError('Włącz asercje i użyj czystej kopii wskazanego SHA')
print(git('rev-parse','HEAD'))

with laboratory() as p:
    session={}
    def watch(req):
        if req.url.endswith('/v1') and req.method=='POST' and req.post_data_json.get('sesja'):
            session.update({k:v for k,v in req.post_data_json.items() if k not in ('typ','q')})
    p.on('request',watch)
    p.reload()
    p.wait_for_selector('header select')
    ready(p)
    def api(name,**q):
        res=p.evaluate("""async body=>{let r=await fetch('/v1',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)})
        return [r.status,r.ok?await r.json():null]}""",{**session,'typ':name,'q':q})
        assert res[0]==200,(name,res[0])
        return res[1]
    d=api('analiza')['dzis']
    yesterday=str(date.fromisoformat(d)-timedelta(days=1))
    utc=p.evaluate("d=>Date.parse(d+'T02:05:00Z')",yesterday)
    entry=api('zapiszReczny',utc=utc,metry=21097,czas=7199,wersja=api('porownaj')['wersja'],potwierdzam=True,rodzaj='Start')
    log=api('treningi',dostawca='reczny',id=entry['id'])['wpisy'][0]
    assert (log['metry'],log['czas'],log['rodzaj'],log['dzien'])==(21097,7199,'Start',yesterday)
    analysis=api('analiza')
    records=api('rekordyOsoby')['dystanse']
    half='półmaraton'
    ordinary=any(r['dystans']==half and any(w.get('metry')==21097 and w['czas']==7199 for w in r['wyniki']) for r in analysis['rekordy'])
    classified=any(r['nazwa']==half and any(w.get('metry')==21097 and w['setne']==719900 for w in r['klasy'].get('trening',{}).get('progresja',[])) for r in records)
    assert ordinary or classified, 'Brak rozpoznania w obu źródłach, sprawdź regułę i dane kontrolne'
    print('Dziennik 21097 m / 7199 s. Półmaraton: analiza',ordinary,'rekordy',classified)
    monday=str(date.fromisoformat(yesterday)-timedelta(days=date.fromisoformat(yesterday).weekday()))
    week=next(x for x in analysis['tygodnie'] if x['od']==monday)
    r=api('raportTreningow',od=monday,do=week['do'])
    stats=r['grupy']['bieg']
    cal=api('mojKalendarz',od=monday)
    found=[x for x in cal['wpisy'] if x.get('zrobione',{}).get('metry')==21097]
    print('Kalendarz osoby 21097 m, wykonania',len(found))
    assert len(found)==1 and found[0]['zrobione']['sekundy']==7199
    sport=api('heritage',typ='sport')
    activity=next(x for x in sport['biegi'] if x['utc']==utc)
    assert (activity['metry'],activity['sekundy'])==(21097,7199)
    social=api('heritage',typ='strona',lista='treningi')['biegi']
    assert activity in social
    town=api('heritage',typ='akcje')
    if town.get('wklad'):
        found=[x for x in town['wklad']['pozycje'] if x['id']==activity['id']]
        assert len(found)==1 and found[0]['brutto']==21097
        print('Miasto brutto/po limicie',found[0]['brutto'],found[0]['metry'])
    else:
        print('Miasto bez otwartego udziału • NOT TESTED')
    print('Profil sportowy, źródło odznak i wybór do publikacji',activity['metry'],activity['sekundy'])
    print('Tydzień, metry, sekundy, obciążenie',stats['metry'],stats['czas'],week['punkty'])
    p.reload()
    p.wait_for_selector('header select')
    ready(p)
    if d>week['do']:
        print('Dzisiaj i pytanie o ten tydzień dotyczą już kolejnego tygodnia • NOT TESTED dla wpisu')
    print('Dzisiaj',p.locator('.sig-plytki button,.sig-plytki > *').filter(has_text='Cel tygodnia').first.inner_text().splitlines()[:3])
    p.evaluate("""()=>[...document.querySelectorAll('.sig-nawigacja button,.sig-menu button')].find(b=>b.textContent.trim()==='Wiesław').click()""")
    ready(p)
    n=p.locator('[data-kto=czeslaw]').count()
    p.get_by_label('Pytanie do Wiesława').fill('Ile przebiegłem w tym tygodniu?')
    p.keyboard.press('Enter')
    from playwright.sync_api import expect
    expect(p.locator('[data-kto=czeslaw]')).to_have_count(n+1)
    print('Wiesław',p.locator('[data-kto=czeslaw]').last.inner_text()[:135])
    opt=next(s for s in p.locator('header select option').all_inner_texts() if s.endswith('/ Trener'))
    p.select_option('header select',label=opt)
    p.wait_for_timeout(500)
    ready(p)
    assert api('kontekst')['rola']=='trener'
    def coach(name,**q):
        return next(x for x in api(name,od=monday,**q)['osoby'] if x['id']=='filip')
    panel=coach('panelTrenera',strona=0,szukaj='Filip')
    team=coach('kalendarzZespolu',strona=0,dni=7)
    total=coach('zestawienieZespolu',do=week['do'])
    print('Warsztat, metry i realizacja',panel['tydzien']['grupy']['bieg']['metry'],panel['realizacja'])
    print('Plan',total['plan']['wykonane'],'z',total['plan']['jednostek'],'w tym przed nami',total['plan']['przedNami'])
    print('Kalendarz zespołu',team['dni'][yesterday])
    assert stats['metry']==week['metry']==panel['tydzien']['grupy']['bieg']['metry']==total['bieg']['metry']
    assert stats['czas']==panel['tydzien']['grupy']['bieg']['czas']
    assert total['obciazenie']['punkty']==week['punkty']
    assert any(v.get('metry')==21097 and v.get('sekundy')==7199 for v in team['dni'][yesterday])
    assert ordinary==classified,'RCII-01 • różna kwalifikacja półmaratonu'
