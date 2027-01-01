"""Zdjęcia prosto z telefonu w społeczności, w prawdziwym Chromium i na prawdziwym serwerze. Sprawdzamy, co naprawdę wychodzi z urządzenia:
rozmiar, brak miejsca wykonania i obrót. Potem to samo zdjęcie musi przyjąć izolowany dekoder serwera."""
from pathlib import Path
from subprocess import Popen, PIPE
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageOps
import base64, io, json, os, sys, time

KORZEN = Path(__file__).parent.parent.parent
LIMIT = 1048576
wyniki = []

def krok(nazwa, ok, szczegol=''):
    wyniki.append(bool(ok))
    print('OK ' if ok else 'BŁĄD ', nazwa, szczegol, flush=True)

def scena(w, h, ziarno=18):
    """Widok podobny do zdjęcia: przejścia, szum matrycy i czerwony znak w lewym górnym rogu."""
    kanaly = [Image.linear_gradient('L').rotate(k).resize((w, h)) for k in (0, 90, 180)]
    kopia = [Image.blend(k, Image.effect_noise((w // 2, h // 2), 90).resize((w, h)), ziarno / 100) for k in kanaly]
    im = Image.merge('RGB', kopia)
    ImageDraw.Draw(im).rectangle((0, 0, w // 4, h // 4), fill=(230, 20, 20))
    return im

def exif(obrot):
    e = Image.Exif()
    e[0x0112] = obrot
    e[0x010F] = 'Telefon probny'
    gps = e.get_ifd(0x8825)
    gps.update({1: 'N', 2: (52.0, 13.0, 41.0), 3: 'E', 4: (17.0, 16.0, 30.0)})
    return e

def przygotuj(kat):
    pion = scena(3000, 4000)
    pion.rotate(90, expand=True).save(kat / 'telefon.jpg', quality=95, exif=exif(6))
    scena(8160, 6120, 10).save(kat / 'duze.jpg', quality=90, exif=exif(1))
    scena(12000, 2500).save(kat / 'panorama.jpg', quality=92)
    Image.effect_noise((4000, 3000), 120).convert('RGB').save(kat / 'szum.jpg', quality=95)
    zrzut = scena(1440, 3120, 4).convert('RGBA')
    zrzut.putalpha(ImageOps.invert(Image.linear_gradient('L')).resize(zrzut.size))
    zrzut.save(kat / 'zrzut.png', compress_level=1)
    scena(1600, 1200, 8).save(kat / 'maly.jpg', quality=80, exif=exif(1))
    scena(1600, 1200, 8).save(kat / 'galeria.webp', quality=80)
    Image.new('RGB', (12000, 9000), (40, 90, 60)).save(kat / 'olbrzym.jpg', quality=60)
    (kat / 'inny.heic').write_bytes(b'\0\0\0\x18ftypheic' + b'\0' * 4000)
    with (kat / 'ciezki.jpg').open('wb') as f:
        f.write((kat / 'maly.jpg').read_bytes())
        f.truncate(41 * LIMIT)

with TemporaryDirectory() as tymczasowy, Popen(['node', '--no-warnings', 'one/heritage/proba-foto.mjs'], cwd=KORZEN, stdin=PIPE, stdout=PIPE, text=True) as serwer:
    try:
        kat = Path(tymczasowy)
        przygotuj(kat)
        url = serwer.stdout.readline().strip()
        with sync_playwright() as pw:
            b = pw.chromium.launch(headless=os.environ.get('BM_OKNO') != '1', executable_path=os.environ.get('BM_CHROMIUM') or None)
            p = b.new_page(viewport={'width': 390, 'height': 844})
            bledy, wyslane, odpowiedzi = [], [], []
            p.on('pageerror', lambda e: bledy.append(str(e)))
            p.on('request', lambda r: wyslane.append(json.loads(r.post_data)['q']['jpeg']) if r.url.endswith('/v1/foto') else None)
            p.on('response', lambda r: odpowiedzi.append(r.status) if r.url.endswith('/v1/foto') else None)
            p.route('**/*', lambda r: r.continue_() if r.request.url.startswith((url, 'data:')) else r.abort())
            przycisk = lambda t: p.get_by_role('button', name=t, exact=True)

            def klik(t):
                przycisk(t).click()
                for _ in range(100):
                    if p.evaluate("!document.querySelector('main').inert"):
                        return
                    p.wait_for_timeout(50)

            def wybierz(plik):
                """Nowy wpis i jeden plik. Zwraca czas do gotowości albo None, gdy strona odmówiła."""
                p.get_by_label('Nowy wpis').fill('Bieg ' + plik)
                klik('Dodaj wpis')
                p.get_by_text('Dodaj zdjęcie', exact=True).first.click()
                od = time.monotonic()
                p.get_by_label('Wybierz zdjęcie', exact=True).first.set_input_files(kat / plik)
                for _ in range(600):
                    if przycisk('Wyślij do moderacji').first.is_enabled():
                        return round((time.monotonic() - od) * 1000)
                    if any(x in opis() for x in ['Wybierz', 'Nie można', 'Nie udało', 'przekracza', 'Błąd']):
                        return None
                    p.wait_for_timeout(50)

            opis = lambda: p.locator('details[open] [role=status]').first.inner_text()
            zwin = lambda: p.locator('details[open] summary', has_text='Dodaj zdjęcie').first.click()

            p.goto(url)
            p.locator('main button', has_text='Zawodnik 02').click()
            for t in ['Wczytaj dwie próbki', 'To ten sam trening', 'Profil']:
                klik(t)
            p.get_by_label('Moja nazwa').fill('Anna')
            p.get_by_label('Widoczność').select_option('publiczny')
            klik('Zapisz profil')
            klik('Wróć do tygodnia')
            klik('Społeczność')
            if '--telefon' in sys.argv:
                p.context.new_cdp_session(p).send('Emulation.setCPUThrottlingRate', {'rate': 6})
            for plik, opisany, rozmiar in [
                ('telefon.jpg', 'zdjęcie 12 Mpx z telefonu, bokiem', (1440, 1920)), ('duze.jpg', 'zdjęcie 50 Mpx', (1920, 1440)),
                ('panorama.jpg', 'panorama', (1920, 400)), ('szum.jpg', 'nocne zdjęcie z samym szumem', None),
                ('zrzut.png', 'zrzut ekranu PNG', (886, 1920)), ('galeria.webp', 'obraz WebP z galerii', (1600, 1200)), ('maly.jpg', 'małe zdjęcie', (1600, 1200))]:
                mb = round((kat / plik).stat().st_size / LIMIT, 1)
                ms = wybierz(plik)
                if ms is None:
                    krok(opisany + ' · ' + str(mb) + ' MB', False, '· odmowa: ' + opis())
                    zwin()
                    continue
                klik('Wyślij do moderacji')
                bajty = base64.b64decode(wyslane[-1])
                im = Image.open(io.BytesIO(bajty))
                r, g, b_ = im.convert('RGB').getpixel((im.width // 10, im.height // 10))
                krok(opisany + ' · ' + str(mb) + ' MB', odpowiedzi[-1] == 200, f'· wysłano {im.width}x{im.height}, {len(bajty) // 1024} KB, przygotowanie {ms} ms, serwer {odpowiedzi[-1]}')
                krok('  mieści się w limicie serwera i nie niesie miejsca ani modelu telefonu', im.format == 'JPEG' and len(bajty) <= LIMIT and not im.getexif() and b'Exif' not in bajty)
                if rozmiar:
                    krok('  właściwy obrót i proporcje', abs(im.width - rozmiar[0]) <= 1 and abs(im.height - rozmiar[1]) <= 1 and r > 180 and g < 120, str(im.size) + str((r, g, b_)))
                if plik.endswith('.png'):
                    krok('  przezroczyste tło jest białe, nie czarne', min(im.convert('RGB').getpixel((im.width // 2, im.height - 3))) > 240)
            for plik, opisany, slowo in [('olbrzym.jpg', 'zdjęcie 108 Mpx', 'pikseli'), ('ciezki.jpg', 'plik 41 MB', '40 MB'), ('inny.heic', 'format nieznany przeglądarce', 'Wybierz plik JPEG')]:
                ile = len(wyslane)
                ms = wybierz(plik)
                krok(opisany + ' · odmowa ze zrozumiałym powodem', ms is None and slowo in opis() and len(wyslane) == ile, '· ' + opis())
                zwin()
            krok('bez błędów na stronie', not bledy, str(bledy[:2]))
            b.close()
    finally:
        serwer.terminate()
print('ZDJĘCIA', sum(wyniki), 'z', len(wyniki))
sys.exit(0 if wyniki and all(wyniki) else 1)
