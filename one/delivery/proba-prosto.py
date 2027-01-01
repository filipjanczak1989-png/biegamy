"""Droga przez Centrum jednym przyciskiem, liczona w kliknięciach: pierwsze przygotowanie, przerwane przygotowanie, praca, zatrzymanie, kopia, powrót do kopii i wcześniejsza wersja.
Zmyślone dane, osobny profil. To nie jest odbiór Windows: przeglądarkę i katalog programów można podstawić.
LOCALAPPDATA=<pusty katalog> ProgramFiles=<katalog z Chrome> python one/delivery/proba-prosto.py"""
import os, subprocess as sp, sys
# Centrum z profilem równym LOCALAPPDATA samo pobiera dawne wydania. Prawdziwy skrót używa własnego podkatalogu i tak samo robi ta próba.
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
ROOT = Path(__file__).resolve().parents[2]
START = """const {centrum}=await import('./one/delivery/centrum.mjs')
const c=await centrum({profil:process.env.LOCALAPPDATA+'/Centrum',start:async()=>{}});console.log('ADRES '+c.adres);process.stdin.on('end',()=>{c.zamknij();process.exit(0)}).resume()"""
zrzuty, l = os.getenv('BM_ZRZUTY'), []
def sprawdz(nazwa, ok, szczegol=''):
    l.append(bool(ok)); print(('OK  ' if ok else 'ŹLE ') + nazwa + (' · ' + str(szczegol) if szczegol else ''), flush=True)
def centrum():
    s = sp.Popen(['node', '--no-warnings', '--input-type=module', '-e', START], cwd=ROOT, stdin=sp.PIPE, stdout=sp.PIPE, text=True)
    for w in s.stdout:
        if w.startswith('ADRES'): return s, w.split()[1]
    raise SystemExit('Centrum nie wstało')
s, adres = centrum()
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM') or None); p = b.new_page(viewport={'width': 1100, 'height': 800}); pytania = []; klikow = [0]
        p.on('dialog', lambda d: (pytania.append('OKNO PRZEGLĄDARKI ' + d.message), d.accept()))
        def klik(nazwa):
            klikow[0] += 1; p.get_by_role('button', name=nazwa, exact=True).click()
            if p.locator('#pytanie[open]').count(): pytania.append(p.locator('#pytanie-tekst').inner_text()); p.get_by_role('button', name='Tak', exact=True).click()
        karta = lambda: p.locator('#p-stan').inner_text().replace('\n', ' ')
        stan = lambda t, s=60: expect(p.locator('#prosto')).to_contain_text(t, timeout=s * 1000)
        p.goto(adres); stan('BiegaMy One'); nr = p.locator('#p-nazwa').inner_text().split()[-1]
        sprawdz('na górze stoi numer nominowanego wydania, nie poprzedniego', nr in karta() and 'żadna, trwa odbiór' in karta(), nr)
        dom = next(Path(os.environ['LOCALAPPDATA'], 'Centrum', 'BiegaMy-Delivery').glob('PersonalII-*'), None)
        sprawdz('nic nie jest jeszcze zainstalowane', dom is None and 'jeszcze żadna' in karta())
        if zrzuty: p.screenshot(path=zrzuty + '/prosto-1.png')
        klik('PRZYGOTUJ I URUCHOM'); stan('działa', 600)
        sprawdz('pierwsze uruchomienie od otwarcia Centrum: jedno kliknięcie, bez logowania', klikow[0] == 1 and nr in p.locator('#p-nazwa').inner_text(), str(klikow[0]) + ' kliknięć')
        if zrzuty: p.screenshot(path=zrzuty + '/prosto-2.png')
        klik('Zatrzymaj BiegaMy'); stan('Gotowe do uruchomienia', 90); sprawdz('zatrzymanie pyta i zostawia dane', 'zapisane dane zostają' in pytania[-1].lower() and 'są, ostatnia zmiana' in karta())
        klik('Zrób kopię danych'); expect(p.locator('#komunikat')).to_contain_text('Kopia zrobiona', timeout=60000); sprawdz('kopia jest na karcie', 'nie ma jeszcze kopii' not in karta())
        klikow[0] = 0; klik('URUCHOM BIEGAMY'); stan('działa', 120); sprawdz('kolejne uruchomienie: jedno kliknięcie', klikow[0] == 1); klik('Zatrzymaj BiegaMy'); stan('Gotowe do uruchomienia', 90)
        klik('Wróć do danych z kopii'); expect(p.locator('#komunikat')).to_contain_text('Wróciły dane z kopii', timeout=60000); dom = next(Path(os.environ['LOCALAPPDATA'], 'Centrum', 'BiegaMy-Delivery').glob('PersonalII-*'))
        sprawdz('powrót do kopii zostawia obecne dane obok', len(list(dom.glob('studio-przed-*'))) == 1 and (dom / 'studio' / 'stan.json').exists())
        wczesniej = p.locator('#biegamy-wczesniej')
        if wczesniej.is_visible():
            tresc = p.evaluate("pytaniaProste['biegamy-wczesniej']()"); sprawdz('przed powrotem do starszej wersji jest mowa o Wiesławie i osobnych danych', 'Wiesław jest włączony' in tresc and 'osobne dane' in tresc, tresc)
        # Przygotowanie przerwane w połowie: dane bez rejestru. Dawniej każda następna próba kończyła się odmową.
        (dom / 'rejestr.json').rename(dom / 'rejestr.odlozony'); p.reload(); stan('Pierwsze uruchomienie'); klik('PRZYGOTUJ I URUCHOM'); stan('działa', 600)
        sprawdz('po przerwanym przygotowaniu to samo kliknięcie działa', (dom / 'rejestr.json').exists() and len(list(dom.glob('niedokonczone-*'))) == 1)
        klik('Zatrzymaj BiegaMy'); stan('Gotowe do uruchomienia', 90)
        sprawdz('pytania są w oknie Centrum, po polsku', pytania and not any('OKNO PRZEGLĄDARKI' in x for x in pytania), len(pytania)); b.close()
finally:
    s.stdin.close(); s.wait(60)
print(str(sum(l)) + '/' + str(len(l))); sys.exit(0 if all(l) else 1)
