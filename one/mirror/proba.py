"""Integracja laboratoryjna z One na kontach testowych. Źródło ruchu syntetyczne."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import importlib.util, os, re

spec = importlib.util.spec_from_file_location('silownia', Path(__file__).parent.parent/'convergence'/'proba-silowni.py')
M = importlib.util.module_from_spec(spec)
spec.loader.exec_module(M)
P = M.P
klik, stan, wejdz, rozwin, sekcja, pole, ekran = P.klik, P.stan, P.wejdz, P.rozwin, P.sekcja, M.pole, P.ekran
SCENA = '.studio-lustro'

def foto(p, nazwa, urzadzenie=False):
    P.foto(p, 'lustro-' + nazwa, urzadzenie)

def etap(p, nazwa):
    expect(p.locator(SCENA)).to_have_attribute('data-etap', nazwa)

def lustro(b):
    s, maszyny = P.serwer(), []
    try:
        w = wejdz(b, s, 'wiola')
        w.context.on('response', lambda r: print('HTTP',r.status,r.url.split('?')[0]) if r.status>=500 else None)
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
        from subprocess import Popen, PIPE
        kod=symulator_lustra(s,w)
        m=Popen(['node',str(Path(__file__).with_name('serwer.mjs')),s.info['url'],'--syntetyczne'],stdout=PIPE,text=True)
        maszyny.append(m)
        p=b.new_page(viewport=dict(width=1080,height=1920))
        p.on('pageerror',lambda e:print(e))
        url=m.stdout.readline().strip()
        wyslane=[]
        p.on('request',lambda r: wyslane.append(r.post_data_json) if r.method=='POST' else None)
        p.goto(url)
        def powtorz():
            wynik=p.request.post(url.split('#')[0]+'stan',headers={'Origin':url.split('/#')[0],'X-Key':url.split('#')[1]},data=next(a for a in reversed(wyslane) if a['co']=='zapisz'))
            assert wynik.status==400,wynik.status
            print('Powtórzony zapis odrzucony')
        p.locator('#pole').fill(kod)
        p.locator('#akcje button').first.click()
        def faza(e):
            expect(p.locator('body')).to_have_attribute('data-etap',e,timeout=12000)
            print(e, p.locator('#mowa').inner_text())
        faza('wolne')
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
        foto(l,'przed',True)
        faza('prezentacja')
        foto(p,'po',True)
        p.locator('#opcje').click()
        p.locator('#wejscie').select_option(index=1)
        p.locator('#zamknij').click()
        for j in range(2):
            p.locator('#akcje button').first.click()
            faza('odliczanie')
            faza('seria')
            expect(p.locator('#ile')).to_have_text('5',timeout=17000)
            foto(p,'ruch'+str(j),True)
            assert not re.search('Zosi|Klon|spokojnie|rekord|Tomek',p.locator('body').inner_text())
            p.locator('#akcje button').first.click()
            faza('zapis')
            expect(p.locator('#pole')).to_have_value('5')
            expect(p.locator('#kg')).to_have_value('12')
            p.locator('#rir').fill('3')
            p.locator('#akcje button').first.click()
            if not j:
                faza('przerwa')
                powtorz()
                foto(p,'przerwa-next',True)
                etap(z,'przerwa')
                z.locator(SCENA).get_by_role('button',name='Dalej').click()
                faza('prezentacja')
        faza('podsumowanie')
        expect(p.locator('#opis')).to_contain_text('10 powt.')
        foto(p,'koniec-next',True)
        p.locator('#akcje button').first.click()
        faza('wolne')
        expect(p.locator('#ile')).to_be_empty()
        foto(p,'wolne-next',True)
        expect(l.get_by_role('heading', name='Wolne stanowisko')).to_be_visible()
        ekran(z, 'Siła')
        expect(sekcja(z, 'Twoje wyniki')).to_contain_text('Przysiad z kettlem')
        expect(sekcja(z, 'Plan Zosi przed startem')).to_contain_text('→')
        foto(z, 'wyniki-telefon')
        klik(z,'Pokaż trenerowi wyniki z tego planu',sekcja(z,'Plan Zosi przed startem'))
        stan(z,'Trener widzi wyniki z tego planu. Możesz to cofnąć.')
        ekran(t,'Plany siłowe')
        pod=otworz(sekcja(t,'Twoi podopieczni'),'Zosia')
        expect(pod).to_contain_text('5 powt.')
        foto(t,'trener-wynik')
        klik(z,'Przestań pokazywać wyniki trenerowi',sekcja(z,'Plan Zosi przed startem'))
        stan(z,'Trener nie widzi już wyników.')
        ekran(t,'Plany siłowe')
        pod=otworz(sekcja(t,'Twoi podopieczni'),'Zosia')
        expect(pod).not_to_contain_text('5 powt.')
        print('Trener • nadanie i wycofanie udostępnienia OK')
        p.context.set_offline(True)
        expect(p.locator('#nazwa')).to_contain_text('połączenie')
        p.context.set_offline(False)
        expect(p.locator('#nazwa')).to_contain_text('Wolne stanowisko')
        expect(p.locator('#wejscie')).to_have_value('Bez kamery · ręcznie')
        powtorz()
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
    return w.locator('[data-kod] strong').inner_text()

if __name__ == '__main__':
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
        lustro(b)
        b.close()
    assert not P.obce, 'żądania poza serwer lokalny: ' + ', '.join(sorted(set(P.obce)))
    assert not P.bledy, 'błędy strony: ' + ' | '.join(P.bledy)
    print('OK One')
