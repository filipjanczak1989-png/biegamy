"""Trasa Dyrektora w prawdziwym Chromium: żywe laboratorium, jedno kliknięcie „Filip” i cały produkt po kolei. Trener, zawodnik, Wiesław,
studio, Jezioro Świetlik i Miasto Dobra. Potem każdy ekran z menu: ma się otworzyć i nie pokazywać śladów maszyny, czyli surowych dat,
ogonów po przecinku ani słów z kodu. Ludzie i treningi są zmyśleni, katalog jest tymczasowy. Żądanie poza ten komputer kończy próbę błędem.
Część 2 to ten sam tydzień na wszystkich ekranach, Moje konto, cofnięta zgoda i usunięte konto. Część 3 to jedna historia trzech osób, od
powitania do restartu serwera. Bez argumentu idą wszystkie: proba-trasy.py [1|2|3]"""
from datetime import datetime, timedelta
from pathlib import Path
from subprocess import Popen, PIPE, STDOUT
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright, expect, TimeoutError as Limit
import json, os, re, subprocess, sys, tempfile

GLOWNY = Path(__file__).resolve().parents[2]
SLADY = re.compile(r'undefined|Invalid Date|\bNaN\b|\bnull\b|\[object|(?<![\d.])\d+[.,]\d{4,}|\b20\d\d-\d\d-\d\d\b|Nie udało się dokończyć')
obce, bledy, wady = [], [], []
CZESCI = sys.argv[1:] or ['1', '2', '3']
assert set(CZESCI) <= {'1', '2', '3'}, CZESCI
teraz = datetime.now(ZoneInfo('Europe/Warsaw'))

def foto(p, nazwa):
    if os.getenv('BM_ZRZUTY'):
        p.screenshot(path=str(Path(os.environ['BM_ZRZUTY']) / ('trasa-' + nazwa + '.png')), full_page=True)

def gotowe(p):
    expect(p.locator('[aria-busy=true]')).to_have_count(0, timeout=20000)
    expect(p.locator('[inert]')).to_have_count(0, timeout=20000)

def biegnij(p, gra, metry, ile=120):
    """Bieg do podanego dystansu. Po klatce dłuższej niż 500 ms gra sama staje i czeka na człowieka. Próba naciska wtedy „Wznów”, jak on,
    i zapisuje dystans oraz powód pauzy przy każdym odczycie, żeby porażka mówiła, co stanęło (GC-12 z niezależnego odbioru)."""
    plotno, slad, wznowien, cisza, z_rzedu = gra.locator('canvas'), [], 0, 0, 0
    for i in range(ile):
        p.wait_for_timeout(500)
        try:
            m = liczba(gra.locator('#metry').inner_text())
            stan = plotno.evaluate("c => [c.dataset.pauza ?? '', Number(c.dataset.opoznienie ?? 0)]")
        except Limit:
            # Cisza ma dwa różne powody. Gdy One zamknęło World, to błąd od razu. Gdy stanął cały komputer (Windows u GitHuba bez karty graficznej zatrzymywał
            # wtedy także serwer, na 10 sekund), próba czeka, najwyżej dwie minuty z rzędu, i mówi w wyniku, ile to trwało.
            cisza, z_rzedu = cisza + 1, z_rzedu + 1
            stoi = {'ramek': p.locator('iframe[title=World]').count(), 'ekran': p.locator('main').get_attribute('data-ekran')}
            if stoi != {'ramek': 1, 'ekran': 'World'} or z_rzedu > 5:
                raise AssertionError('World przestał odpowiadać: ' + json.dumps({**stoi, 'cisza z rzędu': z_rzedu, 'One': p.locator('body').inner_text()[:300], 'slad': slad[-20:]}, ensure_ascii=False)) from None
            continue
        z_rzedu = 0
        slad.append((round((i + 1) * .5, 1), m, *stan))
        if m >= metry:
            return {'metry': m, 'sekund': slad[-1][0], 'wznowien': wznowien, **({'komputer stał, limitów po 20 s': cisza} if cisza else {})}
        if stan[0] == 'klatka':
            wznowien += 1
            gra.locator('#pauza').click()
    raise AssertionError('bieg nad jeziorem stoi: ' + str(slad[-20:]))

def klik(p, nazwa):
    p.get_by_role('button', name=nazwa, exact=True).first.click()
    gotowe(p)

def sprawdz(p, nazwa):
    slad = SLADY.search(p.locator('main').inner_text())
    if slad:
        wady.append(nazwa + ': ' + slad.group(0))
    if not p.evaluate('document.documentElement.scrollWidth <= innerWidth'):
        wady.append(nazwa + ': przewijanie w poziomie')
    # Tekst, który nie mieści się w swoim polu i jest po cichu ucinany. Zależy od czcionki, a ta jest inna na Windows i na Linuksie.
    uciete = p.evaluate("""[...document.querySelectorAll('header *, nav *, main *')].filter(e=>{
      if(e.clientWidth<=1||e.clientHeight<=1||!e.innerText?.trim()||e.closest('[inert],.sig-ukryte'))return false
      const s=getComputedStyle(e)
      return s.visibility==='visible'&&(/hidden|clip/.test(s.overflowX)&&e.scrollWidth>e.clientWidth+1||/hidden|clip/.test(s.overflowY)&&e.scrollHeight>e.clientHeight+4)
    }).map(e=>e.tagName+'.'+e.className+' „'+e.innerText.trim().slice(0,40).replace(/\\s+/g,' ')+'” '+[e.scrollWidth,e.clientWidth,e.scrollHeight,e.clientHeight])""")
    if uciete:
        wady.append(nazwa + ': ucięty tekst ' + '; '.join(uciete[:4]))
    puste = p.evaluate("[...document.images].filter(i=>i.complete&&!i.naturalWidth&&i.getAttribute('src')).map(i=>i.getAttribute('src'))")
    if puste:
        wady.append(nazwa + ': brak obrazu ' + ', '.join(puste[:3]))
    foto(p, re.sub(r'[^a-z0-9]+', '-', nazwa.lower()))

def okno(b, szer=1440, wys=900):
    k = b.new_context(viewport={'width': szer, 'height': wys}, locale='pl-PL', timezone_id='Europe/Warsaw')
    def trasa(r):
        # Próbny wydawca kont stoi na tym samym komputerze, na sąsiednim porcie.
        obce.append(r.request.url)
        r.abort()
    k.route(re.compile(r'^(?!http://127\.0\.0\.1:[0-9]+/|data:|blob:)'), trasa)
    p = k.new_page()
    p.set_default_timeout(20000)
    p.on('pageerror', lambda e: bledy.append('strona ' + str(e)[:200]))
    def zadanie(r):
        if r.url.endswith('/v1') and r.method == 'POST' and (r.post_data_json or {}).get('sesja'):
            p.ostatnie = r.post_data_json
    p.on('request', zadanie)
    p.on('response', lambda r: bledy.append(str(r.status) + ' ' + r.url + ' ' + (r.request.post_data or '')[:160]) if r.status >= 400 else None)
    return p

def zrob(p, typ, q):
    # Polecenie sesją tej karty: to samo żądanie, które przed chwilą wysłał ekran, z inną treścią.
    w = p.evaluate("""async([dane,typ,q])=>{const r=await fetch('/v1',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...dane,typ,q})});return {s:r.status,j:await r.json().catch(()=>null)}}""",
        [{k: v for k, v in p.ostatnie.items() if k not in ('typ', 'q')}, typ, q])
    assert w['s'] == 200, (typ, q, w)
    return w['j']

def wejdz(p, osoba, wejscie='Wejdź'):
    p.goto(url)
    p.locator('.osoby article', has=p.get_by_role('heading', name=osoba, exact=True)).get_by_role('button', name=wejscie, exact=True).click()
    p.wait_for_selector('header select')
    gotowe(p)

def rola(p, nazwa):
    # Gdy ktoś inny zmieni zgodę albo usunie konto, każdy otwarty widok na chwilę chowa wszystko i rysuje się od nowa. Człowiek też poczekałby na listę.
    expect(p.locator('header select option').filter(has_text=re.compile(re.escape(nazwa) + r'\s*$'))).not_to_have_count(0, timeout=15000)
    w = next(o for o in p.locator('header select option').all_inner_texts() if o.strip().endswith(nazwa))
    p.select_option('header select', label=w)
    p.wait_for_timeout(300)
    gotowe(p)

from pulpit import do_pulpitu

def dzis(p):
    p.goto(url)
    p.wait_for_selector('header select')
    gotowe(p)

def liczba(t):
    return float(re.search(r'[\d\s]+(?:,\d+)?', t).group(0).replace('\xa0', '').replace(' ', '').replace(',', '.'))

def kafel(p, nazwa):
    return p.locator('.sig-plytki button, .sig-plytki > *').filter(has_text=nazwa).first.inner_text()

def menu(p, pomin):
    """Wszystkie wejścia z menu, każde od świeżej strony."""
    dzis(p)
    nazwy = p.evaluate("[...new Set([...document.querySelectorAll('.sig-nawigacja button,.sig-menu button')].map(b=>b.textContent.trim()))].filter(Boolean)")
    for n in nazwy:
        if n in pomin:
            continue
        dzis(p)
        p.evaluate("n=>[...document.querySelectorAll('.sig-nawigacja button,.sig-menu button')].find(b=>b.textContent.trim()===n).click()", n)
        gotowe(p)
        # Kalendarz i Studio rysują się we własnym oknie, reszta ma nagłówek.
        expect(p.locator('main').locator('h1, h2, iframe').first).to_be_visible()
        sprawdz(p, n)
    return nazwy

def otworz(p, nazwa):
    if not p.evaluate("n=>[...document.querySelectorAll('.sig-nawigacja button,.sig-menu button')].some(b=>b.textContent.trim()===n)", nazwa):
        if do_pulpitu(p):
            gotowe(p)
        else:
            dzis(p)
    p.evaluate("n=>[...document.querySelectorAll('.sig-nawigacja button,.sig-menu button')].find(b=>b.textContent.trim()===n).click()", nazwa)
    gotowe(p)
    return p.locator('main').inner_text()

def ten_sam_tydzien(p):
    """Tydzień jednej osoby na jej ekranach. Każda para liczb pochodzi z innego modułu i musi być taka sama."""
    dzis(p)
    km, plan = liczba(kafel(p, 'Cel tygodnia').split('\n')[1]), re.search(r'(\d+)\s*z\s*(\d+)', kafel(p, 'Plan tygodnia'), re.I).groups()
    tsb, ulica = re.search(r'([+-]?[\d,]+)\s*świeżość', kafel(p, 'Forma'), re.I).group(1), re.search(r'(\d+)% drogi', p.locator('[data-drzwi=miasto]').inner_text())
    w_dzienniku = otworz(p, 'Dziennik treningów').split('Dodaj bieg ręcznie')[0]
    dziennik = re.search(r'Bieganie\s*·\s*(\d+)\s*·\s*([\d,]+) km\s*·\s*([\d:]+)', w_dzienniku)
    # W poniedziałek i we wtorek tydzień bywa jeszcze bez biegu. Wtedy każdy ekran ma to powiedzieć tak samo.
    biegow, czas = (int(dziennik.group(1)), dziennik.group(3)) if dziennik else (0, '0:00')
    assert (liczba(dziennik.group(2)) if dziennik else 0) == km, ('dziennik', w_dzienniku[-300:], km)
    cele = re.search(r'Tydzień od [^\n]+\n+([\d,]+) km · ([\d:]+)', otworz(p, 'Cele'))
    assert (liczba(cele.group(1)), cele.group(2)) == (km, czas), ('cele', cele.groups(), km, czas)
    otworz(p, 'Plan i wykonanie')
    stany = p.evaluate("[...document.querySelectorAll('[data-jednostka]')].map(b=>b.dataset.stan).filter(s=>s!=='odpoczynek')")
    assert (str(stany.count('wykonany')), str(len(stany))) == plan, ('plan', stany, plan)
    forma = re.search(r'TSB ([+-]?[\d,]+)', otworz(p, 'Forma i analiza')).group(1)
    assert forma == tsb, ('forma', forma, tsb)
    if ulica:
        miasto = re.search(r'· (\d+)%', otworz(p, 'Miasto Dobra')).group(1)
        assert miasto == ulica.group(1), ('ulica', miasto, ulica.group(1))
    otworz(p, 'Wiesław')
    mowi = pytaj(p, 'Ile przebiegłem w tym tygodniu?')
    odpowiedz = re.search(r'masz (\d+) bieg\w*, razem ([\d,]+) km', mowi)
    assert odpowiedz and int(odpowiedz.group(1)) == biegow and abs(liczba(odpowiedz.group(2)) - km) <= .051 if biegow else 'nie masz jeszcze biegu' in mowi, ('Wiesław', mowi, biegow, km)
    return {'km': km, 'czas': czas, 'biegow': biegow, 'plan': plan}

def oczami_trenera(p, osoba, w):
    otworz(p, 'Zespół')
    karta = p.locator('section[data-osoba]').filter(has_text=osoba).first.inner_text()
    bieganie = karta.split('Bieganie')[1].split('Pozostałe')[0]
    bieg = re.search(r'wykonano · (\d+) trening\w* · ([\d,]+) km i ([\d:]+)', bieganie)
    assert ((int(bieg.group(1)), liczba(bieg.group(2)), bieg.group(3)) if bieg else (0, 0, '0:00' if 'wykonano · brak wpisów' in bieganie else None)) == (w['biegow'], w['km'], w['czas']), ('karta trenera', osoba, bieganie, w)
    assert re.search(r'Jednostki tygodnia · wykonane (\d+) z (\d+)', karta).groups() == w['plan'], (karta, w)

def konto(p, karta=None):
    # Jedno otwarcie konta, a potem rzeczywiste przejścia między zakładkami.
    # Po odwołaniu zgody i po zmianie roli nadal odczytujemy dane od nowa.
    if not p.locator('#zakladki button').count():
        link = p.get_by_role('link', name='Moje konto', exact=True)
        if not link.is_visible():
            dzis(p)
        link.click()
        p.wait_for_selector('#zakladki button')
        gotowe(p)
    if karta:
        p.locator('#zakladki button').filter(has_text=re.compile('^' + karta + '$')).click()
        gotowe(p)

def pytaj(p, tekst):
    ile = p.locator('[data-kto=czeslaw]').count()
    p.get_by_label('Pytanie do Wiesława').fill(tekst)
    p.keyboard.press('Enter')
    expect(p.locator('[data-kto=czeslaw]')).to_have_count(ile + 1)
    return p.locator('[data-kto=czeslaw]').last.inner_text()

def trasa(b):
    # 1. Jedno kliknięcie i jestem trenerem. Nie ma kodu, hasła ani wyboru konta z listy.
    p = okno(b)
    p.goto(url)
    expect(p.get_by_role('heading', name='Kim dziś jesteś?')).to_be_visible()
    foto(p, 'wejscie')
    wejdz(p, 'Filip', 'Trener')
    expect(p.locator('main h1')).to_have_text('Planowanie')
    assert liczba(kafel(p, 'Dziś trenuje').split('\n')[1]) >= 1
    uwaga = int(liczba(kafel(p, 'Wymaga uwagi').split('\n')[1]))
    assert p.locator('.sig-osoba').count() == min(6, uwaga), 'lista „Najpierw oni” zgadza się z kaflem'
    sprawdz(p, 'trener')
    p.reload()
    p.wait_for_selector('header select')
    gotowe(p)
    expect(p.locator('main h1')).to_have_text('Planowanie')
    # 2. Wiesław trenera mówi o ludziach z danych, a nie ogólnikami.
    p.locator('[data-drzwi=czeslaw]').click()
    gotowe(p)
    imiona = re.compile('Ania|Olek|Hania|Bartek|Zosia|Marta|Igor|Filip')
    assert imiona.search(pytaj(p, 'Kto wymaga uwagi?'))
    print('trener sprawdzony')

    # 3. Ten sam człowiek jako zawodnik: trening dnia, kilometry, drzwi do reszty produktu.
    rola(p, '/ Zawodnik')
    dzis(p)
    expect(p.locator('main h1')).to_have_text('Mój tydzień')
    dzien = p.locator('.sig-dzisiaj')
    trening = dzien.locator('h2').first.inner_text()
    miara = dzien.locator('.sig-miara').first.inner_text()
    assert trening.lower() != 'dzień bez planu'
    for d in ['czeslaw', 'studio', 'jezioro', 'miasto']:
        expect(p.locator('[data-drzwi=' + d + ']')).to_be_visible()
    expect(p.locator('[data-drzwi=jezioro]')).to_contain_text('Laboratorium')
    sprawdz(p, 'zawodnik')
    tydzien = liczba(kafel(p, 'Cel tygodnia').split('\n')[1])

    # 4. Wiesław: trening na dziś, ból bez diagnozy i bez zmian w planie, zwykłe dziękuję.
    p.locator('[data-drzwi=czeslaw]').click()
    gotowe(p)
    assert trening.lower() in pytaj(p, 'Co mam dziś w planie?').lower()
    bol = pytaj(p, 'Boli mnie łydka')
    assert 'lekarzowi lub fizjoterapeucie' in bol and '112' in bol, bol
    expect(p.locator('[data-propozycja]')).to_have_count(0)
    assert pytaj(p, 'Dziękuję')
    sprawdz(p, 'rozmowa')
    print('Wiesław sprawdzony')

    # 5. Zapisany bieg od razu widać na „Dziś”, w „Moim dniu” i na ulicy Miasta Dobra.
    dzis(p)
    p.locator('[data-drzwi=miasto]').click()
    gotowe(p)
    def inicjatywa():
        expect(p.locator('.bm-atlas canvas')).to_be_visible()
        p.get_by_role('button', name='Przejdź do inicjatywy', exact=True).click()
        expect(p.locator('.um')).to_be_visible()
        api_miasto = zrob(p, 'heritage', {'typ':'akcje'})
        for idx, sel, m in [(0,'.um-liczby strong',api_miasto['ulica']['metry']),(1,'.um-moje strong',api_miasto['wklad']['metry'])]:
            atlas = p.locator('.bm-metry strong').nth(idx).inner_text().split('·')[-1]
            assert round(liczba(atlas)*1000) == m, (atlas,m)
            licznik = p.locator('.um ' + sel).first.inner_text()
            assert abs(liczba(licznik)*1000-m) <= 50.0001, (licznik,m)
    inicjatywa()
    miasto = p.locator('.um')
    expect(miasto).to_be_visible()
    suma, moje = liczba(miasto.locator('.um-liczby strong').first.inner_text()), liczba(miasto.locator('.um-moje strong').inner_text())
    domow = miasto.locator('.um-dom:not(.um-plac)').count()
    sprawdz(p, 'miasto przed biegiem')
    dzis(p)
    dystans, po_polnocy = 8.5, teraz.hour * 60 + teraz.minute < 70
    if 'km' in miara.lower() and p.get_by_role('button', name='Wpisz wykonanie', exact=True).count():
        dystans = liczba(miara)
        klik(p, 'Wpisz wykonanie')
        f = p.locator('.importy > .reczny')
        expect(f).to_have_attribute('open', '')
        assert liczba(f.locator('[data-pole=dystans]').input_value().replace('.', ',')) == dystans, 'dystans jest z planu'
        expect(f.locator('input[data-pl=time]')).to_be_focused()
    else:
        p.locator('.importy > .reczny > summary').click()
        f = p.locator('.importy > .reczny')
        f.locator('[data-pole=dystans]').fill(str(dystans))
    start = teraz - timedelta(minutes=65)
    f.locator('input[type=date]').fill(start.strftime('%Y-%m-%d'))
    f.locator('input[type=time]').fill(start.strftime('%H:%M'))
    f.get_by_label('Czas (minuty)').fill('40')
    klik(p, 'Sprawdź bieg')
    klik(p, 'Zapisz bieg ręczny')
    if p.get_by_role('button', name='To osobny trening, zapisz go').count():
        klik(p, 'To osobny trening, zapisz go')
    expect(p.locator('[role=status]').first).to_have_text('Zapisano ręczny wpis biegu.')
    if not (po_polnocy and start.weekday() == 6):
        po = liczba(kafel(p, 'Cel tygodnia').split('\n')[1])
        assert abs(po - tydzien - dystans) < .02, (tydzien, dystans, po)
        p.evaluate("[...document.querySelectorAll('.sig-menu button')].find(b=>b.textContent.trim()==='Mój dzień').click()")
        gotowe(p)
        km = re.search(r'([\d,]+) z [\d,]+ km', p.locator('main').inner_text())
        assert km and abs(liczba(km.group(1)) - po) < .02, '„Mój dzień” i „Dziś” mają te same kilometry'
    dzis(p)
    if not po_polnocy and 'km' in miara.lower():
        expect(p.locator('.sig-zrobione').first).to_contain_text('Zrobione')
    p.locator('[data-drzwi=miasto]').click()
    gotowe(p)
    inicjatywa()
    assert abs(liczba(miasto.locator('.um-moje strong').inner_text()) - moje - dystans) < .11, 'mój wkład rośnie o ten bieg'
    assert abs(liczba(miasto.locator('.um-liczby strong').first.inner_text()) - suma - dystans) < .11, 'suma ulicy rośnie o ten bieg'
    assert miasto.locator('.um-dom:not(.um-plac)').count() >= domow
    foto(p, 'miasto-po-biegu')
    print('bieg zapisany, ulica rośnie · miejsc', domow, 'i', miasto.locator('.um-dom:not(.um-plac)').count())

    # 6. Studio.
    dzis(p)
    p.locator('[data-drzwi=studio]').click()
    gotowe(p)
    expect(p.locator('main')).to_contain_text('Pokaż mój kod')
    sprawdz(p, 'moje studio')

    # 7. Jezioro Świetlik: jeden dotyk i biegnę. Metry są wirtualne, więc dziennik i ulica stoją.
    # To, jak Wiesław ma mówić, obowiązuje także tutaj: kto woli krótko, słyszy go co minutę, dopóki sam nie wybierze inaczej.
    otworz(p, 'Wiesław')
    assert 'Krótko i na temat' in pytaj(p, 'Odpowiadaj krótko')
    dzis(p)
    p.locator('[data-drzwi=jezioro]').click()
    gra = p.frame_locator('iframe[title=World]')
    gra.locator('#start:not([disabled])').wait_for(timeout=90000)
    expect(gra.locator('#czestosc')).to_have_value('60')
    pasek = gra.locator('#start').bounding_box()
    assert pasek['y'] + pasek['height'] <= 900, 'przycisk startu widać bez przewijania'
    gra.locator('#start').click()
    print('jezioro', biegnij(p, gra, 5))
    foto(p, 'jezioro')
    dzis(p)
    assert abs(liczba(kafel(p, 'Cel tygodnia').split('\n')[1]) - (po if not (po_polnocy and start.weekday() == 6) else tydzien)) < .02, 'gra nie dokłada kilometrów'
    print('studio i jezioro sprawdzone')

    # 9. Każdy ekran zawodnika i trenera z menu.
    ile = len(menu(p, {'Tydzień', 'Całe menu'}))
    rola(p, '/ Trener')
    ile += len(menu(p, {'Planowanie', 'Całe menu'}))
    rola(p, '/ Właściciel')
    dzis(p)
    sprawdz(p, 'właściciel')
    assert ile >= 30, ('menu jest krótsze niż produkt', ile)
    print('ekranów z menu', ile)

    # 10. Ela nie ma trenera i jeszcze nie biega dla ulicy. Dołącza sama i sama się wycofuje. Cudzego wkładu nie widzi nikt.
    e = okno(b, 390, 844)
    wejdz(e, 'Ela Kalina')
    sprawdz(e, 'ela na telefonie')
    e.locator('[data-drzwi=miasto]').click()
    gotowe(e)
    expect(e.locator('.um')).to_contain_text('7')
    assert not imiona.search(e.locator('.um').inner_text()), 'na ulicy nie ma nazwisk'
    e.locator('.um-zgoda input').check()
    klik(e, 'Biegnę dla tej ulicy')
    expect(e.locator('.um-moje')).to_be_visible()
    sprawdz(e, 'ela na ulicy')
    klik(e, 'Wycofaj mój udział')
    expect(e.locator('.um-moje')).to_have_count(0)
    expect(e.locator('.um-zgoda input')).not_to_be_checked()
    # Dzień bez biegu: „Wpisz wykonanie” otwiera formularz treningu, wypełniony tym, co jest w planie.
    dzis(e)
    plan = zrob(e, 'tydzienPlanu', {})
    zrob(e, 'wlasnyTrening', {'id': None, 'wersja': plan['wersje']['wlasny'], 'data': plan['dzis'], 'typ': 'Trening siłowy', 'metry': None, 'minuty': 40})
    dzis(e)
    klik(e, 'Wpisz wykonanie')
    sila = e.locator('[data-wpis=inny]')
    expect(sila).to_have_attribute('open', '')
    expect(sila.locator('[data-pole=minuty]')).to_be_focused()
    assert [sila.locator('select').input_value(), sila.locator('[data-pole=minuty]').input_value()] == ['Trening siłowy', '40'], 'rodzaj i czas są z planu'
    klik(e, 'Zapisz trening')
    dzis(e)
    expect(e.locator('.sig-zrobione')).to_contain_text('Zrobione · 40:00')
    # 11. Telefon: te same drzwi mieszczą się na ekranie.
    m = okno(b, 390, 844)
    wejdz(m, 'Filip', 'Zawodnik')
    sprawdz(m, 'filip na telefonie')
    m.locator('[data-drzwi=miasto]').click()
    gotowe(m)
    sprawdz(m, 'miasto na telefonie')

def tydzien_i_konto(b):
    """Druga część trasy: ten sam tydzień na wszystkich ekranach, a potem Moje konto, cofnięta zgoda i usunięte konto."""
    p = okno(b)
    wejdz(p, 'Filip', 'Zawodnik')
    # 1. Jeden tydzień, wiele ekranów: dziennik, cele, plan, forma, ulica, Wiesław i karta u trenera mówią to samo.
    tydzien_filipa = ten_sam_tydzien(p)
    a = okno(b)
    wejdz(a, 'Ania Jarzębina')
    tydzien_ani = ten_sam_tydzien(a)
    a.context.close()
    rola(p, '/ Trener')
    oczami_trenera(p, 'Filip', tydzien_filipa)
    oczami_trenera(p, 'Ania Jarzębina', tydzien_ani)
    print('tydzień zgodny na wszystkich ekranach', tydzien_filipa, tydzien_ani)

    # 2. Moje konto: każda karta, a potem cofnięcie zgody. Trener traci treningi Ani od razu, ona nie traci niczego.
    a = okno(b)
    wejdz(a, 'Ania Jarzębina')
    konto(a)
    for karta in a.locator('#zakladki button').all_inner_texts():
        konto(a, karta)
        sprawdz(a, 'moje konto ' + karta)
    konto(a, 'Zgody')
    przed = len(bledy)
    klik(a, 'Cofnij: Treningi i raporty')
    expect(a.locator('#komunikat')).to_have_text('Cofnięto zgodę.')
    tr = okno(b)
    wejdz(tr, 'Filip', 'Trener')
    otworz(tr, 'Zespół')
    karta = tr.locator('section[data-osoba]').filter(has_text='Ania Jarzębina').inner_text()
    assert 'Brak zgody na treningi' in karta and 'wykonano' not in karta and ' km' not in karta, karta
    assert ten_sam_tydzien(a) == tydzien_ani, 'własny tydzień Ani po cofnięciu zgody'
    print('zgoda cofnięta, tydzień Ani bez zmian')

    # 3. Ela usuwa konto. Znika z wejścia i ze studia, a tydzień Filipa zostaje taki, jaki był.
    e = okno(b, 390, 844)
    wejdz(e, 'Ela Kalina')
    konto(e, 'Moje dane')
    e.get_by_label('Wpisz USUŃ KONTO').fill('USUŃ KONTO')
    klik(e, 'Usuń konto na zawsze')
    expect(e.get_by_role('heading', name='Kim dziś jesteś?')).to_be_visible()
    expect(e.get_by_role('heading', name='Ela Kalina', exact=True)).to_have_count(0)
    expect(e.locator('.osoby article')).to_have_count(7)
    rola(p, '/ Właściciel')
    dzis(p)
    p.locator('[data-drzwi=studio]').click()
    gotowe(p)
    p.locator('.studio-menu button').filter(has_text=re.compile('^Klienci$')).click()
    gotowe(p)
    klienci = p.locator('main').inner_text()
    assert 'Piotr Olcha' in klienci and 'Ela Kalina' not in klienci, klienci[:600]
    rola(p, '/ Zawodnik')
    assert ten_sam_tydzien(p) == tydzien_filipa, 'tydzień Filipa po usunięciu konta Eli'
    # Zmiana zgody i usunięcie konta zamykają otwarte sesje (401 przy następnym pytaniu), a Pulpit pyta o plan także przy Ani i słyszy odmowę.
    spodziewane = re.compile(r'^401 \S+ \{"typ":"kontekst"|^403 \S+ \{"typ":"tydzienPlanu","q":\{"cel":"ania"')
    bledy[przed:] = [x for x in bledy[przed:] if not spodziewane.search(x)]
    print('konto Eli usunięte, reszta bez zmian')

    # 4. Ania opuszcza studio i wraca. Pierwsze kliknięcie tylko mówi, co się stanie. Bez roli trafia na swoje konto, gdzie przyjmie zaproszenie, a jej dziennik czeka.
    przed = len(bledy)
    dzis(a)
    forma_ani = kafel(a, 'Forma')
    konto(a, 'Organizacja')
    klik(a, 'Opuść organizację')
    expect(a.locator('.pewny p')).to_contain_text('Wrócisz tylko z nowym zaproszeniem.')
    klik(a, 'Zostaw bez zmian')
    expect(a.locator('#kto')).to_contain_text('BiegaMy Studio')
    klik(a, 'Opuść organizację')
    klik(a, 'Tak, opuszczam')
    expect(a.locator('#komunikat')).to_have_text('Opuszczono organizację.')
    w = okno(b)
    w.goto(url)
    w.locator('.osoby article', has=w.get_by_role('heading', name='Ania Jarzębina', exact=True)).get_by_role('button', name='Wejdź', exact=True).click()
    expect(w.locator('#komunikat')).to_have_text('Nie masz już tej roli. Wróci, gdy przyjmiesz nowe zaproszenie.')
    expect(w.locator('#widok')).to_contain_text('Nie masz jeszcze żadnej roli.')
    dzis(p)
    rola(p, '/ Właściciel')
    konto(p, 'Zaproszenia organizacji')
    p.get_by_label('Identyfikator konta').fill('ania')
    p.get_by_label('Rola w organizacji').select_option('zawodnik')
    klik(p, 'Wyślij zaproszenie')
    expect(p.locator('#komunikat')).to_have_text('Wysłano zaproszenie.')
    w.locator('#zakladki button', has_text='Zaproszenia').click()
    klik(w, 'Przyjmij')
    expect(w.locator('#komunikat')).to_have_text('Dołączono do BiegaMy Studio.')
    klik(w, 'Otwórz One')
    w.wait_for_selector('header select')
    gotowe(w)
    # Współpraca z trenerem się skończyła, więc planu nie ma. Zostaje wszystko, co jest jej: dziennik, cel, start i rodzaje biegów, z których liczy się forma.
    assert liczba(kafel(w, 'Cel tygodnia').split('\n')[1]) == tydzien_ani['km'], 'dziennik Ani po powrocie do studia'
    assert 'brak treningów w planie' in kafel(w, 'Plan tygodnia'), kafel(w, 'Plan tygodnia')
    assert kafel(w, 'Forma') == forma_ani, (forma_ani, kafel(w, 'Forma'))
    bledy[przed:] = [x for x in bledy[przed:] if not re.search(r'"typ":"wejdz"|"typ":"kontekst"', x)]
    print('Ania opuściła studio i wróciła z zaproszeniem, dziennik ten sam')

def zajecia(p):
    dzis(p)
    p.locator('[data-drzwi=studio]').click()
    gotowe(p)
    p.locator('.studio-menu button').filter(has_text=re.compile('^Zajęcia$')).click()
    gotowe(p)

def zgub(p, typ):
    """Serwer wykonuje polecenie, ale jego odpowiedź nie wraca. Tak wygląda przerwa w sieci w najgorszej chwili."""
    zgubione = []
    def trasa(r):
        q = r.request.post_data_json or {}
        if r.request.method == 'POST' and not zgubione and q.get('typ') == typ:
            zgubione.append(r.fetch().status)
            return r.abort()
        return r.fallback()
    p.route('**/v1', trasa)
    return zgubione

def plan_osoby(p, **q):
    """Zaplanowane i wykonane jednostki z tego i następnego tygodnia."""
    dalej = str((teraz + timedelta(days=7)).date())
    return sorted((j for od in ({}, {'od': dalej}) for j in zrob(p, 'tydzienPlanu', {**q, **od})['jednostki']), key=lambda j: j['data'])

def stan_calosci(a, t, r, zajecia_id):
    """Wszystko, co historia zapisała, oczami trzech osób. Po restarcie ma być co do znaku takie samo."""
    osoba = {k: zrob(a, k, {}) for k in ('historiaGry', 'treningi', 'mojKalendarz')}
    return {**osoba, 'plan': plan_osoby(a), 'plan u trenera': plan_osoby(t, cel='ania'), 'dziennik u trenera': zrob(t, 'treningi', {'cel': 'ania'}),
        'zajęcia w recepcji': next(z for z in zrob(r, 'studio', {})['zajecia'] if z['id'] == zajecia_id)['lista'],
        'zajęcia u trenera': [w for w in zrob(t, 'mojKalendarz', {'od': str((teraz + timedelta(days=7)).date())})['wpisy'] if w['id'] == zajecia_id]}

def historia(b, serwer):
    """Jeden produkt, jedna historia: osiemnaście kroków z listy Dyrektora. Ania, jej trener Filip i Rita z recepcji. To, co zrobi jedna osoba,
    następna zastaje na swoim ekranie. Po drodze trzy razy ginie odpowiedź serwera, a na końcu serwer pada bez pożegnania."""
    krok = lambda nr, *t: print(nr + '.', *t, flush=True)
    # 1 i 2. Centrum II czyta manifest wydania i otwiera One tym samym poleceniem, co ta próba.
    m = subprocess.run(['node', '--no-warnings', 'one/convergence/manifest.mjs', '--json'], cwd=GLOWNY, capture_output=True, text=True, encoding='utf-8')
    assert m.returncode == 0 and json.loads(m.stdout), m.stderr[:400]
    krok('1-2', 'wydanie opisane, One otwarte')

    # 3 i 4. Jedno kliknięcie i Ania jest u siebie. Wiesław jest na miejscu i mówi, co dziś ważne.
    a = okno(b)
    wejdz(a, 'Ania Jarzębina')
    expect(a.locator('main h1').first).to_have_text('Mój tydzień')
    witaj = a.locator('.s4-brief')
    # Postać stoi w odprawie tylko u osoby, która ją wybrała. Treść ma być zawsze.
    expect(witaj.locator('p').first).not_to_have_text('Sprawdzam plan…')
    witaj.locator('summary').click()
    odprawa = witaj.inner_text()
    foto(a, 'historia-powitanie')

    # 5 i 6. Plan dnia na ekranie, w planie i w rozmowie to ten sam plan.
    dzisiejsze = [j for j in plan_osoby(a) if j['data'] == str(teraz.date()) and j['stan'] != 'odpoczynek']
    km_przed = liczba(kafel(a, 'Cel tygodnia').split('\n')[1])
    otworz(a, 'Wiesław')
    odp = pytaj(a, 'Co mam dziś w planie?')
    for j in dzisiejsze:
        assert j['typ'].lower() in odp.lower() and j['typ'].lower() in odprawa.lower(), (j, odprawa, odp)
    assert dzisiejsze or 'nie masz' in odp.lower() or 'odpocz' in odp.lower(), odp
    wpis, ostatni = zrob(a, 'treningi', {})['wpisy'][0], pytaj(a, 'Przeanalizuj mój ostatni trening')
    minuty, sekundy = divmod(round(wpis['czas']), 60)
    assert (f'{minuty // 60}:{minuty % 60:02d}:{sekundy:02d}' if minuty >= 60 else f'{minuty}:{sekundy:02d}') in ostatni, (wpis, ostatni)
    krok('3-6', 'powitanie, plan dnia i pytanie o trening ·', ', '.join(j['typ'] for j in dzisiejsze) or 'dzień bez treningu')

    # 7 i 8. World: cały odcinek, 800 m do mety.
    gier = zrob(a, 'historiaGry', {})
    dzis(a)
    a.locator('[data-drzwi=jezioro]').click()
    gra = a.frame_locator('iframe[title=World]')
    gra.locator('#start:not([disabled])').wait_for(timeout=90000)
    gra.locator('#konfiguracja > summary').click()
    gra.locator('#naped').select_option('klawisze')
    gra.locator('#start').click()
    gra.locator('[data-akcja=bieg]').click(delay=60)
    # Klawisz „+” podnosi cel do 22 km/h, więc odcinek trwa dwie minuty, a nie cztery.
    for _ in range(12):
        a.keyboard.press('+')
    przebieg = biegnij(a, gra, 800, 720)
    expect(gra.locator('#kartka')).to_contain_text('Meta', timeout=20000)
    punkty = int(liczba(re.search(r'([\d\s]+) pkt', gra.locator('#info').inner_text()).group(1)))
    foto(a, 'historia-meta')
    krok('7-8', 'World, cały odcinek ·', przebieg, '·', punkty, 'pkt')

    # 9 i 10. Powrót przyciskiem One. Karta mówi, że to wynik gry.
    a.get_by_role('button', name=re.compile('^Wróć')).first.click()
    gotowe(a)
    karta = a.locator('.s4-powrot')
    expect(karta).to_contain_text('wynik z gry')
    assert '800 m wirtualnie' in karta.inner_text() and str(punkty) + ' pkt' in karta.inner_text(), karta.inner_text()
    foto(a, 'historia-powrot')
    # 11. Wiesław komentuje te same liczby.
    otworz(a, 'Wiesław')
    o_grze = pytaj(a, 'Jak mi poszło w World?')
    assert '800 m wirtualnie' in o_grze and str(punkty) in o_grze and 'dziennika' in o_grze, (punkty, o_grze)
    # 12. Historia World urosła o ten jeden wynik, a prawdziwe kilometry stoją w miejscu.
    teraz_gier = zrob(a, 'historiaGry', {})
    assert teraz_gier[-1]['metry'] == 800 and teraz_gier[-1]['punkty'] == punkty and teraz_gier != gier, teraz_gier[-3:]
    dzis(a)
    assert abs(liczba(kafel(a, 'Cel tygodnia').split('\n')[1]) - km_przed) < .02, 'gra nie dokłada kilometrów'
    krok('9-12', 'wynik gry wrócił do One, Wiesław mówi te same liczby, dziennik ich nie liczy')

    # 10 i 12 na prawdziwym treningu. Odpowiedź na zapis ginie: formularz zostaje, a drugi zapis tego samego biegu nie robi drugiego wpisu.
    start = teraz.replace(second=0, microsecond=0) - timedelta(minutes=95)
    inny_tydzien = start.date().isocalendar()[:2] != teraz.date().isocalendar()[:2]
    dziennik = zrob(a, 'treningi', {})
    wpisow = dziennik['ile']
    # Rano Ania bywa już po swoim biegu. Ten wpisany zaczyna się wtedy po nim, więc trwają naraz i One najpierw pyta, czy to ten sam trening.
    biegi = [(w['utc'] / 1000, w['utc'] / 1000 + w['czas']) for w in dziennik['wpisy'] if w.get('utc')]
    if max((p for p, _ in biegi), default=0) >= start.timestamp() - 120:
        start = datetime.fromtimestamp(max(p for p, _ in biegi) // 60 * 60, ZoneInfo('Europe/Warsaw')) + timedelta(minutes=5)
    naraz = any(p < start.timestamp() + 34 * 60 and start.timestamp() < k for p, k in biegi)
    a.locator('.importy > .reczny > summary').click()
    f = a.locator('.importy > .reczny')
    f.locator('[data-pole=dystans]').fill('6.2')
    f.locator('input[type=date]').fill(start.strftime('%Y-%m-%d'))
    f.locator('input[type=time]').fill(start.strftime('%H:%M'))
    f.get_by_label('Czas (minuty)').fill('34')
    # Bieg spoza planu dostaje rodzaj od razu. Inaczej forma zniknęłaby z ekranu do czasu uzupełnienia dziennika.
    f.locator('[data-pole=rodzaj]').select_option('Spokojny')
    klik(a, 'Sprawdź bieg')
    zapisz, osobny = 'Zapisz bieg ręczny', 'To osobny trening, zapisz go'
    if naraz:
        klik(a, zapisz)
        expect(a.get_by_role('button', name=osobny)).to_be_visible()
        assert zrob(a, 'treningi', {})['ile'] == wpisow, 'samo pytanie niczego nie zapisuje'
        # Odmowa z tym pytaniem nie jest błędem. Każda inna nim zostaje.
        assert len(bledy) == 1 and bledy[0].startswith('409') and '"zapiszReczny"' in bledy[0], bledy
        bledy.clear()
        zapisz = osobny
    zgubione = zgub(a, 'zapiszReczny')
    klik(a, zapisz)
    expect(a.locator('main .pf-odzysk h1')).to_have_text('Zapis niepotwierdzony')
    expect(a.locator('main .pf-odzysk')).to_contain_text('Nie wiem, czy zmiana dotarła')
    expect(f).to_have_count(0)
    klik(a, 'Odzyskaj formularz')
    assert zgubione == [200], zgubione
    assert f.locator('[data-pole=dystans]').input_value() == '6.2', 'wpisane dane zostają na ekranie'
    klik(a, zapisz)
    expect(a.locator('body > aside')).to_contain_text('W dzienniku jest już taki bieg. Nie wysłano kopii.')
    dziennik = zrob(a, 'treningi', {})
    assert dziennik['ile'] == wpisow + 1, 'jeden bieg to jeden wpis'
    assert [w['rodzaj'] for w in dziennik['wpisy'] if w['metry'] == 6200 and w['czas'] == 2040][:1] == ['Spokojny'], dziennik['wpisy'][:2]
    dzis(a)
    km_po = liczba(kafel(a, 'Cel tygodnia').split('\n')[1])
    if not inny_tydzien:
        assert abs(km_po - km_przed - 6.2) < .02, (km_przed, km_po)
    otworz(a, 'Wiesław')
    # O bieg, a nie o trening: w planie na dziś bywa mobilność o porze późniejszej niż ten bieg.
    analiza = pytaj(a, 'Przeanalizuj mój ostatni bieg')
    assert '6,2 km' in analiza and '34:00' in analiza and '5:29/km' in analiza, analiza
    tydzien = ten_sam_tydzien(a)
    krok('10 i 12', 'prawdziwy trening zapisany raz mimo zgubionej odpowiedzi · tydzień', tydzien['km'], 'km na każdym ekranie')

    # 13. Trener widzi ten sam trening, bo Ania mu go pokazuje.
    t = okno(b)
    # Dowód automatycznej odprawy z żądania ekranu, bez ręcznego pytania.
    def odprawa_trenera(r):
        return (r.url.endswith('/v1') and r.request.method == 'POST' and r.status == 200
                and r.request.post_data_json.get('typ') == 'czeslawStart'
                and r.request.post_data_json.get('q', {}).get('miejsce') == 'panel')
    with t.expect_response(odprawa_trenera) as odpowiedz:
        wejdz(t, 'Filip', 'Trener')
    tresc = odpowiedz.value.json()['odprawa']['czesci'][0]['tekst']
    assert tresc.strip()
    expect(t.locator('.s4-brief > div > p').first).to_have_text(tresc)
    krok('13', 'automatyczna odprawa zgodna z odpowiedzią serwera')
    oczami_trenera(t, 'Ania Jarzębina', tydzien)
    t.locator('section[data-osoba]').filter(has_text='Ania Jarzębina').first.locator('button').filter(has_text=re.compile('^Dziennik$')).first.click()
    gotowe(t)
    wpis = t.locator('main').inner_text()
    assert '6,2 km' in wpis and '34:00' in wpis, wpis[:900]
    # 14. Rozmawia o niej z Wiesławem i prosi o krótszy długi bieg. Propozycja jest o Ani i niczego jeszcze nie zmienia.
    klik(t, 'Zapytaj Wiesława o zawodnika')
    odp = pytaj(t, 'Przeanalizuj ostatni bieg')
    assert '6,2 km' in odp and '34:00' in odp, odp
    # Długi bieg, który dopiero przed nią. W niedzielę stoi w planie także dziś, a dzisiejszy bieg Ani po skróceniu planu już by go wypełnił.
    dlugi = next(j for j in plan_osoby(a) if j['typ'] == 'Długi bieg' and j['stan'] == 'zaplanowany' and j['data'] > str(teraz.date()))
    cel = 9500 if dlugi['metry'] != 9500 else 9000
    slowa = str(cel / 1000).replace('.', ',')
    slowa = slowa.removesuffix(',0')
    kiedy = datetime.fromisoformat(dlugi['data'])
    odp = pytaj(t, 'Skróć długi bieg ' + kiedy.strftime('%d.%m') + ' do ' + slowa + ' km')
    propozycja = t.locator('[data-propozycja=zmien-dystans]')
    expect(propozycja).to_have_count(1)
    expect(propozycja).to_contain_text(re.compile('Ania Jarzębina', re.I))
    expect(propozycja).to_contain_text('do ' + slowa + ' km')
    foto(t, 'historia-propozycja')
    assert next(j for j in plan_osoby(a) if j['id'] == dlugi['id'])['metry'] == dlugi['metry'], 'propozycja nie zmienia planu'
    # 15. „Zatwierdź” ze zgubioną odpowiedzią. Zmiana jest jedna i jest w planie Ani.
    wersja = lambda: zrob(a, 'tydzienPlanu', {})['wersja']
    propozycja.get_by_role('button', name='Zatwierdź', exact=True).click()
    gotowe(t)
    expect(t.locator('[data-propozycja=zmien-dystans]')).to_have_count(0)
    po = next(j for j in plan_osoby(a) if j['id'] == dlugi['id'])
    assert (po['metry'], po['data'], po['typ']) == (cel, dlugi['data'], 'Długi bieg'), po
    otworz(a, 'Wiesław')
    pytanie = 'Co mam w planie ' + str(kiedy.day) + ' ' + ('stycznia lutego marca kwietnia maja czerwca lipca sierpnia września października listopada grudnia'.split()[kiedy.month - 1]) + '?'
    odp = pytaj(a, pytanie)
    assert slowa + ' km' in odp, odp
    krok('13-15', 'trener widzi trening, zmiana zatwierdzona i jest w planie Ani:', dlugi['metry'], '->', cel, 'm')

    # 16. Ania zapisuje się na zajęcia trenera. Odpowiedź ginie, „Sprawdź teraz” pokazuje prawdę: miejsce jest i jest jedno.
    zajecia(a)
    wiersz = a.locator('.studio-lista li').filter(has_text='prowadzi Filip').filter(has=a.get_by_role('button', name='Zapisz mnie', exact=True)).first
    nazwa = wiersz.locator('b').first.inner_text()
    wolne = int(re.search(r'wolne (\d+)', wiersz.inner_text()).group(1))
    zgubione = zgub(a, 'zapiszMnie')
    wiersz.get_by_role('button', name='Zapisz mnie', exact=True).click()
    gotowe(a)
    assert zgubione == [200], zgubione
    klik(a, 'Sprawdź teraz')
    wiersz = a.locator('.studio-lista li').filter(has_text=nazwa).filter(has_text='masz miejsce')
    expect(wiersz).to_have_count(1)
    expect(wiersz).to_contain_text('wolne ' + str(wolne - 1))
    foto(a, 'historia-zapis')
    # 17. Recepcja widzi Anię na liście, trener widzi ją u siebie, Ania ma te zajęcia w kalendarzu.
    r = okno(b)
    wejdz(r, 'Rita Wrona')
    grafik = [z for z in zrob(r, 'studio', {})['zajecia'] if z.get('data') and z['nazwa'] in nazwa and z['data'] >= str(teraz.date()) and 'ania' in z['lista']]
    assert len(grafik) == 1 and grafik[0]['lista'].count('ania') == 1, grafik
    grafik = grafik[0]
    for p, kto in ((r, 'recepcja'), (t, 'trener')):
        dzis(p)
        p.locator('[data-drzwi=studio]').first.click()
        gotowe(p)
        p.locator('.studio-menu button').filter(has_text=re.compile('^Kalendarz$')).first.click()
        gotowe(p)
        if datetime.fromisoformat(grafik['data']).date().isocalendar()[:2] != teraz.date().isocalendar()[:2]:
            klik(p, 'Następny tydzień')
        p.locator('.studio-ekran button').filter(has_text=grafik['nazwa']).first.click()
        gotowe(p)
        expect(p.locator('.studio-ekran')).to_contain_text('Ania Jarzębina')
        foto(p, 'historia-lista-' + kto)
    w = {'od': grafik['data']}
    assert [x['id'] for x in zrob(a, 'mojKalendarz', w)['wpisy'] if x['id'] == grafik['id']] == [grafik['id']]
    # Kalendarz Ani pokazuje plan po zmianie i te zajęcia, bez osadzonego okna z dawnej aplikacji.
    dwa_tygodnie = otworz(a, 'Kalendarz')
    klik(a, 'Następny tydzień')
    dwa_tygodnie += a.locator('main').inner_text()
    assert grafik['nazwa'] in dwa_tygodnie and 'Zajęcia w studiu' in dwa_tygodnie and slowa + ' km' in dwa_tygodnie, dwa_tygodnie
    expect(a.locator('main iframe')).to_have_count(0)
    foto(a, 'historia-kalendarz')
    krok('16-17', 'jedno miejsce na', grafik['nazwa'], grafik['data'], '· widzi je recepcja, trener i Ania')

    # 18. Nagły koniec serwera i start na tych samych danych.
    # Forma i kalendarz liczą się na dziś. Gdy w trakcie minie północ, porównanie nic nie mówi o restarcie, więc robimy je jeszcze raz, już tego samego dnia.
    dzisiaj = lambda: datetime.now(ZoneInfo('Europe/Warsaw')).date()
    while True:
        dzien = dzisiaj()
        przed, przed_tydzien = stan_calosci(a, t, r, grafik['id']), ten_sam_tydzien(a)
        for p in (a, t, r):
            p.context.close()
        serwer.zabij()
        serwer.postaw()
        a, t, r = okno(b), okno(b), okno(b)
        wejdz(a, 'Ania Jarzębina')
        wejdz(t, 'Filip', 'Trener')
        wejdz(r, 'Rita Wrona')
        po, po_tydzien = stan_calosci(a, t, r, grafik['id']), ten_sam_tydzien(a)
        if dzisiaj() == dzien:
            break
    for k in przed:
        assert przed[k] == po[k], ('po restarcie inne: ' + k, przed[k], po[k])
    assert po_tydzien == przed_tydzien, 'tydzień po restarcie'
    otworz(a, 'Wiesław')
    expect(a.locator('main')).to_contain_text(pytanie)
    o_grze = pytaj(a, 'Jak mi poszło w World?')
    assert '800 m wirtualnie' in o_grze and str(punkty) in o_grze, o_grze
    krok('18', 'po nagłym końcu i nowym starcie wszystko jest takie samo ·', len(przed), 'zestawień')

class Serwer:
    """Żywe studio w osobnym procesie, na tym samym katalogu. zabij() to nagły koniec, jak odcięty prąd: bez pożegnania i bez zapisu w ostatniej chwili."""
    def __init__(self, katalog):
        self.katalog, self.proces = katalog, None
    def postaw(self):
        global url
        self.proces = Popen(['node', '--no-warnings', 'one/zywe/start.mjs'], cwd=GLOWNY, env={**os.environ, 'BM_ZYWE': self.katalog, 'BM_WIESLAW': '1'}, stdin=PIPE, stdout=PIPE, stderr=STDOUT, text=True, encoding='utf-8',
                            creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
        wydruk = []
        for linia in self.proces.stdout:
            wydruk.append(linia.strip())
            if linia.startswith('http://127.0.0.1:'):
                break
        adres = re.match(r'http://127\.0\.0\.1:\d+', wydruk[-1] if wydruk else '')
        assert adres, wydruk
        url = adres.group(0) + '/'
    def zabij(self):
        self.proces.kill()
        self.proces.wait(20)
    def zamknij(self):
        if self.proces.poll() is None:
            self.proces.stdin.close()
            try:
                self.proces.wait(20)
            except subprocess.TimeoutExpired:
                self.proces.kill()

# Każda część ma własne, świeże studio. Druga kończy się tym, że Ania opuszcza klub i traci plan trenera, a trzecia od tego planu zaczyna.
for czesc in CZESCI:
    with tempfile.TemporaryDirectory(prefix='one-trasa-', ignore_cleanup_errors=True) as tmp:
        serwer = Serwer(tmp)
        try:
            serwer.postaw()
            print('studio zbudowane')
            with sync_playwright() as pw:
                b = pw.chromium.launch(headless=True, executable_path=os.getenv('BM_CHROMIUM') or None, args=['--enable-unsafe-swiftshader'])
                try:
                    if czesc == '1':
                        trasa(b)
                    elif czesc == '2':
                        tydzien_i_konto(b)
                    else:
                        historia(b, serwer)
                finally:
                    b.close()
        finally:
            serwer.zamknij()
assert not obce, obce
assert not bledy, bledy
assert not wady, wady
print('Trasa Dyrektora przeszła: ' + ' oraz '.join({'1': 'trener, zawodnik, Wiesław, bieg, studio, jezioro i miasto w jednym produkcie', '2': 'jeden tydzień na wszystkich ekranach, cofnięta zgoda i usunięte konto',
    '3': 'osiemnaście kroków jednej historii od powitania do restartu serwera'}[c] for c in CZESCI))
