"""Zero ślepych zaułków: jedna droga powrotna w aplikacji zawodnika. Dane zmyślone, tylko 127.0.0.1.
Przycisk „Wróć” i Wstecz przeglądarki prowadzą w to samo miejsce: ten sam ekran, wpis, filtr, dzień i przewinięcie. Bez pętli i bez martwych dotknięć."""
from pathlib import Path
import json, os, re, subprocess as sp, sys, tempfile
from playwright.sync_api import sync_playwright

ROOT = Path(os.environ.get('BM_BADANE') or Path(__file__).resolve().parents[2])
WSZYSTKO = os.environ.get('BM_ZBIERZ') == '1'
wyniki = []
def sprawdz(nazwa, dobrze, szczegol=''):
    wyniki.append((nazwa, bool(dobrze)))
    print(('OK   · ' if dobrze else 'BŁĄD · ') + nazwa + ('' if dobrze else ' · ' + str(szczegol)[:400]), flush=True)
    if not dobrze and not WSZYSTKO:
        raise AssertionError(nazwa + ' · ' + str(szczegol)[:400])

STAN = """()=>{const e=document.querySelector('.pf-screen:not([hidden])'),f=e?.querySelector('.ds-filtr input[type=search]')
  return {ekran:document.querySelector('main').dataset.ekran??'',filtr:f?.value??null,y:Math.round(scrollY),wybrany:e?.querySelector('[data-wybrany]')?.dataset.trening??null,
    dzien:e?.querySelector('[data-dzien]:not([hidden])')?.dataset.dzien??null,okno:!!document.querySelector('dialog[open]')}}"""
with tempfile.TemporaryDirectory() as d, sync_playwright() as pw:
    alfa = Path(d) / 'alfa.json'
    alfa.write_text((ROOT / 'one/alpha/mobile/przyklad.json').read_text(encoding='utf-8'), encoding='utf-8')
    serwer = sp.Popen(['node', '--no-warnings', 'one/product-first/director.mjs'], cwd=ROOT, stdin=sp.PIPE, stdout=sp.PIPE, text=True,
                      env={**os.environ, 'BM_DIRECTOR_HOME': str(Path(d) / 'studio'), 'BM_ONE_ALPHA': str(alfa), 'BM_DIRECTOR_OPEN': '0'})
    try:
        url = next(l.split()[0] for l in serwer.stdout if l.startswith('http://127'))
        bledy = []
        b = pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
        c = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, locale='pl-PL', timezone_id='Europe/Warsaw')
        p = c.new_page()
        p.set_default_timeout(20000)
        p.on('pageerror', lambda e: bledy.append(str(e)[:200]))
        def spokoj(ms=350):
            p.wait_for_timeout(120)
            p.wait_for_selector('main[aria-busy=false]')
            p.wait_for_timeout(ms)
        def stan():
            return p.evaluate(STAN)
        def idz(n):
            p.evaluate("n=>document.querySelector('main').pf.idz(n)", n)
            spokoj()
        def wstecz():
            p.evaluate('history.back()')
            spokoj()
        def menu(n):
            p.locator('.pf-nav button', has_text=re.compile('^' + n + '$')).click()
            spokoj()
        def wroc():
            l = p.locator('.pf-screen:not([hidden])').get_by_role('button', name=re.compile(r'^(← )?Wróć')).filter(visible=True)
            if not l.count():
                return False
            l.first.click()
            spokoj()
            return True
        p.goto(url)
        p.wait_for_selector('.osoby article')
        p.locator('.osoby article', has=p.get_by_role('heading', name='Kasia', exact=True)).get_by_role('button', name='Wejdź', exact=True).click()
        p.wait_for_selector('main[aria-busy=false] h1')
        p.wait_for_timeout(2500)
        start = p.evaluate('history.length')

        # Dwie części, każda we własnym limicie czasu: nawigacja (powroty z treścią) i nawigacja-ekrany (każdy ekran szczegółów).
        if 'ekrany' in sys.argv[1:]:
            # 1. Każdy ekran szczegółów: jest „Wróć”, prowadzi tam, skąd osoba przyszła, a Wstecz robi to samo.
            trasy = [t for t in p.evaluate("document.querySelector('main').pf.trasy") if t not in ['Dzisiaj', 'Ja', 'Plan i wykonanie', 'Społeczność', 'World']]
            for zrodlo in ['Dzisiaj', 'Ja']:
                bez, zle, wst = [], [], []
                for t in trasy:
                    menu(zrodlo)
                    idz(t)
                    if stan()['ekran'] == zrodlo:
                        continue
                    if not wroc():
                        bez.append(t)
                    elif stan()['ekran'] != zrodlo:
                        zle.append(t + ' → ' + stan()['ekran'])
                    menu(zrodlo)
                    idz(t)
                    wstecz()
                    if stan()['ekran'] != zrodlo:
                        wst.append(t + ' → ' + stan()['ekran'])
                sprawdz('z ekranu ' + zrodlo + ': każdy z ' + str(len(trasy)) + ' ekranów ma „Wróć”', not bez, bez)
                sprawdz('z ekranu ' + zrodlo + ': „Wróć” prowadzi tam, skąd osoba przyszła', not zle, zle)
                sprawdz('z ekranu ' + zrodlo + ': Wstecz przeglądarki prowadzi w to samo miejsce', not wst, wst)

        else:
            # 2. Trzy ekrany w głąb i trzy razy „Wróć”: po kolei, bez pętli.
            menu('Ja')
            for t in ['Cele', 'Starty', 'Odznaki']:
                idz(t)
            droga = []
            for _ in range(3):
                wroc()
                droga.append(stan()['ekran'])
            sprawdz('trzy ekrany w głąb wracają po kolei', droga == ['Starty', 'Cele', 'Ja'], droga)
            wstecz()
            sprawdz('po powrocie „Wstecz” nie wraca do odwiedzonych szczegółów', stan()['ekran'] not in ['Cele', 'Starty', 'Odznaki'], stan())

            # 3. Dziennik: filtr, wpis i przewinięcie po wyjściu do analizy i z powrotem.
            def dziennik():
                menu('Trening')
                idz('Dziennik treningów')
                p.wait_for_selector('.pf-screen:not([hidden]) [data-trening]')
                p.wait_for_timeout(900)
                pole = p.locator('.pf-screen:not([hidden]) .ds-filtr input[type=search]').first
                pole.evaluate("e=>{const d=e.closest('details');if(d)d.open=true}")
                pole.fill('Tempo')
                p.wait_for_timeout(400)
                p.evaluate("()=>{const l=[...document.querySelectorAll('.pf-screen:not([hidden]) [data-trening]')].filter(e=>e.offsetHeight),e=l[Math.min(2,l.length-1)];scrollTo({top:scrollY+e.getBoundingClientRect().top-200,behavior:'instant'})}")
                p.wait_for_timeout(300)
                return stan()
            for nazwa, powrot in [('„Wróć”', wroc), ('Wstecz', wstecz)]:
                przed = dziennik()
                idz('Forma i analiza')
                powrot()
                p.wait_for_timeout(500)
                po = stan()
                sprawdz('dziennik po analizie i ' + nazwa + ': ten sam filtr, wpis i miejsce', po['ekran'] == 'Dziennik treningów' and po['filtr'] == 'Tempo' and abs(po['y'] - przed['y']) < 60, (przed, po))

            # 4. Dzień w planie zostaje ten, który był wybrany.
            menu('Trening')
            dni = p.locator('.pf-screen:not([hidden]) .pf-dni button, .pf-screen:not([hidden]) [data-wybor-dnia]').filter(visible=True)
            if dni.count():
                dni.nth(min(4, dni.count() - 1)).click()
                spokoj()
            dzien = stan()['dzien']
            idz('Cele')
            wroc()
            sprawdz('plan wraca na wybrany dzień', stan()['ekran'] == 'Plan i wykonanie' and stan()['dzien'] == dzien, (dzien, stan()))

            # 5. Rozmowa o konkretnym biegu i powrót do tego biegu. Powrót nie zadaje pytania drugi raz.
            dziennik()
            otwarto = p.evaluate("""()=>{const l=[...document.querySelectorAll('.pf-screen:not([hidden]) [data-trening]')].filter(e=>e.offsetHeight)
              for(const e of l){const x=[...e.querySelectorAll('button')].find(b=>b.textContent==='Zapytaj o ten bieg');if(x){x.closest('details').open=true;e.scrollIntoView({block:'center'});return e.dataset.trening}}return null}""")
            if otwarto:
                p.locator('[data-trening="' + otwarto + '"]').get_by_role('button', name='Zapytaj o ten bieg', exact=True).tap()
                spokoj(1500)
                w_rozmowie = stan()['ekran']
                wstecz()
                p.wait_for_timeout(600)
                po = stan()
                widac = p.evaluate("id=>{const r=document.querySelector('.pf-screen:not([hidden]) [data-trening=\"'+id+'\"]')?.getBoundingClientRect();return !!r&&r.bottom>60&&r.top<innerHeight}", otwarto)
                sprawdz('z rozmowy o biegu Wstecz prowadzi do tego samego biegu', w_rozmowie == 'Wiesław' and po['ekran'] == 'Dziennik treningów' and widac, (w_rozmowie, otwarto, po))

            # 5a. Rozmowa z ekranu Dzisiaj, z rozmowy do planu i z powrotem: rozmowa nie zadaje pytania drugi raz.
            menu('Dzisiaj')
            menu('Wiesław')
            ile = p.locator('.cz-ja, .cz-moje').count()
            idz('Plan i wykonanie')
            wstecz()
            p.wait_for_timeout(500)
            sprawdz('powrót do rozmowy nie zadaje pytania ponownie', stan()['ekran'] == 'Wiesław' and p.locator('.cz-ja, .cz-moje').count() == ile, stan())

            # 5b. Tablica: wejście w profil osoby i powrót na tablicę.
            menu('Społeczność')
            for t in ['Powiadomienia', 'Profil', 'Wiadomości', 'Miasto Dobra', 'Wyzwania']:
                menu('Społeczność')
                idz(t)
                wroc()
                if stan()['ekran'] != 'Społeczność':
                    break
            sprawdz('ekrany społeczności wracają na tablicę', stan()['ekran'] == 'Społeczność', (t, stan()))

            # 6. Wstecz podczas wczytywania nie ginie, a Wstecz przy otwartym formularzu zamyka formularz, nie ekran.
            menu('Ja')
            idz('Cele')
            p.evaluate("()=>{const m=document.querySelector('main');m.pf.idz('Starty');history.back()}")
            spokoj(900)
            sprawdz('Wstecz w trakcie wczytywania zostaje wykonane', stan()['ekran'] == 'Cele', stan())
            p.evaluate("document.querySelector('main').pf.dodaj()")
            p.wait_for_selector('dialog[open]')
            wstecz()
            sprawdz('Wstecz przy otwartym formularzu zamyka formularz i zostawia ekran', stan()['ekran'] == 'Cele' and not stan()['okno'], stan())

            # 7. Odświeżenie na ekranie szczegółów: zostaje ten ekran, a „Wróć” dalej ma dokąd prowadzić.
            menu('Trening')
            idz('Cele')
            p.reload()
            # Dowolny gotowy ekran: „Dzisiaj” pojawia się tu tylko na chwilę, zanim wróci otwarty wcześniej ekran.
            p.wait_for_selector('.osoby article, .pf-screen:not([hidden]) h1')
            if p.locator('.osoby article').count():
                p.locator('.osoby article', has=p.get_by_role('heading', name='Kasia', exact=True)).get_by_role('button', name='Wejdź', exact=True).click()
            p.wait_for_selector('main[aria-busy=false] h1')
            p.wait_for_timeout(2500)
            po = stan()['ekran']
            wroc()
            sprawdz('po odświeżeniu zostaje ten sam ekran i działa „Wróć”', po == 'Cele' and stan()['ekran'] == 'Plan i wykonanie', (po, stan()))

            # 8. Nieudane przejście nie przesuwa historii.
            menu('Ja')
            idz('Cele')
            p.route('**/v1', lambda r: r.fulfill(status=503, body='{}', content_type='application/json'))
            p.evaluate("document.querySelector('main').pf.idz('Starty')")
            p.wait_for_timeout(1500)
            zostal = stan()['ekran']
            p.unroute('**/v1')
            p.wait_for_timeout(1500)
            wstecz()
            sprawdz('nieudane przejście zostawia ekran, a Wstecz prowadzi o jeden krok', zostal == 'Cele' and stan()['ekran'] == 'Ja', (zostal, stan()))
        sprawdz('strona bez błędów', not bledy, bledy[:3])
        b.close()
    finally:
        serwer.stdin.close()
        serwer.wait(30)
zle = [n for n, ok in wyniki if not ok]
print('RAZEM ' + str(len(wyniki) - len(zle)) + '/' + str(len(wyniki)))
sys.exit(bool(zle))
