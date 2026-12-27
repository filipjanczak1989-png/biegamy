"""Osobne sesje, prawdziwe zapisy do tymczasowego studia. Bez mikrofonu i TTS."""
import os
os.environ['BM_PF_DIRECTOR']='1'
from baza import *
from datetime import date,timedelta

def osoba(imie):
    p=new()
    def zapamietaj(r):
        if r.url.endswith('/v1') and r.method=='POST' and r.post_data_json.get('sesja'):
            p.dane={k:v for k,v in r.post_data_json.items() if k not in ('typ','q')}
    p.on('request',zapamietaj)
    if imie=='Filip':
        p.locator('.osoby article',has=p.get_by_role('heading',name=imie,exact=True)).get_by_role('button',name='Zawodnik',exact=True).click()
        p.wait_for_selector('header select')
        wait(p)
    else:login(p,imie)
    expect(p.locator('.pf-view')).to_be_visible()
    return p
def czytaj(p,typ,q=None):
    s,j=p.evaluate("""async body=>{const r=await fetch('/v1',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});return [r.status,await r.json()]}""",{**p.dane,'typ':typ,'q':q or {}})
    assert s==200,(typ,s)
    return j
def sprawdz(p,imie):
    stan=json.loads(next(Path(srv.katalog).rglob('stan.json')).read_text())
    d=str(date.fromisoformat(stan['ulica']['okno']['start'])+timedelta(days=19))
    wpisy=[]
    q={}
    while True:
        r=czytaj(p,'treningi',q)
        wpisy.extend(r['wpisy'])
        if not r.get('dalej'):break
        assert r['dalej']!=q.get('od')
        q={'od':r['dalej']}
    b=[w for w in wpisy if w['dzien']==d and w.get('metry')==20000]
    assert len(b)==1,(imie,d,len(wpisy),len(b))
    starty=czytaj(p,'mojeStarty')['starty']
    assert any(z['stan']=='ukończony' and z['metry']==5000 and z['wynik'] for z in starty)
    assert czytaj(p,'tydzienPlanu')['jednostki']
    historia=czytaj(p,'heritage',{'typ':'sport'})['historia']
    assert any(h['stan']=='ważna' for h in historia)
    print(imie,'historia odznak',len(historia))
    u=czytaj(p,'heritage',{'typ':'akcje'})['ulica']
    print(imie,d,len(wpisy),'wpisów, jeden wspólny 20 km, wynik 5 km, ulica',u['metry'])
    return u['metry']
def karta(p,n):
    click(p,'Społeczność')
    click(p,'Profil · '+n)
    return p.locator('.sig-osoby article').filter(has=p.get_by_role('heading',name=n,exact=True))
def przycisk(p,a,n):
    a.get_by_role('button',name=n,exact=True).click()
    wait(p)
try:
    f=osoba('Filip')
    k=osoba('Kasia')
    profile=[]
    def ja(p):
        return czytaj(p,'udzialUlica',{'op':'id-czytaj'})
    for p,n in [(f,'Filip'),(k,'Kasia')]:
        click(p,'Ja')
        expect(p.locator('.bi')).to_contain_text(n,ignore_case=True)
        a=ja(p)
        assert a['profil']['alias']==n and a['archiwum']==[] and a['para']
        profile.append(a['nr'])
        click(p,'Dzisiaj')
    assert len(set(profile))==2
    def zgoda(p,tak):
        czytaj(p,'udzialUlica',{'op':'id-razem','wersja':ja(p)['wersja'],'tak':tak})
    zgoda(f,True)
    assert ja(k)['razem'] is None
    zgoda(k,True)
    for p in (f,k):
        assert sorted((w['nazwa'],w['metry']) for w in ja(p)['razem'])==[('Filip',20000),('Kasia',20000)]
    zgoda(f,False)
    assert ja(k)['razem'] is None
    print('Identity · odrębne profile, bez archiwum, zgody, 40000 m, wycofanie')
    m=sprawdz(f,'Filip')
    assert m==sprawdz(k,'Kasia')
    k.evaluate("""window.BM_GLOS_LOKALNY={zamontuj({miejsce,pole,rozmowa,signal,ustawStan}){
        if(!miejsce.isConnected||!pole||!rozmowa)throw Error('port')
        window.port={signal,ustawStan};ustawStan('slucham')
    }}""")
    click(k,'Wiesław')
    expect(k.get_by_placeholder('Zapytaj Wiesława…')).to_be_visible()
    for stan,tekst in [('slucham','Słucham…'),('przetwarzam','Przetwarzam…'),('odpowiadam','Odpowiadam…'),('przerwano','Przerwano'),('brak-glosu','Brak dostępnego głosu'),('brak-uprawnienia','Brak uprawnienia do mikrofonu')]:
        k.evaluate('s=>window.port.ustawStan(s)',stan)
        expect(k.get_by_text(tekst,exact=True).first).to_be_visible()
    click(k,'Dzisiaj')
    assert k.evaluate('window.port.signal.aborted')
    print('Port głosu: sześć stanów i odmontowanie')
    a=karta(k,'Filip')
    przycisk(k,a,'Usuń znajomość')
    przycisk(k,a,'Zaproś')
    przycisk(f,karta(f,'Kasia'),'Przyjmij')
    print('Zaproszenie i akceptacja')
    f.context.close()
    k.context.close()
    srv.zamknij()
    srv.postaw()
    for n in ('Kasia','Filip'):
        p=osoba(n)
        assert ja(p)['nr']==profile[['Filip','Kasia'].index(n)]
        assert sprawdz(p,n)==m
        p.context.close()
    assert not errors,errors
    print('Restart bez powielenia biegu')
finally:done()
