"""Jeden plan, rozmowa pod treningiem i dziennik w prawdziwym Chromium: trener na 390 px, zawodnik na 360 px, ekrany jak w Becie.
Tylko lokalny serwer z danymi prób. Każde żądanie poza jego adres i każda nieoczekiwana odmowa kończy próbę błędem."""
import os,re
from datetime import date, timedelta
from pathlib import Path
from subprocess import Popen, PIPE
from playwright.sync_api import sync_playwright, expect

bledy = []

def gotowe(p):
    expect(p.locator('[inert]')).to_have_count(0)

def klik(p, nazwa):
    p.get_by_role('button', name=nazwa, exact=True).first.click()
    gotowe(p)

def foto(p, nazwa, calosc=True):
    # Ramka pokazuje się na zrzucie tylko w oknie, a nie na całej stronie. Skala 1: przy większej Chromium bez okna dzieli jej szerokość.
    if os.getenv('BM_ZRZUTY'):
        p.screenshot(path=str(Path(os.environ['BM_ZRZUTY']) / (nazwa + '.png')), full_page=calosc)
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'przewijanie w poziomie: ' + nazwa

def konto(nazwa, szer):
    p = browser.new_context(viewport={'width': szer, 'height': 920}).new_page()
    p.on('pageerror', lambda e: bledy.append(str(e)))
    p.on('response', lambda r: bledy.append(str(r.status) + ' ' + r.url + ' ' + str(r.request.post_data)[:200]) if r.status >= 400 else None)
    def trasa(r):
        if r.request.url.startswith(url + '/'):
            return r.continue_()
        bledy.append(r.request.url)
        r.abort()
    p.route(re.compile('^(?!' + re.escape(url + '/') + ')'), trasa)
    p.set_default_timeout(9000)
    p.goto(url)
    p.locator('.konta button').filter(has_text=nazwa).click()
    gotowe(p)
    return p

def jeden_plan(tr, a):
    klik(tr, 'Zawodnik 02')
    expect(tr.locator('main')).to_contain_text('Ten tydzień jest pusty')
    # Stara siatka ze szkicem zniknęła. Plan zmienia się wyłącznie w kalendarzu.
    for nazwa in ('Przygotuj szkic', 'Zamień dni', 'Zatwierdź zmianę'):
        expect(tr.get_by_role('button', name=nazwa)).to_have_count(0)
    klik(tr, 'Kalendarz treningowy')
    klik(tr, 'Zaplanuj cały tydzień')
    tr.get_by_label('Poniedziałek tygodnia').fill(start.isoformat())
    pola = tr.locator('fieldset.dzien-planu')
    typy = ['Spokojny bieg', 'Rower', 'Regeneracja', 'Trening siłowy', 'Dzień wolny', 'Długi bieg', 'Bieg ciągły']
    typy[dzis.weekday()] = 'Mobilność'
    for i, typ in enumerate(typy):
        d = pola.nth(i)
        d.get_by_label('Rodzaj treningu').select_option(typ)
        if typ != 'Dzień wolny':
            d.locator('input').fill('6' if 'ieg' in typ else '20')
        d.get_by_label('Opis trenera').fill('Wskazówka ' + str(i))
    klik(tr, 'Sprawdź tydzień')
    klik(tr, 'Zatwierdź tydzień')
    klik(tr, 'Wróć do planowania')
    for i in range(7):
        expect(tr.locator('.tydzien')).to_contain_text('Wskazówka ' + str(i))
    foto(tr, 'plan-trener')
    a.reload()
    a.locator('.konta button').filter(has_text='Zawodnik 02').click()
    gotowe(a)
    assert a.locator('.tydzien').inner_text() == tr.locator('.tydzien').inner_text(), 'trener i zawodnik widzą ten sam tydzień'
    foto(a, 'plan-zawodnik')
    klik(a, 'Kalendarz')
    # Wspólny kalendarz: cały tydzień od trenera, z opisem i odcinkami, bez osadzonego okna z dawnej aplikacji.
    siatka = a.locator('.sig-kalendarz')
    expect(siatka.locator('section')).to_have_count(7)
    expect(siatka.locator('section[data-dzis]')).to_contain_text('Wskazówka ' + str(dzis.weekday()))
    assert siatka.inner_text().upper().count('MOBILNOŚĆ') == 1, 'mobilność z kalendarza stoi raz'
    expect(a.locator('main iframe')).to_have_count(0)
    assert siatka.bounding_box()['width'] > 300, 'kalendarz ma całą szerokość telefonu'
    foto(a, 'plan-kalendarz', False)
    klik(a, 'Wróć do tygodnia')
    klik(a, 'Mój dzień')
    expect(a.locator('main')).to_contain_text('Dziś w kalendarzu trenera')
    expect(a.locator('main')).not_to_contain_text('Dodatkowo · Mobilność')
    foto(a, 'plan-moj-dzien')
    a.get_by_role('button', name='Ćwicz z Wiesławem').click()
    expect(a.locator('.prowadzenie button').first).to_be_visible()
    gotowe(a)
    # Sieć znika w połowie ćwiczeń. Każdy inny ekran zamyka się po drugim pytaniu bez odpowiedzi, ten czeka razem z osobą.
    a.context.set_offline(True)
    expect(a.locator('body > aside')).to_have_text('Nie ma połączenia. Ćwicz dalej, wróci samo.', timeout=15000)
    a.wait_for_timeout(5000)
    expect(a.locator('.prowadzenie')).to_be_visible()
    a.context.set_offline(False)
    expect(a.locator('body > aside')).to_have_text('', timeout=12000)
    klik(a, 'Wróć do tygodnia')

def tydzien(p, nazwa):
    p.reload()
    p.locator('.konta button').filter(has_text=nazwa).click()
    gotowe(p)
    # Trener wraca po odświeżeniu tam, gdzie był. Ta próba zaczyna od pulpitu.
    if p.get_by_role('button', name='Wróć do planowania', exact=True).count():
        klik(p, 'Wróć do planowania')

def rozmowa_pod_treningiem(tr, a):
    # Bieg wpisany z ręki: bez planu, bez pliku i bez odcinków.
    tydzien(a, 'Zawodnik 02')
    a.get_by_text('Dodaj bieg ręcznie', exact=True).click()
    a.get_by_label('Data biegu').fill((dzis - timedelta(days=1)).isoformat())
    a.get_by_label('Start biegu').fill('07:30')
    a.get_by_label('Dystans biegu (km)').fill('8.4')
    a.get_by_label('Czas (minuty)').fill('44')
    klik(a, 'Sprawdź bieg')
    klik(a, 'Zapisz bieg ręczny')
    klik(a, 'Dziennik treningów')
    k = a.locator('[data-trening]')
    expect(k).to_have_count(1)
    expect(k).to_contain_text('8,4 km · 44:00 · wpis ręczny')
    k.get_by_text('Jak poszło?', exact=True).click()
    k.get_by_label('Samopoczucie').select_option(label='Ciężko')
    k.get_by_label('Notatka po treningu (opcjonalna)').fill('Upał, <b>ostatnie dwa km</b> marszem')
    klik(a, 'Zapisz ocenę')
    expect(k).to_contain_text('Ten wpis widzisz tylko Ty.')
    tydzien(tr, 'Studio • trzy role')
    klik(tr, 'Zawodnik 02')
    klik(tr, 'Dziennik treningów')
    expect(tr.locator('main')).to_contain_text('Zawodnik nie dał Ci zgody na odczucia')
    expect(tr.locator('main')).not_to_contain_text('marszem')
    k.get_by_text('Zmień wpis', exact=True).click()
    k.get_by_label('Pokaż ocenę i notatkę trenerowi').check()
    klik(a, 'Zapisz zmianę')
    # Samo zaznaczenie nie wystarcza. Trener ma zgodę na plan i treningi, a słowa zawodnika wymagają osobnego zakresu, i ekran mówi to wprost.
    expect(k).to_contain_text('Trener nie ma dziś zgody na odczucia. Gdy mu ją dasz, zapisz ten wpis jeszcze raz, żeby go zobaczył.')
    klik(tr, 'Odśwież widok')
    expect(tr.locator('main')).to_contain_text('Zawodnik nie dał Ci zgody na odczucia')
    expect(tr.locator('main')).not_to_contain_text('marszem')
    foto(a, 'rozmowa-bez-zakresu')
    foto(tr, 'rozmowa-bez-zakresu-trener')
    w = polecenie(a, 'genesis', {'typ': 'udziel', 'odbiorca': 'demo', 'zakresy': ['odczucia'], 'klucz': 'odczucia-w-probie'})
    assert w['s'] == 200, w
    # Zmiana zgody zamyka otwarte karty obu kont. Ich 401 jest spodziewane.
    tydzien(a, 'Zawodnik 02')
    klik(a, 'Dziennik treningów')
    # Pierwsze nadanie zakresu obejmuje nowe dane. Notatka sprzed zgody zostaje zakryta, a ekran zawodnika mówi to samo, co widzi trener.
    expect(k).to_contain_text('Ten wpis widzisz tylko Ty.')
    tydzien(tr, 'Studio • trzy role')
    klik(tr, 'Zawodnik 02')
    klik(tr, 'Dziennik treningów')
    bledy[:] = [b for b in bledy if not b.startswith('401 ')]
    expect(tr.locator('[data-trening]')).to_contain_text('Zawodnik nie pokazał Ci odczuć')
    expect(tr.locator('main')).not_to_contain_text('marszem')
    # Świadome pokazanie wcześniejszej notatki: zawodnik zapisuje ją jeszcze raz, już przy zgodzie.
    k.get_by_text('Zmień wpis', exact=True).click()
    k.get_by_label('Pokaż ocenę i notatkę trenerowi').check()
    klik(a, 'Zapisz zmianę')
    expect(k).to_contain_text('Trener widzi ten wpis.')
    klik(tr, 'Odśwież widok')
    t = tr.locator('[data-trening]')
    expect(t).to_contain_text('<b>ostatnie dwa km</b> marszem')
    expect(tr.locator('main')).to_contain_text('Czekają na Twoją odpowiedź · 1')
    t.get_by_label('Odpowiedz zawodnikowi').fill('W upale skracaj. Jutro spokojnie.')
    foto(tr, 'rozmowa-trener')
    klik(tr, 'Wyślij odpowiedź')
    expect(t).to_contain_text('Twoja odpowiedź · ')
    expect(t.get_by_role('button', name='Wyślij odpowiedź')).to_have_count(0)
    tydzien(a, 'Zawodnik 02')
    klik(a, 'Mój dzień')
    klik(a, 'Odpowiedź trenera pod treningiem · 1')
    expect(k).to_contain_text('W upale skracaj. Jutro spokojnie.')
    foto(a, 'rozmowa-zawodnik')
    klik(a, 'Przeczytane')
    expect(k.get_by_role('button', name='Przeczytane')).to_have_count(0)
    expect(k).to_contain_text('Odpowiedź trenera · ')

def prawda_na_ekranie(tr, a):
    # Bez dopuszczenia przez operatora nie ma przycisku, który kończyłby się odmową.
    tydzien(a, 'Zawodnik 02')
    klik(a, 'Historia')
    expect(a.get_by_role('button', name='Moje wpisy FIT i GPX')).to_be_visible()
    expect(a.get_by_text('Wczytaj plik treningu')).to_have_count(0)
    klik(a, 'Moje wpisy FIT i GPX')
    expect(a.locator('main')).to_contain_text('Nie masz jeszcze wpisów FIT ani GPX.')
    expect(a.locator('main')).not_to_contain_text('bieg GPX bez planu')
    klik(a, 'Wróć do tygodnia')
    lab = a.locator('.laboratorium')
    expect(lab).to_contain_text('Niczego nie dopisują do dziennika ani planu')
    foto(a, 'laboratorium-menu')
    for nazwa in ('Wiesław Next', 'World'):
        expect(a.get_by_role('button', name=nazwa)).to_have_count(1)
        lab.get_by_role('button', name=nazwa).click()
        gotowe(a)
        expect(a.locator('main')).to_contain_text('World · wynik wirtualny' if nazwa == 'World' else 'Pokaz · dane przykładowe')
        expect(a.locator('iframe')).to_be_visible()
        foto(a, 'laboratorium-' + nazwa.split()[0], False)
        klik(a, 'Wróć do tygodnia')
    a.get_by_role('link', name='Co działa w Becie, a czego jeszcze nie ma').click()
    expect(a.locator('h1')).to_have_text('Co działa w Becie, a czego jeszcze nie ma')
    expect(a.locator('main')).to_contain_text('Powiadomienia na telefon. One ich nie wysyła.')
    foto(a, 'ograniczenia')
    a.get_by_role('link', name='Wróć do BiegaMy One').click()
    a.locator('.konta button').filter(has_text='Zawodnik 02').click()
    gotowe(a)
    klik(a, 'Mój dzień')
    expect(a.locator('.laboratorium').get_by_role('button', name='Wiesław Next')).to_be_visible()

def pelny_dziennik(tr, a):
    tydzien(a, 'Zawodnik 02')
    przed = a.locator('.miary').inner_text()
    klik(a, 'Dziennik treningów')
    bieg = a.locator('[data-grupa=bieg]')
    # Bieg jest z wczoraj. W niedzielę i we wtorek wczoraj stał w planie bieg, więc One bierze rodzaj z planu, a zawodnik może go zmienić.
    wczoraj = dzis - timedelta(days=1)
    z_planu = {0: 'Spokojny', 5: 'Długi'}.get(wczoraj.weekday()) if wczoraj >= start else None
    expect(bieg).to_contain_text('Bieg · ' + (z_planu + ' (z planu)' if z_planu else 'rodzaj nieoznaczony') + ' · 8,4 km')
    bieg.get_by_text('Zmień rodzaj biegu' if z_planu else 'Oznacz rodzaj biegu', exact=True).click()
    bieg.get_by_label('Rodzaj biegu').select_option('Interwały')
    klik(a, 'Zapisz rodzaj')
    expect(bieg).to_contain_text('Bieg · Interwały · 8,4 km')
    nowy = a.locator('details').filter(has_text='Dodaj trening inny niż bieg').first
    for rodzaj, minuty, dystans in (('Rower', '75', '31.2'), ('Trening siłowy', '40', None), ('Joga i mobilność', '20', None)):
        nowy.locator('summary').click()
        nowy.get_by_label('Rodzaj treningu').select_option(rodzaj)
        nowy.get_by_label('Czas trwania (minuty)').fill(minuty)
        pole = nowy.get_by_label('Dystans (km, opcjonalnie)')
        pole.fill(dystans) if dystans else expect(pole).to_be_hidden()
        klik(a, 'Zapisz trening')
    glowny = a.locator('main')
    for t in ('Rower · 1 · 31,2 km · 1:15:00', 'Siła · 1 · 40:00', 'Pozostałe · 1 · 20:00', 'Formę i obciążenie znajdziesz'):
        expect(glowny).to_contain_text(t)
    expect(a.locator('[data-trening]')).to_have_count(4)
    sila = a.locator('[data-grupa=sila]')
    sila.get_by_text('Jak poszło?', exact=True).click()
    sila.get_by_label('Samopoczucie').select_option(label='Dobrze')
    sila.get_by_label('Notatka po treningu (opcjonalna)').fill('Przysiady bez bólu')
    sila.get_by_label('Pokaż ocenę i notatkę trenerowi').check()
    sila.get_by_role('button', name='Zapisz ocenę').click()
    gotowe(a)
    foto(a, 'dziennik-zawodnik')
    a.locator('[data-grupa=inne]').get_by_role('button', name='Wycofaj z dziennika').click()
    gotowe(a)
    expect(a.locator('[data-grupa=inne]')).to_have_count(0)
    # Rower i siła nie dokładają ani metra do kilometrów biegowych.
    klik(a, 'Wróć do tygodnia')
    assert a.locator('.miary').inner_text() == przed
    tydzien(tr, 'Studio • trzy role')
    klik(tr, 'Zawodnik 02')
    klik(tr, 'Dziennik treningów')
    expect(tr.locator('[data-trening]')).to_have_count(3)
    s = tr.locator('[data-grupa=sila]')
    expect(s).to_contain_text('Przysiady bez bólu')
    czekaja = tr.get_by_text('Czekają na Twoją odpowiedź')
    expect(czekaja).to_have_count(1)
    s.get_by_label('Odpowiedz zawodnikowi').fill('Super, zostajemy przy tym ciężarze.')
    s.get_by_role('button', name='Wyślij odpowiedź').click()
    gotowe(tr)
    expect(s).to_contain_text('Twoja odpowiedź · ')
    expect(czekaja).to_have_count(0)
    expect(tr.get_by_role('button', name='Wycofaj z dziennika')).to_have_count(0)
    foto(tr, 'dziennik-trener')
    klik(a, 'Dziennik treningów')
    expect(sila).to_contain_text('Super, zostajemy przy tym ciężarze.')

def tekst_nie_ginie(tr, a):
    # Ta sama notatka otwarta w dwóch oknach. Drugi zapis nie wchodzi, ale zdanie zostaje na ekranie, a obok stoi droga do aktualnych danych.
    drugie = konto('Zawodnik 02', 360)
    for p in (a, drugie):
        tydzien(p, 'Zawodnik 02')
        klik(p, 'Dziennik treningów')
        p.locator('[data-grupa=bieg]').get_by_text('Zmień wpis', exact=True).click()
    notatka = lambda p: p.locator('[data-grupa=bieg]').get_by_label('Notatka po treningu (opcjonalna)')
    notatka(a).fill('Zapisane w pierwszym oknie')
    klik(a, 'Zapisz zmianę')
    notatka(drugie).fill('Długa myśl z drugiego okna, której szkoda')
    klik(drugie, 'Zapisz zmianę')
    assert [b.split(' ')[0] for b in bledy] == ['409'], bledy
    bledy.clear()
    expect(notatka(drugie)).to_have_value('Długa myśl z drugiego okna, której szkoda')
    expect(drugie.locator('body')).to_contain_text('Te dane zmieniły się w międzyczasie i ten zapis nie wszedł.')
    klik(drugie, 'Pokaż aktualne dane')
    expect(drugie.locator('[data-grupa=bieg]')).to_contain_text('Zapisane w pierwszym oknie')
    # Dane, których serwer nie przyjął: formularz zostaje, a komunikat mówi, co zrobić.
    drugie.locator('[data-grupa=bieg]').get_by_text('Zmień wpis', exact=True).click()
    notatka(drugie).fill('Poprawiona myśl')
    drugie.route('**/v1', lambda r: r.fulfill(status=400, content_type='application/json', body='{}') if '"typ":"ocenaTreningu"' in (r.request.post_data or '') else r.fallback())
    klik(drugie, 'Zapisz zmianę')
    bledy.clear()
    expect(notatka(drugie)).to_have_value('Poprawiona myśl')
    expect(drugie.locator('body')).to_contain_text('Serwer nie przyjął tych danych. Popraw pola i zapisz jeszcze raz.')
    drugie.unroute('**/v1')
    klik(drugie, 'Zapisz zmianę')
    expect(drugie.locator('[data-grupa=bieg]')).to_contain_text('Poprawiona myśl')
    drugie.context.close()
    # Zmiana udostępnionej notatki zamyka otwarte karty trenera, więc obie osoby wchodzą na nowo.
    for p, kto in ((a, 'Zawodnik 02'), (tr, 'Studio • trzy role')):
        tydzien(p, kto)
    klik(tr, 'Zawodnik 02')
    for p in (a, tr):
        klik(p, 'Dziennik treningów')
    bledy[:] = [b for b in bledy if not b.startswith('401 ')]

def plan_i_wykonanie(tr, a):
    klik(a, 'Wróć do tygodnia')
    klik(a, 'Plan i wykonanie')
    glowny = a.locator('main')
    dzien = lambda p, d: p.locator('[data-dzien="' + d.isoformat() + '"]')
    def dodaj(typ, minuty=None, km=None):
        nowy = a.locator('details').filter(has_text='Zaplanuj własny trening').last
        nowy.locator('summary').first.click()
        nowy.get_by_label('Dzień', exact=True).fill(dzis.isoformat())
        nowy.get_by_label('Rodzaj treningu').select_option(typ)
        nowy.get_by_label('Czas w minutach' if minuty else 'Dystans w km').fill(minuty or km)
        nowy.get_by_role('button', name='Dodaj do planu').click()
        gotowe(a)
    # Rower jest już w dzienniku, więc plan rozlicza się sam. Pływanie zapisuje się z planu do dziennika.
    dodaj('Rower', minuty='60')
    rower = dzien(a, dzis).locator('[data-jednostka]').filter(has_text='Rower · 60 min')
    expect(rower).to_contain_text('Wykonany · 31,2 km · 1:15:00 (125% czasu) · rozpoznany po dniu i rodzaju')
    dodaj('Pływanie', minuty='30')
    basen = dzien(a, dzis).locator('[data-jednostka]').filter(has_text='Pływanie · 30 min')
    expect(basen).to_contain_text('Zaplanowany')
    basen.get_by_text('Zrobione, zapisz w dzienniku', exact=True).click()
    basen.get_by_label('Faktyczny czas (minuty)').fill('35')
    basen.get_by_role('button', name='Zapisz wykonanie').click()
    gotowe(a)
    expect(basen).to_contain_text('Wykonany · 35:00')
    expect(basen).to_contain_text('wskazany przez zawodnika')
    dodaj('Bieg ciągły', km='8')
    tempo = dzien(a, dzis).locator('[data-jednostka]').filter(has_text='Bieg ciągły · 8 km')
    # Bieg jest z wczoraj, więc łączy go dopiero zawodnik. Jeśli wczoraj stał bieg w planie, najpierw go zwalnia.
    zajety = dzien(a, dzis - timedelta(days=1)).get_by_role('button', name='To nie był ten trening')
    if zajety.count():
        zajety.click()
        gotowe(a)
    expect(tempo).to_contain_text('Zaplanowany')
    tempo.get_by_text('Wskaż wykonanie w dzienniku · 1', exact=True).click()
    tempo.get_by_role('button', name='To jest ten trening').click()
    gotowe(a)
    expect(tempo).to_contain_text('Wykonany · 8,4 km (105% dystansu)')
    rower.get_by_role('button', name='To nie był ten trening').click()
    gotowe(a)
    expect(rower).to_contain_text('Niewykonany')
    rower.get_by_role('button', name='Cofnij moją decyzję').click()
    gotowe(a)
    expect(rower).to_contain_text('Wykonany · 31,2 km')
    foto(a, 'plan-i-wykonanie-zawodnik')
    # Trening trenera zmienia dzień, a trener widzi skąd.
    nr = 5 if dzis.weekday() != 5 else 6
    stary, nowy = start + timedelta(days=nr), start + timedelta(days=nr + 7)
    od_trenera = dzien(a, stary).locator('[data-jednostka]').filter(has_text='Wskazówka ' + str(nr))
    od_trenera.get_by_text('Przesuń na inny dzień', exact=True).click()
    od_trenera.get_by_label('Nowy dzień').fill(nowy.isoformat())
    od_trenera.get_by_role('button', name='Przesuń trening').click()
    gotowe(a)
    expect(dzien(a, stary)).not_to_contain_text('Wskazówka')
    klik(a, 'Następny tydzień')
    expect(dzien(a, nowy)).to_contain_text('Przesunięto z dnia')
    raport = a.locator('[data-raport]')
    for t in ('Rower · 1', 'Siła · 1', 'Pozostałe · 1', 'Wykonane jednostki'):
        expect(raport).to_contain_text(t)
    a.get_by_label('Okres raportu').select_option('miesiac')
    klik(a, 'Pokaż raport')
    expect(raport).to_contain_text('Tydzień po tygodniu')
    foto(a, 'raport-zawodnik')
    klik(tr, 'Wróć do planowania')
    # Start trenera nie pokazuje pustego dnia tam, gdzie zawodnik już coś zaplanował.
    expect(tr.locator('.tydzien > div').nth(dzis.weekday())).to_contain_text('Pływanie · 30 min')
    expect(tr.locator('.tydzien > div').nth(dzis.weekday())).to_contain_text('Dopisany przez zawodnika')
    klik(tr, 'Plan i wykonanie')
    expect(dzien(tr, dzis).locator('[data-jednostka]').filter(has_text='Rower · 60 min')).to_contain_text('Własny trening zawodnika · Wykonany')
    for nazwa in ('Przesuń trening', 'Zapisz wykonanie', 'Dodaj do planu', 'Usuń z planu'):
        expect(tr.get_by_role('button', name=nazwa)).to_have_count(0)
    klik(tr, 'Następny tydzień')
    expect(dzien(tr, nowy)).to_contain_text('Zawodnik przesunął z dnia')
    foto(tr, 'plan-i-wykonanie-trener')

def warsztat_trenera(tr, a):
    klik(tr, 'Wróć do planowania')
    klik(tr, 'Zespół')
    osoba = tr.locator('[data-osoba="Zawodnik 02"]')
    expect(osoba).to_contain_text('wykonano · 1 trening')
    foto(tr, 'zespol')
    klik(tr, 'Notatki i bloki · Zawodnik 02')
    tr.get_by_label('Dodaj do grupy').fill('Maraton')
    klik(tr, 'Zapisz grupę')
    tr.get_by_text('Nowa notatka', exact=True).click()
    tr.get_by_label('Treść notatki').first.fill('Woli biegać rano.')
    klik(tr, 'Dodaj notatkę')
    expect(tr.locator('[data-notatka]')).to_contain_text('Woli biegać rano.')
    tr.get_by_text('Nowy blok', exact=True).click()
    tr.get_by_label('Nazwa bloku').fill('Baza zimowa')
    tr.get_by_label('Początek bloku').fill(start.isoformat())
    tr.get_by_label('Koniec bloku').fill((start + timedelta(days=27)).isoformat())
    tr.get_by_label('Kilometry biegu na tydzień (opcjonalnie)').fill('30')
    klik(tr, 'Dodaj blok')
    expect(tr.locator('[data-blok="Baza zimowa"]')).to_contain_text('Cel bloku · 120 km')
    foto(tr, 'notatki-i-bloki')
    # Generator układa szkic, trener go zmienia, powiela tydzień i dopiero wtedy zatwierdza.
    klik(tr, 'Wróć do planowania')
    klik(tr, 'Warsztat planów')
    d = tr.locator('details').filter(has_text='Ułóż szkic generatorem')
    d.locator('summary').click()
    d.get_by_label('Nazwa szkicu').fill('Dziesiątka na wiosnę')
    d.get_by_label('Data startu').fill((dzis + timedelta(days=70)).isoformat())
    d.get_by_label('Tempo na 10 km dziś (min:ss)').fill('5:00')
    d.get_by_label('Kilometry w tygodniu dziś').fill('30')
    d.get_by_role('button', name='Ułóż szkic').click()
    gotowe(tr)
    glowny = tr.locator('main')
    expect(glowny).to_contain_text('Z generatora')
    foto(tr, 'szkic-z-generatora')
    klik(tr, 'Wróć do szkiców')
    nowy = tr.locator('details').filter(has_text='Nowy szkic lub szablon')
    nowy.locator('summary').click()
    nowy.get_by_label('Nazwa', exact=True).fill('Mój tydzień')
    klik(tr, 'Utwórz szkic')
    for dzien, typ, pole, ile in ((2, 'Interwały', 'Dystans w km', '9'), (4, 'Trening siłowy', 'Czas w minutach', '45')):
        dodaj = tr.locator('details').filter(has_text='Dodaj trening do tygodnia').last
        dodaj.locator('summary').first.click()
        dodaj.get_by_label('Dzień tygodnia').select_option(label='Dzień ' + str(dzien))
        dodaj.get_by_label('Rodzaj treningu').select_option(typ)
        dodaj.get_by_label(pole).fill(ile)
        klik(tr, 'Dodaj trening')
    expect(tr.locator('[data-jednostka-szkicu]')).to_have_count(2)
    powiel = tr.locator('details').filter(has_text='Powiel lub wyczyść tydzień').last
    powiel.locator('summary').click()
    powiel.get_by_label('Objętość w procentach').fill('110')
    klik(tr, 'Powiel tydzień')
    expect(tr.locator('[data-jednostka-szkicu]').first).to_contain_text('Interwały · 9,9 km')
    pierwszy = start + timedelta(days=28)
    tr.get_by_label('Pierwszy dzień planu').fill(pierwszy.isoformat())
    klik(tr, 'Zaznacz grupę · Maraton')
    klik(tr, 'Sprawdź przed zatwierdzeniem')
    expect(glowny).to_contain_text('nowe treningi · 4')
    foto(tr, 'szkic-przed-zatwierdzeniem')
    tr.get_by_role('button', name='Zatwierdź plan', exact=True).click()
    tr.locator('dialog.one-pytanie').get_by_role('button', name='Anuluj').click()
    expect(tr.locator('body>aside')).to_contain_text('Anulowano')
    expect(tr.locator('[data-wdrozenie]')).to_have_count(0)
    tr.get_by_role('button', name='Zatwierdź plan', exact=True).click()
    expect(tr.locator('dialog.one-pytanie')).to_contain_text('Mój tydzień')
    tr.locator('dialog.one-pytanie').get_by_role('button', name='Tak').click()
    expect(tr.locator('[data-wdrozenie]')).to_contain_text('Mój tydzień')
    foto(tr, 'warsztat')
    a.reload()
    a.locator('.konta button').filter(has_text='Zawodnik 02').click()
    gotowe(a)
    klik(a, 'Plan i wykonanie')
    expect(a.locator('main')).to_contain_text('Bloki planu od trenera · 1')
    assert 'Woli biegać rano' not in a.locator('main').inner_text(), 'notatka trenera nie trafia na ekran zawodnika'
    for _ in range(4):
        klik(a, 'Następny tydzień')
    dni = lambda n: a.locator('[data-dzien="' + (pierwszy + timedelta(days=n)).isoformat() + '"]')
    expect(dni(1)).to_contain_text('Interwały · 9 km')
    expect(dni(3)).to_contain_text('Trening siłowy · 45 min')
    klik(tr, 'Cofnij plan · Mój tydzień')
    expect(tr.locator('[data-wdrozenie]')).to_contain_text('cofnięte')
    klik(a, 'Poprzedni tydzień')
    klik(a, 'Następny tydzień')
    expect(dni(1)).to_contain_text('Bez planu')

def polecenie(p, typ, q):
    # Uzupełnia dziennik tą samą drogą co ekran: sesją otwartej karty, przez to samo polecenie.
    return p.evaluate("""async([dane,typ,q])=>{const r=await fetch('/v1',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...dane,typ,q})});return {s:r.status,j:await r.json()}}""",
        [{k: v for k, v in p.ostatnie.items() if k not in ('typ', 'q')}, typ, q])

def nasluch(p):
    def zapamietaj(r):
        if r.url.endswith('/v1') and r.post_data_json.get('typ') != 'wejscie':
            p.ostatnie = r.post_data_json
    p.on('request', zapamietaj)

def forma_i_analiza(tr, a):
    def ekran(p):
        klik(p, 'Odśwież widok')
        expect(p.locator('[data-forma]')).to_have_count(1)
        return p.locator('[data-forma]')
    klik(a, 'Wróć do tygodnia')
    klik(a, 'Forma i analiza')
    expect(a.locator('[data-forma]')).to_have_attribute('data-forma', 'za krótko')
    assert 'CTL 0' not in a.locator('main').inner_text(), 'brak danych to nie zero'
    foto(a, 'forma-za-krotko')
    for n in range(45):
        w = polecenie(a, 'zapiszAktywnosc', {'id': str(n + 1).zfill(32), 'wersja': 0, 'rodzaj': 'Rower', 'dzien': (dzis - timedelta(days=n)).isoformat(), 'minuty': 40 + n % 3 * 10, 'metry': None})
        assert w['s'] == 200, w
    # Bieg bez rodzaju sprzed tygodnia. W poniedziałek i we wtorek plan nie ma jeszcze za sobą żadnego dnia bez odpowiedzi, więc brak musi przyjść skądinąd.
    utc = a.evaluate('d=>Date.parse(d+"T09:00:00Z")', (dzis - timedelta(days=8)).isoformat())
    w = polecenie(a, 'zapiszReczny', {'utc': utc, 'metry': 4000, 'czas': 1440, 'wersja': polecenie(a, 'porownaj', {})['j']['wersja'], 'potwierdzam': True})
    assert w['s'] == 200, w
    expect(ekran(a)).to_have_attribute('data-forma', 'braki')
    expect(a.locator('[data-forma] details').first).to_have_attribute('open', '')
    foto(a, 'forma-braki')
    braki = polecenie(a, 'analiza', {})['j']['forma']['braki']
    assert braki
    for b in braki:
        if b['co'] == 'plan':
            t = polecenie(a, 'tydzienPlanu', {'od': b['dzien']})['j']
            j = next(j for j in t['jednostki'] if j['id'] == b['jednostka'])
            w = polecenie(a, 'wykonanieTreningu', {'id': j['id'], 'wersja': j['wersja'], 'nr': j['decyzja'], 'stan': 'niewykonany', 'dostawca': None, 'wpis': None})
        else:
            w = polecenie(a, 'rodzajBiegu', {'dostawca': b['dostawca'], 'id': b['id'], 'wersja': 0, 'rodzaj': 'Spokojny'})
        assert w['s'] == 200, (b, w)
    expect(ekran(a)).to_have_attribute('data-forma', 'policzona')
    expect(a.locator('[data-forma]')).to_contain_text('CTL')
    a.get_by_text('Wpisz lub usuń rekord').click()
    a.get_by_label('Dzień biegu (opcjonalnie)').fill((dzis - timedelta(days=30)).isoformat())
    a.get_by_label('Czas (gg:mm:ss albo mm:ss)').fill('4:30')
    klik(a, 'Zapisz rekord')
    expect(a.locator('main')).to_contain_text('Potrzebny wynik')
    a.get_by_label('Czas (gg:mm:ss albo mm:ss)').fill('45:30')
    klik(a, 'Zapisz rekord')
    expect(a.locator('[data-dystans="10 km"]')).to_contain_text('45:30')
    expect(a.locator('[data-dystans="półmaraton"]')).to_contain_text('Przewidywany czas · 1:40:')
    expect(a.locator('[data-dystans="maraton"]')).to_contain_text('Bez przewidywania')
    a.get_by_label('Sen w godzinach').fill('7.5')
    klik(a, 'Zapisz pomiar')
    expect(a.locator('[data-regeneracja]')).to_contain_text('sen 7 h 30 min')
    expect(a.locator('[data-regeneracja]')).to_contain_text('HRV · 7 dni: za mało pomiarów (0 z 4)')
    a.get_by_label('Raport za').select_option('miesiac')
    klik(a, 'Pokaż okres')
    expect(a.locator('[data-raport-okresu]')).to_contain_text('Obciążenie')
    foto(a, 'forma-policzona')
    klik(tr, 'Wróć do planowania')
    klik(tr, 'Zespół')
    klik(tr, 'Forma i analiza · Zawodnik 02')
    expect(tr.locator('[data-forma]')).to_have_count(1)
    expect(tr.locator('[data-dystans="10 km"]')).to_contain_text('wpisany przez zawodnika')
    tekst = tr.locator('main').inner_text()
    assert 'Tętno spoczynkowe' not in tekst and 'Wpisz lub usuń rekord' not in tekst
    foto(tr, 'forma-trener')

def do_tygodnia(p, powrot='Wróć do tygodnia'):
    if p.get_by_role('button', name=powrot).count():
        klik(p, powrot)

def samodzielnosc(tr, a):
    # W poniedziałek generator otwiera tydzień z wcześniejszymi wpisami testu.
    przed = {}
    for pon in (start, start + timedelta(days=7)):
        t = polecenie(a, 'tydzienPlanu', {'od': pon.isoformat()})['j']
        przed[t['od']] = {str(j['id']) for j in t['jednostki'] if j['autor'] == 'zawodnik'}
    do_tygodnia(a)
    klik(a, 'Starty')
    glowny = a.locator('main')
    expect(glowny).to_contain_text('Nie ma zaplanowanych startów.')
    a.get_by_text('Dodaj start', exact=True).first.click()
    a.get_by_label('Nazwa zawodów').first.fill('Bieg Wiosny')
    a.get_by_label('Dzień startu').fill((dzis + timedelta(days=84)).isoformat())
    a.get_by_label('Dystans startu', exact=True).select_option('10000')
    a.get_by_label('Docelowy czas startu').fill('52:30')
    klik(a, 'Dodaj start')
    karta = a.locator('[data-start="Bieg Wiosny"]')
    expect(karta).to_contain_text('10 km · cel 52:30')
    expect(karta).to_contain_text('Do startu · 84 dni (12 pełnych tygodni)')
    foto(a, 'samodzielnosc-start')
    # Generator dostaje dane startu, a plan trafia do tego samego kalendarza dopiero po sprawdzeniu i zapisie.
    klik(a, 'Ułóż plan do startu · Bieg Wiosny')
    expect(a.get_by_label('Data zawodów')).to_have_value((dzis + timedelta(days=84)).strftime('%d.%m.%Y'))
    expect(a.get_by_label('Docelowy czas')).to_have_value('52:30')
    a.get_by_label('Treningi w tygodniu').select_option('4')
    a.get_by_label('Obecne tempo na 10 km').fill('5:30')
    a.get_by_label('Obecna objętość').fill('30')
    if a.get_by_label('Odczuwany ból').count():
        a.get_by_label('Odczuwany ból').select_option('0')
    klik(a, 'Ułóż plan')
    a.get_by_label('Gdy dzień jest już zajęty').select_option('pomin')
    klik(a, 'Sprawdź przed zapisem')
    expect(a.locator('[data-zapis-planu]')).to_contain_text('nowe treningi · ')
    foto(a, 'samodzielnosc-generator', False)
    klik(a, 'Zapisz plan w kalendarzu')
    expect(a.locator('h1')).to_have_text('Plan i wykonanie')
    expect(a.locator('[role=status]').first).to_contain_text('Plan jest w kalendarzu')
    # W poniedziałek plan zaczyna się dopiero za tydzień, a ekran pokazuje bieżący.
    if dzis.weekday() == 0:
        klik(a, 'Następny tydzień')
    jednostki = a.locator('[data-jednostka]').filter(has_text='Własny trening')
    istniejace = przed[a.locator('[data-dzien]').first.get_attribute('data-dzien')]
    identyfikatory = lambda: set(jednostki.evaluate_all('l=>l.map(j=>j.dataset.jednostka)'))
    if identyfikatory() == istniejace:
        klik(a, 'Następny tydzień')
        istniejace = przed[a.locator('[data-dzien]').first.get_attribute('data-dzien')]
    wygenerowane = identyfikatory() - istniejace
    ile = jednostki.count()
    assert wygenerowane and ile >= 3, ile
    foto(a, 'samodzielnosc-kalendarz')
    # Pojedyncza jednostka na inny dzień, potem cały tydzień i cofnięcie całego zapisu.
    j = jednostki.first
    j.get_by_text('Skopiuj na inny dzień').click()
    dzien_kopii = date.fromisoformat(j.locator('xpath=ancestor::*[@data-dzien]').get_attribute('data-dzien')) + timedelta(days=1)
    j.get_by_label('Dzień kopii').fill(dzien_kopii.isoformat())
    j.get_by_role('button', name='Skopiuj trening').click()
    gotowe(a)
    kopia = identyfikatory() - istniejace - wygenerowane
    assert len(kopia) == 1
    expect(jednostki).to_have_count(ile + 1)
    a.get_by_text('Skopiuj ten tydzień', exact=True).click()
    a.get_by_label('Do tygodnia od').select_option(index=14)
    a.get_by_label('Objętość w procentach').fill('80')
    klik(a, 'Skopiuj tydzień')
    expect(a.get_by_text('Zapisane plany i kopie · 2')).to_be_visible()
    a.get_by_text('Zapisane plany i kopie · 2').click()
    foto(a, 'samodzielnosc-plany')
    a.locator('[data-plan-wlasny="1"]').get_by_role('button').click()
    gotowe(a)
    assert identyfikatory() == istniejace | kopia
    # Trener ze zgodą na plan widzi start i niczego w nim nie zmienia.
    do_tygodnia(tr, 'Wróć do planowania')
    klik(tr, 'Zawodnik 02')
    klik(tr, 'Starty zawodnika')
    expect(tr.locator('[data-start="Bieg Wiosny"]')).to_contain_text('Do startu · 84 dni')
    for nazwa in ('Zapisz start', 'Usuń start', 'Dodaj start', 'Ułóż plan do startu'):
        expect(tr.get_by_role('button', name=nazwa)).to_have_count(0)
    foto(tr, 'samodzielnosc-trener')

def komunikacja(tr, a):
    zdjecie = str(Path(__file__).parent.parent / 'widoki' / 'konta.jpg')
    # Druga osoba pisze jako zawodnik, w osobnej karcie. Znajomość powstaje na ekranie „Profil”.
    b = konto('Studio • trzy role', 390)
    b.get_by_label('Kontekst').select_option(label='BiegaMy Studio / Zawodnik')
    gotowe(b)
    def menu(p, nazwa):
        do_tygodnia(p)
        if p.get_by_role('button', name='Całe menu').count():
            klik(p, 'Całe menu')
        klik(p, nazwa)
    for p, nazwa in ((a, 'Ania'), (b, 'Ela')):
        menu(p, 'Profil')
        p.get_by_label('Moja nazwa').fill(nazwa)
        p.get_by_label('Widoczność').select_option('publiczny')
        klik(p, 'Zapisz profil')
    klik(a, 'Odśwież widok')
    klik(a, 'Zaproś')
    menu(b, 'Powiadomienia')
    expect(b.locator('[data-centrum]')).to_contain_text('Zaproszenie do znajomych')
    foto(b, 'komunikacja-centrum')
    klik(b, 'Przeczytano · Zaproszenie do znajomych')
    expect(b.locator('[data-centrum]')).not_to_contain_text('Zaproszenie do znajomych')
    menu(b, 'Profil')
    klik(b, 'Przyjmij')
    # Wiadomość ze zdjęciem i odpowiedź, która przychodzi bez odświeżania.
    menu(a, 'Wiadomości')
    klik(a, 'Rozmowa · Ela')
    a.get_by_label('Wiadomość (do 1000 znaków)').fill('Biegniemy w sobotę?')
    a.get_by_label('Zdjęcie (opcjonalnie)', exact=True).set_input_files(zdjecie)
    expect(a.locator('main')).to_contain_text('Bez danych o miejscu i aparacie')
    klik(a, 'Wyślij')
    expect(a.locator('[data-rozmowa] img')).to_have_js_property('complete', True)
    foto(a, 'komunikacja-rozmowa')
    do_tygodnia(b)
    expect(b.locator('main')).to_contain_text('Nowe wiadomości od zawodników · 1')
    menu(b, 'Wiadomości')
    expect(b.locator('[data-rozmowy]')).to_contain_text('Ania · nowe: 1')
    foto(b, 'komunikacja-lista')
    klik(b, 'Rozmowa · Ania')
    expect(b.locator('[data-rozmowa]')).to_contain_text('Biegniemy w sobotę?')
    klik(b, 'Powiększ zdjęcie')
    b.get_by_label('Wiadomość (do 1000 znaków)').fill('Tak, o dziewiątej.')
    klik(b, 'Wyślij')
    expect(a.locator('[data-rozmowa]')).to_contain_text('Tak, o dziewiątej.', timeout=12000)
    expect(a.locator('[data-rozmowa]')).to_contain_text('Ty · przeczytana')
    klik(b, 'Wycofaj wiadomość')
    expect(b.locator('[data-rozmowa]')).to_contain_text('Wiadomość wycofana.')
    # Trener: lista rozmów, zdjęcie od zawodnika i odpowiedź ze zdjęciem w tej samej skrzynce co dotąd.
    menu(a, 'Wiadomości')
    a.get_by_label('Własna wiadomość').fill('Mój nowy but')
    a.get_by_label('Zdjęcie (opcjonalnie)', exact=True).set_input_files(zdjecie)
    klik(a, 'Wyślij tekst')
    expect(a.locator('main')).to_contain_text('Mój nowy but')
    do_tygodnia(tr, 'Wróć do planowania')
    klik(tr, 'Rozmowy')
    expect(tr.locator('[data-rozmowca="Zawodnik 02"]')).to_contain_text('nowe: 1')
    foto(tr, 'komunikacja-trener-lista')
    klik(tr, 'Rozmowa · Zawodnik 02')
    expect(tr.locator('main section img.foto-hv').first).to_be_visible()
    foto(tr, 'komunikacja-trener')
    # Ustawienia: wyciszenie usuwa licznik, wiadomości zostają.
    menu(a, 'Powiadomienia')
    a.get_by_text('Ustawienia powiadomień').click()
    a.get_by_label('Zaproszenia, komentarze i pojedynki').uncheck()
    expect(a.get_by_label('Konto, trener i zgody')).to_be_disabled()
    expect(a.locator('main')).to_contain_text('Nie są jeszcze dostępne')
    foto(a, 'komunikacja-ustawienia')
    klik(a, 'Zapisz ustawienia')
    a.get_by_text('Ustawienia powiadomień').click()
    expect(a.get_by_label('Zaproszenia, komentarze i pojedynki')).not_to_be_checked()
    b.context.close()

def zawody(tr, a):
    do_tygodnia(tr, 'Wróć do planowania')
    klik(tr, 'Zawody')
    tr.get_by_text('Dodaj zawody', exact=True).first.click()
    bieg, za_miesiac = 'Bieg Miejski', (dzis + timedelta(days=30)).isoformat()
    def pola(p, miejsce):
        miejsce.get_by_label('Nazwa zawodów').fill(bieg)
        miejsce.get_by_label('Dzień zawodów').fill(za_miesiac)
        miejsce.get_by_label('Strona organizatora').fill('https://bieg.example.com/')
        miejsce.get_by_label('Dystanse w km').fill('5, 10, 21,098')
        miejsce.get_by_role('button', name='Dodaj zawody').click()
        gotowe(p)
    pola(tr, tr.locator('[data-zawody] > details'))
    expect(tr.locator('[data-zawody-nazwa="Bieg Miejski"]')).to_contain_text('5 km, 10 km, Półmaraton')
    # Zawodnik zapisuje się i start trafia na jego listę razem z przygotowaniami.
    do_tygodnia(a)
    klik(a, 'Starty')
    k = a.locator('[data-zawody-nazwa="Bieg Miejski"]')
    expect(k.get_by_role('link')).to_have_attribute('rel', 'noopener noreferrer')
    k.locator('summary').click()
    k.get_by_label('Dystans').select_option('10000')
    k.get_by_label('Docelowy czas').fill('45:00')
    k.get_by_role('button', name='Zapisz się').click()
    gotowe(a)
    expect(a.locator('[data-start="Bieg Miejski"]')).to_contain_text('Zapisany')
    expect(k).to_contain_text('Twój start · zapisany')
    foto(a, 'zawody-zapis')
    klik(tr, 'Odśwież widok')
    expect(tr.locator('[data-zawody-nazwa="Bieg Miejski"]')).to_contain_text('(10 km, zapisany)')
    foto(tr, 'zawody-trener')
    # Dwa minione starty z wynikiem dają historię, rekord i porównanie.
    for nazwa, dni, wynik in (('Dycha Wiosenna', 200, '47:00'), ('Dycha Jesienna', 40, '45:20')):
        d = a.locator('details').filter(has=a.locator('summary', has_text='Dodaj start')).first
        d.locator('summary').click()
        d.get_by_label('Nazwa zawodów').fill(nazwa)
        d.get_by_label('Dzień startu').fill((dzis - timedelta(days=dni)).isoformat())
        d.get_by_label('Dystans startu', exact=True).select_option('10000')
        d.get_by_role('button', name='Dodaj start').click()
        gotowe(a)
        a.locator('summary', has_text='Historia startów').click()
        s = a.locator('[data-start="' + nazwa + '"]')
        s.locator('summary', has_text='Wpisz wynik').click()
        s.get_by_label('Wynik (opcjonalny)').fill(wynik)
        s.get_by_role('button', name='Zapisz stan startu').click()
        gotowe(a)
    st = a.locator('[data-statystyki]')
    expect(st.locator('[data-rekordy-zyciowe]')).to_contain_text('10 km · 45:20')
    expect(st.locator('[data-dystans-startow="10000"]')).to_contain_text('−1:40 do poprzedniego')
    st.locator('summary', has_text='Porównaj dwa starty').click()
    st.get_by_role('button', name='Porównaj', exact=True).click()
    expect(st.locator('[data-porownanie]')).to_contain_text('−1:40 w późniejszym starcie')
    expect(st.locator('[data-porownanie]')).to_contain_text('dziennik nie obejmuje tego okresu')
    a.locator('summary', has_text='Historia startów').click()
    foto(a, 'zawody-statystyki')
    # Trener odwołuje zawody. Zawodnik widzi to przy swoim starcie.
    t = tr.locator('[data-zawody-nazwa="Bieg Miejski"]')
    t.locator('summary').click()
    t.get_by_role('button', name='Oznacz jako odwołane').click()
    gotowe(tr)
    klik(a, 'Odśwież widok')
    expect(a.locator('[data-start="Bieg Miejski"]')).to_contain_text('odwołane')

def jadlospis(tr, a):
    if a.get_by_role('button', name='Wróć do tygodnia').count():
        klik(a, 'Wróć do tygodnia')
    klik(a, 'Dziennik żywieniowy')
    glowny, plan = a.locator('main'), a.locator('[data-jadlospis]')
    # Własny produkt i przepis liczony ze składników własnych i z biblioteki.
    a.get_by_text('Nowy produkt', exact=True).click()
    a.get_by_label('Nazwa produktu').fill('Baton własny')
    for pole, ile in (('Kalorie na 100 g', '400'), ('Białko na 100 g', '20'), ('Tłuszcz na 100 g', '10'), ('Węglowodany na 100 g', '55')):
        a.get_by_label(pole).fill(ile)
    klik(a, 'Zapisz produkt')
    produkt = a.locator('[data-pozycja="Baton własny"]')
    produkt.locator('summary').first.click()
    expect(produkt).to_contain_text('Źródło · wartości wpisane przez Ciebie')
    a.get_by_text('Nowy przepis', exact=True).click()
    a.get_by_label('Nazwa przepisu').fill('Ryż po treningu')
    for szukane, nazwa, ile in (('ryż biały got', 'Ryż biały gotowany', '200'), ('baton', 'Baton własny', '50')):
        a.get_by_label('Znajdź składnik').fill(szukane)
        a.get_by_role('combobox', name='Składnik', exact=True).select_option(nazwa)
        a.get_by_label('Masa składnika w gramach').fill(ile)
        klik(a, 'Dodaj składnik')
    foto(a, 'jadlospis-przepis')
    klik(a, 'Zapisz przepis')
    przepis = a.locator('[data-pozycja="Ryż po treningu"]')
    przepis.locator('summary').first.click()
    # Posiłek na dziś, kopia na jutro i posiłek bez podanych wartości.
    przepis.locator('summary', has_text='Zaplanuj').click()
    przepis.get_by_role('button', name='Dodaj do jadłospisu').click()
    gotowe(a)
    dzien = lambda n: a.locator('[data-dzien-jadlospisu="%s"]' % (dzis + timedelta(days=n)))
    expect(dzien(0)).to_contain_text('Ryż po treningu')
    expect(glowny).to_contain_text('Brak wpisów w tym dniu')
    dzien(0).get_by_role('button', name='Skopiuj na następny dzień').click()
    gotowe(a)
    expect(dzien(1)).to_contain_text('Ryż po treningu')
    a.get_by_text('Zaplanuj posiłek bez składników').click()
    a.get_by_label('Nazwa planowanego posiłku').fill('Kolacja u mamy')
    plan.locator('details', has_text='Zaplanuj posiłek bez składników').get_by_role('button', name='Dodaj do jadłospisu').click()
    gotowe(a)
    expect(dzien(0)).to_contain_text('bez wartości 1')
    # Zakupy sumują oba dni, a zjedzony posiłek znika z listy. Odhaczenie zostaje po odświeżeniu.
    zakupy = a.locator('[data-zakupy]')
    zakupy.locator('summary').click()
    expect(zakupy.locator('[data-zakup="Ryż biały gotowany"]')).to_contain_text('400 g')
    expect(zakupy).to_contain_text('nie ma ich na liście · Kolacja u mamy')
    zakupy.locator('[data-zakup="Baton własny"] input').click()
    gotowe(a)
    expect(zakupy.locator('[data-zakup="Baton własny"] input')).to_be_checked()
    zakupy.get_by_label('Dopisz do listy').fill('Woda')
    zakupy.get_by_role('button', name='Dopisz', exact=True).click()
    gotowe(a)
    expect(zakupy).to_contain_text('Woda · dopisane')
    foto(a, 'jadlospis')
    dzien(0).get_by_role('button', name='Zjedzone · Ryż po treningu').click()
    gotowe(a)
    expect(a.locator('[data-posilek="Ryż po treningu"]')).to_have_count(1)
    expect(dzien(0)).to_contain_text('zapisany w dzienniku')
    expect(zakupy.locator('[data-zakup="Ryż biały gotowany"]')).to_contain_text('200 g')
    # Posiłek bez wartości prosi o nie przed zapisem.
    dzien(0).get_by_role('button', name='Zjedzone · Kolacja u mamy').click()
    gotowe(a)
    a.get_by_role('spinbutton', name='Kalorie całości').fill('500')
    klik(a, 'Zapisz posiłek')
    expect(a.locator('[data-posilek="Kolacja u mamy"]')).to_contain_text('500 kcal')
    expect(dzien(0).locator('[data-planowany="Kolacja u mamy"]')).to_contain_text('zapisany w dzienniku')
    # Sprzątanie dziennika, bo następny etap zaczyna od pustego dnia. Plan wraca wtedy do niezjedzonych.
    for nazwa in ('Ryż po treningu', 'Kolacja u mamy'):
        klik(a, 'Usuń · ' + nazwa)
        klik(a, 'Usuń · ' + nazwa)
    expect(dzien(0).get_by_role('button', name='Zjedzone · Ryż po treningu')).to_have_count(1)

def zywienie(tr, a):
    if a.get_by_role('button', name='Wróć do tygodnia').count():
        klik(a, 'Wróć do tygodnia')
    klik(a, 'Dziennik żywieniowy')
    glowny = a.locator('main')
    expect(glowny).to_contain_text('Brak wpisów w tym dniu. To nie znaczy zero kalorii.')
    # Przepis z biblioteki trafia do własnej kuchni, a potem do wczorajszego śniadania.
    a.locator('[data-zbior]').select_option('przepisyB')
    a.get_by_label('Szukaj produktu lub składnika').fill('owsianka')
    poz = a.locator('[data-pozycja="Owsianka z bananem i masłem orzechowym"]')
    poz.locator('summary').first.click()
    poz.get_by_role('button', name='Dodaj do moich').click()
    gotowe(a)
    a.get_by_label('Szukaj produktu lub składnika').fill('')
    a.locator('[data-zbior]').select_option('przepisy')
    poz.locator('summary').first.click()
    poz.get_by_role('button', name='Dodaj do ulubionych').click()
    gotowe(a)
    a.locator('[data-zbior]').select_option('ulubione')
    expect(poz).to_have_count(1)
    foto(a, 'zywienie-biblioteka')
    klik(a, 'Poprzedni dzień')
    poz.locator('summary').first.click()
    poz.get_by_role('button', name='Wstaw do posiłku').click()
    gotowe(a)
    klik(a, 'Zapisz posiłek')
    wpis = a.locator('[data-posilek="Owsianka z bananem i masłem orzechowym"]')
    expect(wpis).to_contain_text('Śniadanie')
    a.get_by_text('Dodaj posiłek na ten dzień').click()
    a.get_by_label('Pora posiłku').select_option(label='Obiad')
    a.get_by_label('Nazwa (opcjonalnie)').fill('Obiad u mamy')
    a.get_by_label('Co znasz').select_option('kcal')
    a.get_by_role('spinbutton', name='Kalorie całości').fill('650')
    klik(a, 'Zapisz posiłek')
    expect(a.locator('[data-suma]')).to_contain_text('skład znany w 1 z 2 wpisów')
    a.get_by_text('Błonnik, sól, witaminy i minerały', exact=True).click()
    expect(a.locator('[data-suma]')).to_contain_text('Błonnik co najmniej')
    klik(a, 'Popraw · Obiad u mamy')
    a.get_by_role('spinbutton', name='Kalorie całości').fill('700')
    klik(a, 'Zapisz zmianę')
    expect(a.locator('[data-posilek="Obiad u mamy"]')).to_contain_text('700 kcal')
    foto(a, 'zywienie-dzien')
    klik(a, 'Usuń · Obiad u mamy')
    expect(a.locator('[data-posilek="Obiad u mamy"]')).to_have_count(1)
    klik(a, 'Usuń · Obiad u mamy')
    expect(a.locator('[data-posilek="Obiad u mamy"]')).to_have_count(0)
    klik(a, 'Następny dzień')
    expect(glowny).to_contain_text('Brak wpisów w tym dniu')
    # Zgoda na plan i treningi nie otwiera trenerowi diety: nie ma przycisku, a polecenie dostaje odmowę.
    if tr.get_by_role('button', name='Wróć do planowania').count():
        klik(tr, 'Wróć do planowania')
    else:
        klik(tr, 'Zawodnik 02')
    expect(tr.get_by_role('button', name='Dieta zawodnika')).to_have_count(0)
    # Dopiero osobny zakres „żywienie” otwiera dietę. Trener czyta, niczego nie zmienia.
    w = polecenie(a, 'genesis', {'typ': 'udziel', 'odbiorca': 'demo', 'zakresy': ['zywienie'], 'klucz': 'dieta-w-probie'})
    assert w['s'] == 200, w
    # Zmiana zgody i nowe wejście zamykają dawne karty tych samych kont. Ich 401 jest spodziewane i może przyjść do chwili zamknięcia karty.
    a.close()
    tr.close()
    bledy[:] = [b for b in bledy if not b.startswith('401 ')]
    # Pierwsze nadanie zakresu obejmuje nowe posiłki. Wczorajsza owsianka zostaje zakryta, posiłek zapisany po zgodzie trener widzi.
    a2 = konto('Zawodnik 02', 360)
    nasluch(a2)
    klik(a2, 'Jedzenie')
    w = polecenie(a2, 'wpisPosilku', {'data': dzis.isoformat(), 'klucz': 'b' * 32, 'wersja': None, 'pora': 1, 'nazwa': 'Banan po zgodzie', 'kcal': 105, 'etykieta': None, 'mikro': None})
    assert w['s'] == 200, w
    nowy = konto('Studio • trzy role', 390)
    klik(nowy, 'Zawodnik 02')
    klik(nowy, 'Dieta zawodnika')
    expect(nowy.locator('[data-posilek="Banan po zgodzie"]')).to_have_count(1)
    # Ekran mówi, od której chwili trener widzi posiłki, a pusty dzień sprzed zgody nie udaje dnia bez jedzenia ani nie zdradza, że coś w nim jest.
    od = nowy.locator('[data-widoczne-od]')
    expect(od).to_contain_text('Widzisz posiłki zapisane po')
    expect(od).to_contain_text('suma może nie obejmować całego dnia')
    foto(nowy, 'zywienie-trener-dzien-zgody')
    klik(nowy, 'Poprzedni dzień')
    expect(nowy.locator('[data-posilek]')).to_have_count(0)
    expect(nowy.locator('[data-suma]')).to_contain_text('Ten dzień zaczął się przed zgodą zawodnika')
    nowy.locator('[data-tydzien] summary').click()
    expect(nowy.locator('[data-tydzien]')).to_contain_text('sprzed zgody')
    for nazwa in ('Popraw', 'Usuń', 'Zapisz posiłek'):
        expect(nowy.get_by_role('button', name=nazwa)).to_have_count(0)
    expect(nowy.locator('main')).to_contain_text('Widzisz te dane za zgodą zawodnika')
    foto(nowy, 'zywienie-trener')
    # Szukanie w dotychczasowej kuchni także działa.
    a2.get_by_text('Produkty, przepisy i cel').click()
    a2.get_by_label('Szukaj').fill('owsiank')
    expect(a2.locator('main')).to_contain_text('Owsianka z bananem i masłem orzechowym')

def swieze_karty(*nazwy):
    # Dzień zaczyna się od nowego wejścia. Dawne karty tych samych kont zamykamy, a ich spodziewane 401 nie jest błędem.
    for c in list(browser.contexts):
        c.close()
    bledy[:] = [b for b in bledy if not b.startswith('401 ')]
    return [konto(n, s) for n, s in nazwy]

def caly_dzien_zawodnika(tr, a):
    a, = swieze_karty(('Zawodnik 02', 360))
    nasluch(a)
    glowny = a.locator('main')
    klik(a, 'Całe menu')
    for grupa in ('Na dziś', 'Plan i trening', 'Wyniki', 'Zdrowie i jedzenie', 'Ludzie'):
        expect(a.locator('.sig-grupa').get_by_text(grupa, exact=True)).to_be_visible()
    foto(a, 'dzien-zawodnika-menu')
    # Rano: co dziś w planie i kim jestem dla trenera.
    klik(a, 'Mój dzień')
    expect(glowny).to_contain_text('Dziś')
    do_tygodnia(a)
    klik(a, 'Profil sportowy')
    a.get_by_text('Wypełnij profil', exact=True).click()
    a.get_by_label('Mój cel').select_option('Poprawa wyniku')
    a.get_by_label('Główny dystans').select_option('10 km')
    a.get_by_label('Biegam od roku').fill('2019')
    a.get_by_label('Cel własnymi słowami').fill('Złamać 50 minut')
    for d in ('Wt', 'Czw', 'Sob'):
        a.get_by_label(d, exact=True).check()
    a.get_by_label('Dzień długiego biegu').select_option('Ndz')
    klik(a, 'Zapisz profil sportowy')
    expect(a.locator('body')).to_contain_text('musi być jednym z dni')
    a.get_by_label('Dzień długiego biegu').select_option('Sob')
    klik(a, 'Zapisz profil sportowy')
    expect(a.locator('[data-profil-sportowy="od zawodnika"]')).to_contain_text('Długi bieg · Sob')
    foto(a, 'profil-sportowy')
    # Powrót prowadzi tam, skąd się przyszło.
    klik(a, 'Starty')
    klik(a, 'Wróć · Profil sportowy')
    expect(a.locator('h1')).to_have_text('Profil sportowy')
    expect(a.get_by_role('button', name='Wróć · Profil sportowy')).to_have_count(0)
    klik(a, 'Wróć do tygodnia')
    # Po treningu: bieg, ocena i ból pokazany trenerowi za osobnym zakresem.
    a.get_by_text('Dodaj bieg ręcznie', exact=True).click()
    a.get_by_label('Data biegu').fill((dzis - timedelta(days=1)).isoformat())
    a.get_by_label('Start biegu').fill('18:10')
    a.get_by_label('Dystans biegu (km)').fill('10')
    a.get_by_label('Czas (minuty)').fill('61')
    klik(a, 'Sprawdź bieg')
    expect(glowny).to_contain_text('10 km · 1:01:00 · 6:06 min/km')
    klik(a, 'Zapisz bieg ręczny')
    klik(a, 'Ból i dyskomfort')
    expect(glowny).to_contain_text('Niczego nie rozpoznaje i nie doradza leczenia')
    expect(glowny).to_contain_text('Trener tego nie zobaczy')
    w = polecenie(a, 'genesis', {'typ': 'udziel', 'odbiorca': 'demo', 'zakresy': ['bol'], 'klucz': 'bol-w-probie'})
    assert w['s'] == 200, w
    a, = swieze_karty(('Zawodnik 02', 360))
    glowny = a.locator('main')
    klik(a, 'Ból i dyskomfort')
    a.get_by_text('Zgłoś ból lub dyskomfort', exact=True).click()
    a.get_by_label('Miejsce').select_option('Kolano')
    a.get_by_label('Strona ciała').select_option('lewa')
    a.get_by_label('Opis (opcjonalny)').fill('Od <b>zbiegu</b>, przy schodach')
    a.get_by_label('Pokaż to zgłoszenie trenerowi').check()
    klik(a, 'Zapisz zgłoszenie')
    z = a.locator('[data-zgloszenie="Kolano"]')
    expect(z).to_contain_text('Od <b>zbiegu</b>, przy schodach')
    expect(z).to_contain_text('Pokazane trenerowi, jeszcze nieprzeczytane')
    foto(a, 'bol-zawodnik')
    # Wieczorem: porównanie ze znajomą. Najpierw nic nie widać, bo nikt niczego nie włączył.
    klik(a, 'Wróć do tygodnia')
    klik(a, 'Porównywarka')
    expect(glowny).to_contain_text('Włącz co najmniej jedną kategorię')
    a.get_by_label('Kilometry, liczba biegów i najdłuższy bieg').check()
    a.get_by_label('Rekordy na 5 km').check()
    klik(a, 'Zapisz wybór')
    expect(glowny).to_contain_text('Żaden znajomy nie włączył jeszcze tych samych kategorii.')
    b = konto('Studio • trzy role', 390)
    b.get_by_label('Kontekst').select_option(label='BiegaMy Studio / Zawodnik')
    gotowe(b)
    klik(b, 'Całe menu')
    klik(b, 'Porównywarka')
    b.get_by_label('Kilometry, liczba biegów i najdłuższy bieg').check()
    klik(b, 'Zapisz wybór')
    klik(a, 'Odśwież widok')
    klik(a, 'Porównaj · Ela')
    expect(a.locator('[data-miara="Ten rok"]')).to_contain_text('Ela')
    expect(a.locator('[data-miara^="Rekord"]')).to_have_count(0)
    foto(a, 'porownywarka')
    b.get_by_label('Kilometry, liczba biegów i najdłuższy bieg').uncheck()
    klik(b, 'Zapisz wybór')
    klik(a, 'Odśwież widok')
    expect(a.get_by_role('button', name='Porównaj · Ela')).to_have_count(0)
    # Wszystko zostaje po ponownym wejściu.
    tydzien(a, 'Zawodnik 02')
    klik(a, 'Forma i analiza')
    expect(a.locator('[data-rekordy]')).to_contain_text('1:01:00')
    klik(a, 'Wróć do tygodnia')
    klik(a, 'Profil sportowy')
    expect(a.locator('[data-profil-sportowy="od zawodnika"]')).to_contain_text('Złamać 50 minut')

def caly_dzien_trenera(tr, a):
    tr, a = swieze_karty(('Studio • trzy role', 390), ('Zawodnik 02', 360))
    glowny = tr.locator('main')
    # Rano: skrót na starcie i pełny przegląd.
    expect(tr.locator('[data-przeglad="skrót"]')).to_contain_text('wczoraj')
    foto(tr, 'dzien-trenera-start')
    klik(tr, 'Poranny przegląd')
    for nazwa in ('Wymagają uwagi', 'Dziś w planie', 'Wczoraj', 'Starty w najbliższych 14 dniach'):
        expect(tr.locator('[data-przeglad="' + nazwa + '"]')).to_be_visible()
    # Przegląd nie mówi o bólu ani innych danych o zdrowiu.
    expect(glowny).not_to_contain_text('Kolano')
    expect(glowny).not_to_contain_text('zgłoszony ból')
    foto(tr, 'poranny-przeglad')
    klik(tr, 'Wróć do planowania')
    klik(tr, 'Zgłoszenia bólu · 1')
    klik(tr, 'Zgłoszenia · Zawodnik 02')
    z = tr.locator('[data-zgloszenie="Kolano"]')
    expect(z).to_contain_text('Kolano · strona lewa')
    expect(z).to_contain_text('Od <b>zbiegu</b>, przy schodach')
    expect(glowny).to_contain_text('a nie rozpoznanie')
    foto(tr, 'bol-trener')
    klik(tr, 'Przeczytane · Kolano')
    klik(tr, 'Wróć · Zgłoszenia bólu')
    expect(tr.locator('[data-osoba="Zawodnik 02"]')).to_contain_text('przeczytane')
    klik(tr, 'Wróć do planowania')
    # W ciągu dnia: zespół, profil osoby, plan, porównanie i rozmowa.
    klik(tr, 'Zespół')
    klik(tr, 'Profil sportowy · Zawodnik 02')
    expect(glowny).to_contain_text('Złamać 50 minut')
    expect(tr.get_by_text('Zmień profil', exact=True)).to_have_count(0)
    foto(tr, 'profil-sportowy-trener')
    klik(tr, 'Forma i analiza')
    klik(tr, 'Wróć · Profil sportowy')
    klik(tr, 'Wróć · Zespół')
    expect(tr.locator('h1')).to_have_text('Zespół')
    klik(tr, 'Wróć do planowania')
    klik(tr, 'Porównanie zawodników')
    osoby = tr.locator('fieldset input')
    assert osoby.count() >= 2, 'do porównania potrzeba dwóch osób'
    klik(tr, 'Porównaj wybrane')
    expect(tr.locator('body')).to_contain_text('Wybierz od 2 do 6 osób.')
    osoby.nth(0).check()
    osoby.nth(1).check()
    klik(tr, 'Porównaj wybrane')
    expect(tr.locator('[data-miara="Ten tydzień"]')).to_be_visible()
    expect(tr.locator('[data-miara="Rekord · 10 km"]')).to_be_visible()
    foto(tr, 'porownanie-zawodnikow')
    klik(tr, 'Wróć do planowania')
    klik(tr, 'Zawodnik 02')
    klik(tr, 'Kalendarz treningowy')
    klik(tr, 'Wróć do planowania')
    klik(tr, 'Dziennik treningów')
    expect(glowny).to_contain_text('10 km · 1:01:00')
    klik(tr, 'Wróć do planowania')
    # Wieczorem zawodnik widzi, że trener przeczytał zgłoszenie. Kończy je i odbiera trenerowi dostęp.
    klik(a, 'Ból i dyskomfort')
    k = a.locator('[data-zgloszenie="Kolano"]')
    expect(k).to_contain_text('Trener przeczytał')
    k.get_by_text('Zmień albo zakończ', exact=True).click()
    k.get_by_label('Teraz').select_option('ustąpił')
    k.get_by_label('Pokaż to zgłoszenie trenerowi').uncheck()
    klik(a, 'Zapisz zmianę zgłoszenia')
    expect(k).to_contain_text('Widzisz tylko Ty')
    tydzien(tr, 'Studio • trzy role')
    expect(tr.get_by_role('button', name='Zgłoszenia bólu')).to_have_count(0)
    # Zgłoszenie z drugiego telefonu pokazuje się na otwartym pulpicie samo, najpóźniej po minucie, i tak samo znika (RC14-B).
    k.get_by_text('Zmień albo zakończ', exact=True).click()
    k.get_by_label('Pokaż to zgłoszenie trenerowi').check()
    klik(a, 'Zapisz zmianę zgłoszenia')
    expect(tr.get_by_role('button', name='Zgłoszenia bólu')).to_have_count(1, timeout=60000)
    expect(tr.locator('h1')).to_have_text('Planowanie')
    k.get_by_text('Zmień albo zakończ', exact=True).click()
    k.get_by_label('Pokaż to zgłoszenie trenerowi').uncheck()
    klik(a, 'Zapisz zmianę zgłoszenia')
    expect(tr.get_by_role('button', name='Zgłoszenia bólu')).to_have_count(0, timeout=60000)

def miejsce_po_odswiezeniu(tr, a):
    def od_nowa(p):
        p.reload()
        p.locator('.konta button').filter(has_text='Studio • trzy role').click()
        gotowe(p)
    tr, = swieze_karty(('Studio • trzy role', 390))
    klik(tr, 'Zespół')
    wybor = lambda n: tr.locator('label').filter(has_text=re.compile('^' + n)).locator('select').first
    wybor('Kolejność').select_option('nazwa')
    klik(tr, 'Pokaż grupę')
    klik(tr, 'Następny tydzień')
    okres = tr.locator('main .wiersz > b').first.inner_text()
    od_nowa(tr)
    expect(tr.locator('h1')).to_have_text('Zespół')
    expect(wybor('Kolejność')).to_have_value('nazwa')
    expect(tr.locator('main .wiersz > b').first).to_have_text(okres)
    klik(tr, 'Dziennik · Zawodnik 02')
    od_nowa(tr)
    expect(tr.locator('h1')).to_have_text('Dziennik treningów')
    expect(tr.locator('main')).to_contain_text('Zawodnik 02')
    klik(tr, 'Wróć · Zespół')
    expect(wybor('Kolejność')).to_have_value('nazwa')
    # Pulpit zostaje pulpitem, a inna osoba na tej karcie nie trafia na cudzy ekran.
    klik(tr, 'Wróć do planowania')
    od_nowa(tr)
    expect(tr.locator('h1')).to_have_text('Planowanie')
    klik(tr, 'Zespół')
    tr.reload()
    tr.locator('.konta button').filter(has_text='Zawodnik 02').click()
    gotowe(tr)
    expect(tr.locator('h1').first).not_to_have_text('Zespół')

with Popen(['node', '--no-warnings', 'proba-serwer.mjs', '--beta', '--bez-plikow'], cwd=Path(__file__).parent, stdin=PIPE, stdout=PIPE, text=True) as server:
    try:
        url = server.stdout.readline().strip()
        assert url.startswith('http://127.0.0.1:')
        server.stdout.readline()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(headless=True, executable_path=os.getenv('BM_CHROMIUM') or None)
            tr = konto('Studio • trzy role', 390)
            a = konto('Zawodnik 02', 360)
            try:
                dzis = date.fromisoformat(tr.evaluate("new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(new Date())"))
                start = dzis - timedelta(days=dzis.weekday())
                nasluch(a)
                # BM_ETAPY=zywienie uruchamia tylko wskazane etapy, które nie zależą od wcześniejszych.
                tylko = os.getenv('BM_ETAPY', '').split()
                for etap in (jeden_plan, rozmowa_pod_treningiem, prawda_na_ekranie, pelny_dziennik, tekst_nie_ginie, plan_i_wykonanie, warsztat_trenera, forma_i_analiza, samodzielnosc, komunikacja, zawody, jadlospis, zywienie, caly_dzien_zawodnika, caly_dzien_trenera, miejsce_po_odswiezeniu):
                    if tylko and etap.__name__ not in tylko:
                        continue
                    etap(tr, a)
                    assert not bledy, bledy
                    print('OK ·', etap.__name__.replace('_', ' '))
            except BaseException:
                for p in [p for c in browser.contexts for p in c.pages]:
                    print('-----', p.locator('body').inner_text()[:1500])
                print(bledy)
                raise
            finally:
                browser.close()
    finally:
        server.stdin.close()
        server.wait(timeout=20)
