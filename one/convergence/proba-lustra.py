"""Trening siłowy, Smart Mirror i Wiesław w prawdziwym Chromium: cały trening przed pionowym lustrem w wersji animowanej i nieruchomej,
trening gościa, ten sam trening prowadzony z telefonu, plan od trenera, grafik Wiesława, kreator klubu i warianty.
Lustro udaje przeglądarka, powtórzenia liczy symulator. Kamery tu nie ma."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import importlib.util, os, re, sys

sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location('silownia', Path(__file__).with_name('proba-silowni.py'))
M = importlib.util.module_from_spec(spec)
spec.loader.exec_module(M)
P = M.P
klik, stan, wejdz, rozwin, sekcja, pole, ekran = P.klik, P.stan, P.wejdz, P.rozwin, P.sekcja, M.pole, P.ekran
SCENA = '.studio-lustro'

def foto(p, nazwa, urzadzenie=False):
    P.foto(p, 'lustro-' + nazwa, urzadzenie)

def etap(p, nazwa):
    expect(p.locator(SCENA)).to_have_attribute('data-etap', nazwa)

def bez_przewijania(p):
    assert p.evaluate('document.documentElement.scrollHeight <= innerHeight + 1'), 'lustro nie mieści się na ekranie: ' + p.locator(SCENA).get_attribute('data-etap')

def dotkniecie(p, nazwa):
    b = p.locator(SCENA).get_by_role('button', name=nazwa, exact=True)
    # Ekran urządzenia rysuje się od nowa po każdej odpowiedzi serwera. W tej chwili przycisk nie ma wymiarów.
    for _ in range(20):
        expect(b).to_be_visible()
        w = b.bounding_box()
        if w:
            break
    assert w['height'] >= 44, (nazwa, w)
    b.click()

def lustro(b):
    s, maszyny = P.serwer(), []
    try:
        w = wejdz(b, s, 'wiola')
        # Właścicielka układa Wiesławowi grafik. Szesnaście godzin nie przejdzie.
        ekran(w, 'Wiesław')
        for d in ('Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob'):
            pole(w.locator('main'), d + ' od', '10:00')
            pole(w.locator('main'), d + ' do', '20:00')
        pole(w.locator('main'), 'Pon od', '06:00')
        pole(w.locator('main'), 'Pon do', '22:00')
        klik(w, 'Zapisz grafik Wiesława')
        expect(w.locator('[role=status]').first).to_contain_text('najwyżej dwanaście godzin')
        pole(w.locator('main'), 'Pon od', '10:00')
        pole(w.locator('main'), 'Pon do', '20:00')
        klik(w, 'Zapisz grafik Wiesława')
        expect(w.locator('[role=status]').first).to_contain_text('Zapisano')
        expect(w.locator('.wieslaw-mowi')).to_have_text('Jestem w pracy.')
        foto(w, 'grafik-wieslawa')
        ekran(w, 'Pulpit')
        expect(sekcja(w, 'Wiesław')).to_contain_text('Wejścia dziś')
        foto(w, 'pulpit')

        # Trener przypisuje plan osobie ze swoich zajęć.
        t = wejdz(b, s, 'tomek', 'Zajęcia w studiu', 1200)
        ekran(t, 'Plany siłowe')
        d = rozwin(t, 'Ułóż nowy plan')
        pole(d, 'Nazwa planu', 'Plan Zosi przed startem')
        pole(d, 'Ćwiczenie 1', 'Przysiad z kettlem')
        pole(d, 'Rundy albo serie', '2')
        d.get_by_label('Powtórzenia', exact=True).fill('5')
        d.get_by_label('Powtórzenia', exact=True).press('Tab')
        d.get_by_label('Ciężar, kg').fill('12')
        d.get_by_label('Ciężar, kg').press('Tab')
        d.get_by_label('Rundy albo serie').press('Tab')
        d.get_by_label(re.compile('^Uwaga dla klienta')).fill('Zosiu, spokojnie')
        d.get_by_label(re.compile('^Uwaga dla klienta')).press('Tab')
        d.get_by_label('Przerwa między rundami, s').fill('20')
        d.get_by_label('Przerwa między rundami, s').press('Tab')
        d.get_by_label('Przerwa po serii, s').fill('10')
        d.get_by_label('Przerwa po serii, s').press('Tab')
        klik(t, 'Zapisz plan', d)
        stan(t, 'Zapisano plan.')
        k = sekcja(t, 'Plan Zosi przed startem')
        k.locator('summary', has_text='Przypisz osobie').click()
        pole(k, 'Kto', 'Zosia Klon')
        klik(t, 'Przypisz plan', k)
        stan(t, 'Przypisano. Osoba dostała wiadomość.')
        foto(t, 'plany-trenera')
        k = sekcja(t, 'Obwód dla grupy')
        k.locator('summary', has_text='Rozpiska').click()
        klik(t, 'Rozpisz', k)
        expect(k.locator('table')).to_contain_text('Grupa 1')

        # Pionowe lustro: 1080 × 1920.
        l = P.urzadzenie(b, s, w, 'Smart Mirror', 'Lustro w sali', 'Smart Mirror', 1080, 1920)
        maszyny.append(symulator_lustra(s, w))
        expect(l.get_by_role('heading', name='Wolne stanowisko')).to_be_visible()
        expect(l.locator('.wieslaw-mowi')).to_contain_text('Stanowisko jest wolne')
        foto(l, 'wolne', True)

        P.polecenie(s, 'wejscie k3')
        z = wejdz(b, s, 'k3', 'Moje studio', 390, 844)
        ekran(z, 'Siła')
        k = sekcja(z, 'Plan Zosi przed startem')
        expect(k).to_contain_text('od: Tomek Sowa')
        klik(z, 'Wyjaśnij mi ten plan', otworz(k, 'Cały plan'))
        expect(k).to_contain_text('trwa około')
        foto(z, 'sila-telefon')
        pole(k, 'Gdzie zaczynasz', 'Smart Mirror')
        klik(z, 'Zacznij trening', k)
        stan(z, 'Trening otwarty. Ekran przy stanowisku już go widzi.')
        etap(l, 'prezentacja')
        expect(l.locator('.wieslaw')).to_have_attribute('data-tryb', 'animowany')
        # Ta sama postać co w One: żywy rysunek w wariancie dobranym do urządzenia, a nie osobny portret klubu.
        expect(l.locator('.wieslaw .w-postac')).to_have_attribute('data-wariant', re.compile('lite|static'))
        assert l.locator('.wieslaw .w-postac').evaluate("e => !!e.shadowRoot?.querySelector('.cz-postac')"), 'brak wspólnego rysunku na lustrze'
        assert l.locator('.studio-ruch animate').count() > 0
        foto(l, 'prezentacja', True)
        bez_przewijania(l)
        widziane = []
        for i in range(2):
            dotkniecie(l, 'Zaczynam serię')
            etap(l, 'odliczanie')
            if not i:
                foto(l, 'odliczanie', True)
            etap(l, 'seria')
            expect(l.locator('.studio-wielki')).not_to_have_text('0', timeout=15000)
            foto(l, 'seria', True)
            bez_przewijania(l)
            widziane.append(l.locator('main').inner_text())
            dotkniecie(l, 'Koniec serii')
            etap(l, 'zapis')
            while int(l.locator('.studio-skok strong').first.inner_text()) < 5:
                l.get_by_role('button', name='Więcej: Powtórzenia').click()
            l.locator('.studio-zapas').get_by_role('button', name='3', exact=True).click()
            l.wait_for_timeout(2300)
            expect(l.locator('.studio-zapas [aria-pressed=true]')).to_have_text('3')
            foto(l, 'zapis', True)
            bez_przewijania(l)
            dotkniecie(l, 'Zapisz serię')
            if not i:
                etap(l, 'przerwa')
                foto(l, 'przerwa', True)
                widziane.append(l.locator('main').inner_text())
                etap(z, 'przerwa')
                z.locator(SCENA).get_by_role('button', name='Dalej').click()
                etap(l, 'prezentacja')
        etap(l, 'podsumowanie')
        expect(l.locator('.wieslaw')).to_have_attribute('data-stan', 'gratulacje')
        foto(l, 'podsumowanie', True)
        widziane.append(l.locator('main').inner_text())
        for x in widziane:
            assert not re.search('Zosi|Klon|spokojnie|rekord|Tomek', x), ('lustro mówi za dużo', x)
        dotkniecie(l, 'Zamknij')
        expect(l.get_by_role('heading', name='Wolne stanowisko')).to_be_visible()
        ekran(z, 'Siła')
        expect(sekcja(z, 'Twoje wyniki')).to_contain_text('Przysiad z kettlem')
        expect(sekcja(z, 'Plan Zosi przed startem')).to_contain_text('→')
        foto(z, 'wyniki-telefon')

        # Gość bez konta, wersja nieruchoma i sam tekst. Trening działa tak samo.
        dotk = l.get_by_role('button', name='Ćwicz bez konta')
        dotk.click()
        etap(l, 'wybor')
        foto(l, 'wybor', True)
        dotkniecie(l, 'Wiesław: bez ruchu')
        l.locator('.studio-wybor-planu button', has_text='Dwadzieścia minut przed lustrem').click()
        etap(l, 'prezentacja')
        expect(l.locator('.wieslaw')).to_have_attribute('data-tryb', 'statyczny')
        expect(l.locator('.wieslaw .w-postac')).to_have_attribute('data-wariant', 'static')
        assert l.locator('.studio-ruch animate').count() == 0
        foto(l, 'prezentacja-nieruchoma', True)
        dotkniecie(l, 'Wiesław: sam tekst')
        expect(l.locator('.wieslaw-portret')).to_be_hidden()
        dotkniecie(l, 'Pauza')
        etap(l, 'pauza')
        foto(l, 'pauza', True)
        dotkniecie(l, 'Wracam do treningu')
        dotkniecie(l, 'Zakończ trening')
        etap(l, 'podsumowanie')
        dotkniecie(l, 'Zamknij')
        expect(l.get_by_role('heading', name='Wolne stanowisko')).to_be_visible()

        # System prosi o mniej ruchu: wygrywa z ustawieniem ekranu.
        l.evaluate("localStorage.removeItem('one-wieslaw')")
        l.emulate_media(reduced_motion='reduce')
        l.reload()
        l.get_by_role('button', name='Ćwicz bez konta').click()
        etap(l, 'wybor')
        expect(l.locator('.wieslaw')).to_have_attribute('data-tryb', 'statyczny')
        dotkniecie(l, 'Zakończ trening')
        dotkniecie(l, 'Zamknij')

        # Tablet poziomo i telefon mają ten sam ekran.
        l.set_viewport_size({'width': 1280, 'height': 800})
        l.get_by_role('button', name='Ćwicz bez konta').click()
        l.locator('.studio-wybor-planu button').last.click()
        etap(l, 'prezentacja')
        foto(l, 'tablet', True)

        # Kreator pokazuje, zanim zapisze.
        ekran(w, 'Kreator klubu')
        k = sekcja(w, 'Nowy klub w jednym kroku')
        pole(k, 'Rodzaj klubu', 'Małe studio')
        klik(w, 'Pokaż, co powstanie', k)
        expect(k).to_contain_text('stanowiska')
        foto(w, 'kreator')
        klik(w, 'Zbuduj ten klub', k)
        expect(w.locator('[role=status]').first).to_contain_text('Klub zbudowany')
        ekran(w, 'Warianty')
        assert w.locator('.studio-ekran .studio-karta').count() == 4
        assert not re.search(r'\d ?zł', w.locator('.studio-ekran').inner_text()), 'warianty nie mają cen'
        foto(w, 'warianty')
        ekran(w, 'Wykorzystanie')
        foto(w, 'wykorzystanie')
        # Po godzinach pracy Wiesława ekran działa dalej.
        P.polecenie(s, 'czas ' + w.evaluate("new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})") + ' 20:30')
        expect(l.locator('.wieslaw-mowi')).to_contain_text('Wiesław jest po pracy. Wraca', timeout=8000)
        foto(l, 'po-pracy', True)
    finally:
        for m in maszyny:
            m.kill()
        for k in list(b.contexts):
            k.close()
        s.stdin.close()
        s.wait(timeout=20)

def otworz(k, tekst):
    d = k.locator('details', has=k.page.locator('summary', has_text=tekst)).first
    if d.get_attribute('open') is None:
        d.locator('summary').first.click()
    return d

def symulator_lustra(s, w):
    ekran(w, 'Stanowiska')
    d = rozwin(w, 'Dodaj urządzenie')
    pole(d, 'Co to jest', 'Smart Mirror')
    pole(d, 'Nazwa', 'Licznik lustra')
    pole(d, 'Stanowisko', 'Smart Mirror')
    klik(w, 'Dodaj urządzenie', d)
    stan(w, 'Dodano. Teraz je sparuj.')
    klik(w, 'Sparuj', sekcja(w, 'Urządzenia').locator('li', has_text='Licznik lustra'))
    return M.symulator(s, w.locator('[data-kod] strong').inner_text(), 'lustro')

if __name__ == '__main__':
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
        lustro(b)
        b.close()
    assert not P.obce, 'żądania poza serwer lokalny: ' + ', '.join(sorted(set(P.obce)))
    assert not P.bledy, 'błędy strony: ' + ' | '.join(P.bledy)
    print('OK: cały trening przed lustrem, gość, wersja nieruchoma i sam tekst, plan od trenera, grafik Wiesława, kreator i warianty')
