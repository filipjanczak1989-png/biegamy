"""Okno rozmowy z Wiesławem w prawdziwym Chromium, na telefonie 390 px. Zawodnik otwiera rozmowę z menu, z planu tygodnia, z dziennika
treningów i z profilu sportowego; trener z panelu. Propozycja Wiesława niczego nie zmienia, dopóki człowiek jej nie zatwierdzi przyciskiem.
Tylko lokalny serwer z danymi prób, bez modeli, a każde żądanie poza ten serwer kończy próbę błędem."""
import json, os, re, subprocess, urllib.request
from pathlib import Path
from subprocess import Popen, PIPE
from playwright.sync_api import sync_playwright, expect

sesje = {}

def klik(p, nazwa):
    p.get_by_role('button', name=nazwa, exact=True).first.click()
    expect(p.locator('[aria-busy=true]')).to_have_count(0, timeout=15000)
    expect(p.locator('[inert]')).to_have_count(0)

def foto(p, nazwa):
    if os.getenv('BM_ZRZUTY'):
        p.screenshot(path=str(Path(os.environ['BM_ZRZUTY']) / (nazwa + '.png')), full_page=True)
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'przewijanie w poziomie: ' + nazwa

def konto(nazwa):
    p = browser.new_page(viewport={'width': 390, 'height': 920})
    p.on('pageerror', lambda e: bledy.append(str(e)))
    p.context.on('serviceworker', lambda w: bledy.append('worker ' + w.url))
    p.on('response', lambda r: bledy.append(str(r.status) + ' ' + r.url) if r.status >= 400 else None)
    def trasa(r):
        if r.request.url.startswith(url + '/'):
            # Sesję strony próba poznaje z jej własnych żądań: potrzebuje jej tylko po to, żeby podłożyć propozycję.
            if r.request.method == 'POST' and r.request.post_data:
                s = json.loads(r.request.post_data).get('sesja')
                if s:
                    sesje[nazwa] = s
            return r.continue_()
        bledy.append(r.request.url)
        r.abort()
    p.route('**/*', trasa)
    p.set_default_timeout(9000)
    p.goto(url)
    p.locator('.konta button').filter(has_text=nazwa).click()
    expect(p.locator('[inert]')).to_have_count(0)
    return p

def one(typ, q, sesja):
    def wyslij(typ, q, rewizja):
        z = urllib.request.Request(url + '/v1', json.dumps({'typ': typ, 'q': q, 'sesja': sesja, 'rewizja': rewizja}).encode(), {'Content-Type': 'application/json', 'Origin': url})
        with urllib.request.urlopen(z) as o:
            return json.load(o)
    return wyslij(typ, q, wyslij('kontekst', {}, None)['rewizja'])

def rozmowa(p):
    return p.get_by_role('log', name='Rozmowa z Wiesławem')

def ostatnia(p):
    return rozmowa(p).locator('[data-kto=czeslaw]').last

bledy = []
with Popen(['node', '--no-warnings', 'proba-serwer.mjs'], cwd=Path(__file__).parent, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0), stdin=PIPE, stdout=PIPE, text=True) as server:
    try:
        url = server.stdout.readline().strip()
        assert url.startswith('http://127.0.0.1:')
        server.stdout.readline()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(headless=True, executable_path=os.getenv('BM_CHROMIUM') or None)
            try:
                a = konto('Zawodnik 02')
                # 1. Z menu: powitanie, podpowiedzi i odpowiedź z danych, podpisana źródłem.
                klik(a, 'Wiesław')
                expect(a.locator('main')).to_contain_text('Czego nie ma w danych, tego nie wiem.')
                expect(rozmowa(a).locator('[data-kto]')).to_have_count(0)
                # Odprawa na dzień dobry stoi nad rozmową i nie jest jej częścią.
                expect(a.locator('[data-odprawa=asystent]')).to_contain_text('Dziś nie masz treningu w planie.')
                klik(a, 'Co mam dziś w planie?')
                # Puenta jest osobnym akapitem pod odpowiedzią.
                expect(ostatnia(a).locator('[data-puenta]')).to_have_count(1)
                expect(rozmowa(a).locator('[data-kto=czlowiek]')).to_have_text('TyCo mam dziś w planie?')
                expect(ostatnia(a)).to_contain_text('Wiesław · z Twoich danych')
                pierwsza = ostatnia(a).locator('p').first.inner_text()
                assert pierwsza, 'pusta odpowiedź'
                # Własne pytanie, wysłane klawiszem Enter. Znaczniki HTML są tekstem.
                pole = a.get_by_label('Pytanie do Wiesława')
                pole.fill('Ile kilometrów w tym tygodniu? <b>pilne</b>')
                pole.press('Enter')
                expect(rozmowa(a).locator('[data-kto=czlowiek]')).to_have_count(2)
                expect(rozmowa(a).locator('[data-kto=czeslaw]')).to_have_count(2)
                expect(rozmowa(a)).to_contain_text('<b>pilne</b>')
                assert a.locator('.czeslaw b', has_text='pilne').count() == 0, 'pytanie wstawione jako HTML'
                expect(pole).to_have_value('')
                # Czego nie ma w danych, tego Wiesław nie zmyśla.
                pole.fill('Jaka będzie pogoda na maratonie w 2031 roku?')
                klik(a, 'Zapytaj')
                expect(ostatnia(a)).not_to_contain_text('2031')
                foto(a, 'czeslaw-rozmowa')
                # 2. Rozmowa z kontekstu: plan tygodnia, dziennik treningów i profil sportowy mają własne podpowiedzi, a rozmowa jest ta sama.
                for sekcja, podpowiedz, obca in [('Plan i wykonanie', 'Co mam dziś w planie?', 'Jakie mam rekordy?'), ('Dziennik treningów', 'Jak wyglądał ostatni trening?', 'Jakie mam rekordy?'),
                                                 ('Profil sportowy', 'Jakie mam rekordy?', 'Jak wyglądał ostatni trening?')]:
                    klik(a, 'Wróć')
                    klik(a, sekcja)
                    klik(a, 'Zapytaj Wiesława')
                    expect(a.get_by_role('button', name=podpowiedz, exact=True)).to_have_count(1)
                    expect(a.get_by_role('button', name=obca, exact=True)).to_have_count(0)
                    expect(rozmowa(a).locator('[data-kto=czlowiek]').first).to_have_text('TyCo mam dziś w planie?')
                    ile = rozmowa(a).locator('[data-kto=czeslaw]').count()
                    klik(a, podpowiedz)
                    expect(rozmowa(a).locator('[data-kto=czeslaw]')).to_have_count(ile + 1)
                    expect(ostatnia(a)).to_contain_text('z Twoich danych')
                    # Powrót prowadzi do miejsca, z którego człowiek przyszedł.
                    klik(a, 'Wróć · ' + sekcja)
                    expect(a.get_by_role('button', name='Zapytaj Wiesława', exact=True)).to_have_count(1)
                    klik(a, 'Zapytaj Wiesława')
                # Inteligencja sportowa: odpowiedź w częściach, ale bez ich technicznych nazw. Zastrzeżenia i dalsze liczby czekają pod „Skąd to wiem”.
                ile = rozmowa(a).locator('[data-kto=czeslaw]').count()
                klik(a, 'Czy robię postępy w porównaniu z poprzednim miesiącem?')
                expect(rozmowa(a).locator('[data-kto=czeslaw]')).to_have_count(ile + 1)
                expect(ostatnia(a).locator('[data-czesc]').first).to_be_visible()
                rodzaje = ostatnia(a).locator(':scope > [data-czesc]').evaluate_all('l=>l.map(e=>e.dataset.czesc)')
                assert rodzaje and set(rodzaje) <= {'fakt', 'hipoteza', 'rekomendacja', 'uwaga'} and rodzaje == sorted(rodzaje, key=['fakt', 'hipoteza', 'rekomendacja', 'uwaga'].index), rodzaje
                calosc = ostatnia(a).text_content()
                assert not re.search(r'Fakty|Hipoteza|Rekomendacja|Uwaga|Granice interpretacji', calosc), calosc[:300]
                if 'hipoteza' in rodzaje:
                    expect(ostatnia(a).locator(':scope > [data-czesc=hipoteza] small')).to_have_text('Możliwe wyjaśnienie')
                klik(a, 'Jak wygląda moja forma przed startem?')
                expect(ostatnia(a).locator('[data-czesc]').first).to_be_visible()
                pole = a.get_by_label('Pytanie do Wiesława')
                pole.fill('Jak spałem?')
                klik(a, 'Zapytaj')
                expect(ostatnia(a).locator('[data-czesc]').first).to_be_visible()
                foto(a, 'czeslaw-analiza')
                foto(a, 'czeslaw-z-profilu')
                # 3. Propozycja: nic się nie zmienia, dopóki człowiek nie zatwierdzi. Odrzucona znika bez śladu w startach.
                for nazwa in ['Dycha Próbna', 'Piątka Odrzucona']:
                    one('czeslawZaproponuj', {'narzedzie': 'dodaj-start', 'dane': {'nazwa': nazwa, 'dzien': '2027-05-01', 'metry': 10000}}, sesje['Zawodnik 02'])
                assert 'Dycha Próbna' not in json.dumps(one('mojeStarty', {}, sesje['Zawodnik 02']), ensure_ascii=False)
                klik(a, 'Odśwież widok')
                expect(a.get_by_role('heading', name='Propozycje Wiesława')).to_be_visible()
                expect(a.locator('[data-propozycja]')).to_have_count(2)
                foto(a, 'czeslaw-propozycje')
                karta = lambda nazwa: a.locator('[data-propozycja]').filter(has_text=nazwa)
                karta('Piątka Odrzucona').get_by_role('button', name='Odrzuć', exact=True).click()
                expect(a.locator('[data-propozycja]')).to_have_count(1)
                karta('Dycha Próbna').get_by_role('button', name='Zatwierdź', exact=True).click()
                expect(a.locator('[data-propozycja]')).to_have_count(0)
                expect(a.get_by_role('heading', name='Propozycje Wiesława')).to_have_count(0)
                starty = json.dumps(one('mojeStarty', {}, sesje['Zawodnik 02']), ensure_ascii=False)
                assert starty.count('Dycha Próbna') == 1 and 'Piątka Odrzucona' not in starty, starty[:300]
                # 3b. Propozycja prosto z rozmowy: Wiesław mówi, co się stanie i co z tego wynika, a decyzja jest pod rozmową.
                pole = a.get_by_label('Pytanie do Wiesława')
                pole.fill('Ustaw cel tygodnia na 40 km')
                klik(a, 'Zapytaj')
                expect(ostatnia(a)).to_contain_text('Przygotowałem propozycję: Ustawić Twój cel tygodnia na 40 km.')
                expect(ostatnia(a)).to_contain_text('Nic się nie zmieni, dopóki jej nie zatwierdzisz.')
                expect(a.locator('[data-propozycja=cel-tygodnia]')).to_have_count(1)
                assert one('celTygodnia', {}, sesje['Zawodnik 02'])['metry'] != 40000
                foto(a, 'czeslaw-propozycja-z-rozmowy')
                a.locator('[data-propozycja=cel-tygodnia]').get_by_role('button', name='Zatwierdź', exact=True).click()
                expect(a.locator('[data-propozycja]')).to_have_count(0)
                assert one('celTygodnia', {}, sesje['Zawodnik 02'])['metry'] == 40000
                pole.fill('Dodaj trening')
                klik(a, 'Zapytaj')
                expect(ostatnia(a)).to_contain_text('potrzebuję jeszcze')
                expect(a.locator('[data-propozycja]')).to_have_count(0)
                # 4. Pamięć: rozmowa wraca po ponownym wejściu i znika na żądanie.
                a.close()
                a = konto('Zawodnik 02')
                klik(a, 'Wiesław')
                # Okno pokazuje ostatnie 20 wpisów, więc sprawdzamy koniec rozmowy, a nie jej początek.
                expect(rozmowa(a).locator('[data-kto=czlowiek]').last).to_have_text('TyDodaj trening')
                expect(rozmowa(a)).to_contain_text('Przygotowałem propozycję: Ustawić Twój cel tygodnia na 40 km.')
                assert pierwsza
                expect(a.locator('main')).to_contain_text('Rozmowę pamiętam przez 30 dni.')
                klik(a, 'Usuń tę rozmowę')
                expect(rozmowa(a).locator('[data-kto]')).to_have_count(0)
                klik(a, 'Odśwież widok')
                expect(rozmowa(a).locator('[data-kto]')).to_have_count(0)
                assert one('czeslawHistoria', {}, sesje['Zawodnik 02'])['wpisy'] == []
                # 4a. Po alarmie usunięcie rozmowy zostawia zapis ostrożności bez treści i mówi o tym. Znika dopiero osobną decyzją (WIE-11).
                a.get_by_label('Pytanie do Wiesława').fill('Mam silny ból w klatce piersiowej')
                klik(a, 'Zapytaj')
                expect(ostatnia(a)).to_contain_text('112')
                klik(a, 'Usuń tę rozmowę')
                expect(a.locator('.cz-reszta')).to_contain_text('Zostaje krótki zapis bez jej treści')
                expect(rozmowa(a).locator('[data-kto]')).to_have_count(0)
                klik(a, 'Usuń także ten zapis')
                expect(a.locator('.cz-reszta')).to_contain_text('Jeśli to nadal trwa, nie biegnij.')
                klik(a, 'Zostaw')
                a.get_by_label('Pytanie do Wiesława').fill('Co mam dziś w planie?')
                klik(a, 'Zapytaj')
                expect(ostatnia(a)).to_contain_text('112')
                klik(a, 'Usuń tę rozmowę')
                klik(a, 'Usuń także ten zapis')
                klik(a, 'Usuń zapis')
                expect(a.locator('.cz-reszta')).to_be_hidden()
                assert one('czeslawZapomnij', {'potwierdzam': True}, sesje['Zawodnik 02']).get('ostroznosc') is None
                # 4aa. Alarm z drugiego urządzenia: po powrocie do karty znika czekająca propozycja i zachęty, a sprawa ma pytanie z potwierdzeniem w dwóch krokach.
                a.get_by_label('Pytanie do Wiesława').fill('Ustaw cel tygodnia na 42 km')
                klik(a, 'Zapytaj')
                expect(a.locator('[data-propozycja=cel-tygodnia]')).to_have_count(1)
                one('czeslaw', {'tekst': 'Mam silny ból w klatce piersiowej', 'miejsce': 'ogolne'}, sesje['Zawodnik 02'])
                a.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
                expect(a.locator('.cz-sprawa')).to_be_visible()
                expect(a.locator('[data-propozycja]')).to_have_count(0)
                for ukryte in a.locator('.cz-skroty, .cz-podpowiedzi').all():
                    expect(ukryte).to_be_hidden()
                klik(a, 'To już wyjaśnione')
                a.locator('.cz-sprawa button').first.click()
                expect(a.locator('.cz-sprawa')).to_contain_text('Potwierdzasz:')
                foto(a, 'czeslaw-potwierdzenie-sprawy')
                klik(a, 'Tak, potwierdzam')
                expect(a.locator('.cz-sprawa')).to_be_hidden()
                assert one('celTygodnia', {}, sesje['Zawodnik 02'])['metry'] == 40000
                klik(a, 'Usuń tę rozmowę')
                # 4b. Pamięć trwała: zdanie staje się propozycją, zapis następuje po „Zatwierdź”, a panel pokazuje pięć osobnych części.
                # Zapis da się poprawić i usunąć, a informacja o zdrowiu nie przechodzi.
                kto = sesje['Zawodnik 02']
                pole = a.get_by_label('Pytanie do Wiesława')
                pole.fill('Najchętniej biegam we wtorki i czwartki')
                klik(a, 'Zapytaj')
                expect(ostatnia(a)).to_contain_text('Zapamiętam dopiero, gdy zatwierdzisz.')
                expect(a.locator('[data-propozycja=zapamietaj]')).to_have_count(1)
                assert one('czeslawPamiec', {}, kto)['preferencje'] == []
                a.locator('[data-propozycja=zapamietaj]').get_by_role('button', name='Zatwierdź', exact=True).click()
                expect(a.locator('[data-propozycja]')).to_have_count(0)
                klik(a, 'Co Wiesław pamięta')
                panel = a.locator('.cz-pamiec')
                for naglowek in ['Co Wiesław pamięta', 'Zatwierdzone preferencje', 'Ta rozmowa', 'Historia rozmów', 'Z Twojego profilu sportowego', 'Dane dostępne czasowo, na podstawie Twojej zgody']:
                    expect(panel.get_by_role('heading', name=naglowek, exact=True)).to_be_visible()
                dni = panel.locator('[data-preferencja=dni]')
                expect(dni.locator('input')).to_have_value('wtorek, czwartek')
                expect(panel.locator('[data-preferencja]')).to_have_count(15)
                expect(panel.locator('.wi-profil strong')).to_have_text(['bez imienia', 'swojski', 'umiarkowanie', 'normalnie'])
                foto(a, 'czeslaw-pamiec')
                # Panel rysuje się od nowa po każdym zapisie, więc próba czeka, aż strona skończy, zanim wypełni następne pole.
                def wPanelu(wiersz, nazwa):
                    wiersz.get_by_role('button', name=nazwa, exact=True).click()
                    expect(a.locator('[aria-busy=true]')).to_have_count(0, timeout=15000)
                    expect(a.locator('[inert]')).to_have_count(0)
                dni.locator('input').fill('sobota')
                wPanelu(dni, 'Zapisz')
                expect(panel.locator('[data-preferencja=dni] input')).to_have_value('sobota')
                assert [(x['rodzaj'], x['wartosc'], x['zrodlo']) for x in one('czeslawPamiec', {}, kto)['preferencje']] == [('dni', 'sobota', 'reczne')]
                cel = panel.locator('[data-preferencja=cel]')
                cel.locator('input').fill('wrócić po kontuzji kolana')
                wPanelu(cel, 'Zapisz')
                expect(a.locator('body')).to_contain_text('Informacji o zdrowiu nie zapisuję w preferencjach.')
                # Odmowa 422 jest tu oczekiwana. Każdy inny błąd odpowiedzi nadal kończy próbę.
                assert [b for b in bledy if b.startswith('422 ')] and len([b for b in bledy if b.startswith('422 ')]) == 1, bledy
                bledy[:] = [b for b in bledy if not b.startswith('422 ')]
                assert [x['rodzaj'] for x in one('czeslawPamiec', {}, kto)['preferencje']] == ['dni']
                wPanelu(panel.locator('[data-preferencja=dni]'), 'Usuń')
                expect(panel.locator('[data-preferencja=dni] input')).to_have_value('')
                assert one('czeslawPamiec', {}, kto)['preferencje'] == []
                assert one('czeslawPropozycje', {}, kto)['propozycje'] == []
                # 4c. Styl: prośba z rozmowy działa od razu i tylko teraz, a na stałe zapisuje ją jedno naciśnięcie. Ekran mówi, co obowiązuje.
                expect(panel.locator('[data-preferencja=humor] select option').first).to_have_text('Teraz: umiarkowanie')
                pole = a.get_by_label('Pytanie do Wiesława')
                pole.fill('Bez żartów')
                klik(a, 'Zapytaj')
                expect(ostatnia(a)).to_contain_text('Tylko na tę rozmowę.')
                assert one('czeslawPamiec', {}, kto)['preferencje'] == []
                foto(a, 'czeslaw-styl')
                klik(a, 'Zapamiętaj na stałe')
                expect(ostatnia(a)).to_contain_text('Zapamiętane na stałe. Humor: wyłączony.')
                expect(a.get_by_role('button', name='Zapamiętaj na stałe', exact=True)).to_have_count(0)
                assert [(x['rodzaj'], x['wartosc']) for x in one('czeslawPamiec', {}, kto)['preferencje']] == [('humor', 'wyłączony')]
                one('czeslawPamiecUsun', {'wszystko': True, 'potwierdzam': True}, kto)
                # 4d. Wiedza ogólna: krótkie zdanie w dymku, a szerszy opis i publikacje dopiero po rozwinięciu. Bez śladu warsztatu.
                pole = a.get_by_label('Pytanie do Wiesława')
                pole.fill('Co to jest periodyzacja?')
                klik(a, 'Zapytaj')
                expect(ostatnia(a)).to_contain_text('Periodyzacja to podział przygotowań na etapy.')
                wiecej = ostatnia(a).locator('details.wi-zrodlo')
                expect(wiecej).to_have_count(1)
                assert not wiecej.evaluate('e=>e.open')
                wiecej.locator('summary').click()
                expect(wiecej.locator('summary')).to_have_text('Periodyzacja treningu · więcej i źródła')
                expect(wiecej).to_contain_text('Przydaje się, gdy układasz sezon pod konkretny termin.')
                expect(wiecej).to_contain_text('Publikacje: PubMed 35418513.')
                expect(wiecej.locator('a')).to_have_count(0)
                foto(a, 'czeslaw-wiedza')
                # Przymiarka: karta pokazuje tydzień po zamianie, a plan stoi bez zmian aż do przycisku. W niedzielę nie ma już z czym zamieniać.
                import datetime
                dzis = datetime.date.fromisoformat(one('tydzienPlanu', {}, kto)['dzis'])
                dni_planu = [dzis] if dzis.weekday() == 6 else [dzis, dzis + datetime.timedelta(days=1)]
                for dzien, typ, metry in zip(dni_planu, ['Spokojny bieg', 'Interwały'], [8000, 6000]):
                    one('wlasnyTrening', {'id': None, 'wersja': one('tydzienPlanu', {}, kto)['wersje']['wlasny'], 'data': dzien.isoformat(), 'typ': typ, 'metry': metry}, kto)
                plan = lambda: sorted((j['data'], j['typ']) for j in one('tydzienPlanu', {}, kto)['jednostki'])
                przed = plan()
                klik(a, 'Odśwież widok')
                pole = a.get_by_label('Pytanie do Wiesława')
                def zapytaj(tekst):
                    ile = rozmowa(a).locator('[data-kto=czeslaw]').count()
                    pole.fill(tekst)
                    klik(a, 'Zapytaj')
                    expect(rozmowa(a).locator('[data-kto=czeslaw]')).to_have_count(ile + 1)
                if len(dni_planu) == 2:
                    zapytaj('Co mam dziś w planie?')
                    zapytaj('A mogę to zrobić jutro?')
                    expect(ostatnia(a)).to_contain_text('Zamienić je miejscami czy zostawić oba tego dnia?')
                    zapytaj('Zamieniamy')
                    zapytaj('Jak wtedy będzie wyglądał tydzień?')
                    expect(ostatnia(a).locator('.wi-jednostka').filter(has_text='teraz w')).to_have_count(2)
                    foto(a, 'czeslaw-przymiarka')
                    zapytaj('Dobra, przygotuj zmianę')
                    expect(a.locator('[data-propozycja=zamien-dni]')).to_have_count(1)
                    assert plan() == przed, 'przymiarka zmieniła plan'
                    a.locator('[data-propozycja=zamien-dni]').get_by_role('button', name='Zatwierdź', exact=True).click()
                    expect(a.locator('[data-propozycja]')).to_have_count(0)
                    assert plan() != przed
                else:
                    print('dziś niedziela: bez kroku z zamianą, bo w tym tygodniu nie ma już drugiego dnia')
                zapytaj('Ile kilometrów mam w planie?')
                expect(ostatnia(a).locator('.wi-wariant small')).to_have_text('Plan tygodnia')
                klik(a, 'Zobacz w planie')
                expect(a.get_by_role('heading', name='Plan i wykonanie', exact=True).first).to_be_visible()
                assert a.evaluate("document.activeElement.dataset.dzien") is not None, 'plan otwarty bez wskazania dnia'
                klik(a, 'Zapytaj Wiesława')
                # Zerwane połączenie: pytanie wraca do pola i można je wysłać drugi raz.
                pole = a.get_by_label('Pytanie do Wiesława')
                pole.fill('Jaki mam cel tygodnia?')
                pytan = rozmowa(a).locator('[data-kto=czlowiek]').count()
                # Komunikat stoi do chwili, gdy dwa pytania o dostęp zostaną bez odpowiedzi: od dwóch do czterech sekund. Na zajętej maszynie próba patrzyła za późno
                # (odbiór 1.3.7, +106 h), więc komunikaty zapisuje sama strona, a schowane pole odzyskujemy tak jak człowiek.
                a.evaluate("()=>{const s=document.querySelector('body>aside');window.KOMUNIKATY=[];new MutationObserver(()=>KOMUNIKATY.push(s.textContent)).observe(s,{childList:true,characterData:true,subtree:true})}")
                a.context.set_offline(True)
                klik(a, 'Zapytaj')
                a.wait_for_function("()=>KOMUNIKATY.some(k=>k.startsWith('Nie ma połączenia, więc odpowiedź nie doszła. Pytanie czeka w polu.'))")
                a.context.set_offline(False)
                # Ochrona urządzenia wspólnego chowa pole do czterech sekund po utracie sieci, więc może to zrobić także między sprawdzeniem a dotknięciem
                # (odbiór 1.4.1, +58 h). Wtedy robimy to, co człowiek: „Odzyskaj formularz” i jeszcze raz „Zapytaj”. Pytanie musi za każdym razem nadal stać w polu.
                for proba in range(3):
                    if a.get_by_role('button', name='Odzyskaj formularz', exact=True).count():
                        klik(a, 'Odzyskaj formularz')
                    expect(pole).to_have_value('Jaki mam cel tygodnia?')
                    expect(rozmowa(a).locator('[data-kto=czlowiek]')).to_have_count(pytan)
                    try:
                        a.get_by_role('button', name='Zapytaj', exact=True).first.click(timeout=3000)
                        break
                    except Exception:
                        if proba == 2 or not a.get_by_role('button', name='Odzyskaj formularz', exact=True).count():
                            raise
                expect(ostatnia(a)).to_contain_text('Twój cel tygodnia')
                # 4d. Proaktywny Wiesław: bliski start daje podpowiedź z powodem, podstawą i konsekwencjami. Odłożona znika i niczego nie zmienia.
                bliski = (datetime.date.today() + datetime.timedelta(days=5)).isoformat()
                one('zapiszStart', {'id': 'c' * 32, 'wersja': 0, 'nazwa': 'Bieg Bliski', 'dzien': bliski, 'metry': 5000, 'cel': None}, kto)
                starty_przed = json.dumps(one('mojeStarty', {}, kto), ensure_ascii=False)
                klik(a, 'Odśwież widok')
                karta_p = a.locator('[data-podpowiedz=zblizajacy-sie-start]')
                expect(a.get_by_role('heading', name='Wiesław podpowiada', exact=True)).to_be_visible()
                expect(karta_p).to_have_count(1)
                expect(karta_p).to_contain_text('Bieg Bliski')
                expect(karta_p).to_contain_text('Jeśli przyjmiesz:')
                expect(karta_p).to_contain_text('Jeśli pominiesz:')
                expect(karta_p).to_contain_text('Ważne do')
                for nazwa in ['Przyjmij', 'Odłóż', 'Odrzuć']:
                    expect(karta_p.get_by_role('button', name=nazwa, exact=True)).to_have_count(1)
                foto(a, 'czeslaw-podpowiedz')
                karta_p.get_by_role('button', name='Odłóż', exact=True).click()
                expect(a.locator('[data-podpowiedz=zblizajacy-sie-start]')).to_have_count(0)
                expect(a.locator('body')).to_contain_text('Odłożone.')
                assert [x['rodzaj'] for x in one('czeslawPodpowiedzi', {}, kto)['podpowiedzi']].count('zblizajacy-sie-start') == 0
                assert json.dumps(one('mojeStarty', {}, kto), ensure_ascii=False) == starty_przed
                # 5. Trener: z panelu, inne podpowiedzi, rozmowa nie jest zapisywana. Rozmowy zawodnika nie widzi.
                t = konto('Studio • trzy role')
                klik(t, 'Poranny przegląd')
                klik(t, 'Zapytaj Wiesława')
                expect(t.locator('main')).to_contain_text('Mówię o zespole tyle, ile wolno Ci dziś zobaczyć.')
                expect(t.locator('main')).to_contain_text('Rozmów o konkretnych osobach nie zapisuję.')
                expect(t.locator('[data-odprawa=trener]')).to_contain_text('zawodnik')
                expect(t.get_by_role('button', name='Jakie są najbliższe starty?', exact=True)).to_have_count(1)
                klik(t, 'Kto wymaga uwagi?')
                expect(ostatnia(t)).to_contain_text('z Twoich danych')
                expect(rozmowa(t)).not_to_contain_text('Co mam dziś w planie?')
                foto(t, 'czeslaw-trener')
                klik(t, 'Odśwież widok')
                expect(rozmowa(t).locator('[data-kto]')).to_have_count(0)
                # 6. Trener o jednym zawodniku: wejście z widoku podopiecznego, karta z danych, które trener dziś widzi, bez zapisu.
                klik(t, 'Wróć')
                klik(t, 'Zawodnik 02')
                klik(t, 'Profil sportowy')
                klik(t, 'Zapytaj Wiesława o zawodnika')
                expect(t.locator('main')).to_contain_text('Rozmawiamy o jednym zawodniku.')
                expect(t.locator('main')).to_contain_text('Tej rozmowy nie zapisuję.')
                expect(t.locator('[data-odprawa]')).to_have_count(0)
                klik(t, 'Jaka jest teraz forma?')
                expect(ostatnia(t).locator('[data-czesc]').first).to_be_visible()
                expect(ostatnia(t)).not_to_contain_text('Twoj')
                expect(ostatnia(t)).not_to_contain_text('trenerem')
                foto(t, 'czeslaw-trener-zawodnik')
                klik(t, 'Odśwież widok')
                expect(rozmowa(t).locator('[data-kto]')).to_have_count(0)
                assert not bledy, bledy
                print('OK · Wiesław: menu, plan, dziennik, profil, panel trenera, propozycja z zatwierdzeniem, pamięć rozmów i jej usunięcie, preferencje za zgodą z poprawką i usunięciem, bez obcych żądań')
            except Exception:
                for c in browser.contexts:
                    for p in c.pages:
                        print(p.locator('body').inner_text()[:900])
                print(bledy)
                raise
            finally:
                browser.close()
    finally:
        server.stdin.close()
        server.wait(timeout=20)
