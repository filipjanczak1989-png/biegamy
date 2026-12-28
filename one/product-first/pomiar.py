"""Profil Director. Jedna akcja = kliknięcie, wybór albo wypełnienie pola. Przygotowanie jest poza pomiarem."""
import os
os.environ['BM_PF_DIRECTOR']='1'
from baza import *
from datetime import date,timedelta

def wcisnij(co,cel):
    kroki.append(co)
    cel.click()
    wait(p)
def guzik(co):
    wcisnij(co,p.get_by_role('button',name=co,exact=True).filter(visible=True).first)
def pole(co,wartosc):
    kroki.append(co)
    p.get_by_label(co,exact=True).filter(visible=True).first.fill(wartosc)
def jest(co):
    assert co.casefold() in body(p).casefold(),co
def dom():
    q=new()
    login(q,'Ania Jarzębina')
    expect(q.locator('main.pf .pf-view')).to_be_visible()
    return q
def plan():
    wcisnij('Trening',p.locator('.pf-nav').get_by_role('button',name='Trening',exact=True))
def dzis():
    plan()
    expect(p.locator('[data-dzis] [data-jednostka]').first).to_be_visible()
def ostatni():
    kafel=p.locator('.pf-last button').first
    oznaczenie=kafel.locator('b').inner_text()
    wcisnij('Ostatni trening',kafel)
    wiersz=p.locator('[data-trening]').first
    expect(wiersz).to_be_visible()
    assert any(z in wiersz.inner_text() for z in oznaczenie.split(' · ') if ' km' in z),oznaczenie
def pytanie():
    wcisnij('Wiesław',p.locator('.pf-nav').get_by_role('button',name='Wiesław',exact=True))
    pole('Pytanie do Wiesława','Co mam jutro?')
    guzik('Zapytaj')
    odp=p.locator('.cz-dymek[data-kto=czeslaw]').last
    expect(odp).to_contain_text(re.compile('jutro|poniedział',re.I))
    expect(odp).not_to_contain_text('Tego nie wiem')
def rekord():
    guzik('Ja')
    guzik('Profil sportowy')
    jest('Rekordy')
    jest('10 km · brak wyniku')
    assert re.search(r'5 km · \d+:\d+ · z zawodów',body(p)),body(p).split('Rekordy')[-1][:160]
def profil():
    guzik('Społeczność')
    guzik('Profil · Hania Lis')
    expect(p.locator('.sig-osoby article:focus')).to_contain_text('Hania Lis')
    expect(p.locator('.sig-osoby article:focus')).to_contain_text('Usuń znajomość')
def brawo():
    guzik('Społeczność')
    a=p.locator('.pf-post').filter(has_text='Bartek Dąb').filter(has_text='Trening ·').first
    wcisnij('Brawo',a.get_by_role('button',name='Brawo',exact=True))
    expect(a.get_by_role('button',name='Cofnij brawo')).to_have_attribute('aria-pressed','true')
def jutro():
    wcisnij('Jutro',p.locator('.pf-next'))
    jutro=date.today()+timedelta(days=1)
    expect(p.locator(f'[data-dzien="{jutro}"]').first).to_be_visible()
def przenies():
    plan()
    guzik('Następny tydzień')
    wcisnij('Wtorek',p.locator('.sig-dni button').nth(1))
    wcisnij('Przesuń na inny dzień',p.locator('summary:visible',has_text='Przesuń na inny dzień').first)
    czwartek=date.today()+timedelta(days=10-date.today().weekday())
    pole('Nowy dzień',str(czwartek))
    jest('Zmianę potwierdzasz')
    guzik('Przesuń trening')
    jest('Przesunięto')
def dodaj():
    guzik('Dodaj')
    for et,w in [('Dystans biegu (km)','4.32'),('Czas (minuty)','23')]:pole(et,w)
    start=p.locator('dialog input[type=time]')
    expect(start).to_have_value(re.compile(r'^\d\d:\d\d$'))
    guzik('Sprawdź bieg')
    guzik('Zapisz bieg ręczny')
    jest('Bieg zapisany')
    jest('4,32 km')

bledy=[]
try:
    for f in [dzis,ostatni,pytanie,rekord,profil,brawo,jutro,przenies,dodaj]:
        p=dom()
        kroki=[]
        t=time.monotonic()
        try:
            f()
            assert not errors,errors
            print(f.__name__,len(kroki),round(time.monotonic()-t,1),kroki,flush=True)
        except Exception as e:
            print('BŁĄD',f.__name__,kroki,str(e)[:200],body(p)[:360],flush=True)
            bledy.append(f.__name__)
        finally:
            p.context.close()
            if p.video:Path(p.video.path()).rename(out/(f.__name__+'.webm'))
            errors.clear()
    p=dom()
    p.locator('summary',has_text='Konto i rola').first.click()
    guzik('Układ tygodnia')
    expect(p.locator('main.pf')).to_have_count(0)
    p.reload()
    p.wait_for_selector('header select')
    gotowe(p)
    expect(p.get_by_role('button',name='Układ dnia')).to_be_visible()
    guzik('Zmień konto')
    login(p,'Kasia')
    expect(p.locator('main.pf .pf-view')).to_be_visible()
    print('Kasia ma dzień w tej samej karcie po tygodniu Ani')
    p.context.close()
    srv.zamknij()
    srv.postaw()
    p=new()
    login(p,'Ania Jarzębina')
    expect(p.get_by_role('button',name='Układ dnia')).to_be_visible()
    guzik('Układ dnia')
    expect(p.locator('main.pf .pf-view')).to_be_visible()
    print('Po restarcie zachowano tydzień, powrót do dnia działa',flush=True)
finally:done()
assert not bledy,bledy
