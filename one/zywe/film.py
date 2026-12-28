"""Film z klubu Flagship: prawdziwy serwer, prawdziwe ekrany w Chromium, zmyśleni ludzie, symulowane maszyny. Bez głosu.
  python3 one/zywe/film.py <plik.mp4>
Wymaga Node 24, Playwright i ffmpeg. Klub powstaje od nowa w katalogu tymczasowym. Zegar klubu i przeglądarek jest przestawiony
na 17:40, bo o tej porze trwa największy ruch, a film można nagrać o dowolnej porze."""
from pathlib import Path
from subprocess import Popen, PIPE, STDOUT, run
from playwright.sync_api import sync_playwright, expect
import importlib.util, json, os, re, sys, tempfile, time, urllib.parse

TU = Path(__file__).parent
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location('lustro', TU.parent / 'convergence' / 'proba-lustra.py')
Q = importlib.util.module_from_spec(spec)
spec.loader.exec_module(Q)
P, M = Q.P, Q.M
spec = importlib.util.spec_from_file_location('flagship', TU.parent / 'convergence' / 'proba-flagship.py')
F = importlib.util.module_from_spec(spec)
spec.loader.exec_module(F)

class Kamera:
    """Przeglądarka, która nagrywa każdą kartę. Pamięta, kiedy nagranie się zaczęło."""
    def __init__(self, b, kat, zegar=''):
        self.b, self.kat, self.zegar = b, kat, zegar

    def new_context(self, **k):
        v = k['viewport']
        c = self.b.new_context(**k, record_video_dir=self.kat, record_video_size=v)
        if self.zegar:
            c.add_init_script(self.zegar)
        c.poczatek = time.time()
        return c

class Ujecie:
    def __init__(self, p):
        self.p, self.od, self.do = p, 0, 0

    def start(self):
        self.od = time.time() - self.p.context.poczatek

    def stop(self):
        self.do = time.time() - self.p.context.poczatek

def ff(*a):
    r = run(['ffmpeg', '-y', '-loglevel', 'error', *map(str, a)], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr

def przewin(p, ile, sekund):
    p.mouse.move(p.viewport_size['width'] * .6, p.viewport_size['height'] * .6)
    for _ in range(int(sekund * 20)):
        p.mouse.wheel(0, ile / (sekund * 20))
        p.wait_for_timeout(50)

def plansza(b, kat, nazwa, duze, male, pas=False):
    p = b.new_page(viewport={'width': 1920, 'height': 1080 if not pas else 120})
    p.set_content('<body style="margin:0;height:100vh;display:flex;flex-direction:column;justify-content:center;padding-left:%s;background:#060608;color:#fbf8ef;font-family:DejaVu Sans,sans-serif"><b></b><span style="color:#c9c7c0"></span></body>' % ('60px' if pas else '140px'))
    p.evaluate("""([d,m,pas])=>{const b=document.querySelector('b'),s=document.querySelector('span');b.textContent=d;s.textContent=m;b.style.fontSize=pas?'34px':'76px';s.style.fontSize=pas?'22px':'34px';s.style.marginTop=pas?'8px':'32px';if(!pas)document.body.style.borderLeft='24px solid #e8561e'}""", [duze, male, pas])
    plik = Path(kat) / (nazwa + '.png')
    p.screenshot(path=str(plik))
    p.close()
    return plik

NA = ['-c:v', 'libx264', '-crf', '23', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-r', '25', '-an']

def main():
    wynik = sys.argv[1]
    os.environ['TZ'] = 'Europe/Warsaw'
    time.tzset()
    t = time.localtime()
    o = round((17 * 60 + 40 - t.tm_hour * 60 - t.tm_min) * 60000)
    zegar = '{const P=Date;globalThis.Date=class extends P{constructor(...a){a.length?super(...a):super(P.now()+%d)}static now(){return P.now()+%d}}}' % (o, o)
    with tempfile.TemporaryDirectory(prefix='one-film-', ignore_cleanup_errors=True) as tmp:
        kat = Path(tmp)
        ujecia = []
        with sync_playwright() as pw:
            b = pw.chromium.launch(headless=True, executable_path=os.getenv('BM_CHROMIUM') or None)
            k = Kamera(b, str(kat / 'nagrania'), zegar)
            # Część pierwsza: Flagship na żywo.
            with Popen(['node', '--no-warnings', str(TU / 'start.mjs'), '--flagship'], env={**os.environ, 'BM_ZYWE': str(kat / 'klub'), 'NODE_OPTIONS': '--import=data:text/javascript,' + urllib.parse.quote(zegar, safe=''), 'TZ': 'Europe/Warsaw'}, stdin=PIPE, stdout=PIPE, stderr=STDOUT, text=True, encoding='utf-8') as s:
                try:
                    url = next(re.match(r'http://127\.0\.0\.1:\d+', l).group(0) for l in s.stdout if l.startswith('http://127.0.0.1:'))
                    w = F.wejdz(k, url, 'Flora', szer=1440, wys=720)
                    ekran = {u['nazwa']: u for u in json.loads((kat / 'klub' / 'urzadzenia.json').read_text())}['Ekran główny']
                    a = F.okno(k, url, 1440, 720)
                    a.goto(url + '/stanowisko')
                    a.evaluate("x=>localStorage.setItem('studio-urzadzenie',JSON.stringify(x))", {'zeton': ekran['zeton'], 'rola': 'ekran', 'nazwa': ekran['nazwa']})
                    a.reload()
                    P.ekran(w, 'Mapa')
                    for _ in range(40):
                        zajetych = len(re.findall('W użyciu', w.locator('.studio-ekran').inner_text()))
                        arena = a.locator('.studio-arena').count() > 0
                        print('zajętych stanowisk: %d, Arena: %s' % (zajetych, arena), flush=True)
                        if zajetych >= 12 and arena:
                            break
                        time.sleep(4)
                        P.ekran(w, 'Mapa')
                    def scena(p, duze, male, sekund, co=None):
                        u = Ujecie(p)
                        p.wait_for_timeout(500)
                        u.start()
                        co and co()
                        p.wait_for_timeout(sekund * 1000)
                        u.stop()
                        ujecia.append((u, duze, male))
                        print('ujęcie: ' + duze, flush=True)
                    P.ekran(w, 'Pulpit')
                    scena(w, 'Właścicielka zaczyna dzień', 'Pulpit: wejścia, zajęcia i kończące się karnety. Wiesław mówi najważniejsze.', 4, lambda: przewin(w, 700, 5))
                    P.ekran(w, 'Mapa')
                    scena(w, 'Cała sala na jednej mapie', 'Stan każdego stanowiska: kolor, ikona i słowo. Maszyny to symulatory.', 4, lambda: przewin(w, 500, 4))
                    scena(a, 'Ekran na sali', 'Arena: każdy ma własny cel, więc wygrywa udział, a nie prędkość.', 8)
                    P.ekran(w, 'Analizy')
                    scena(w, 'Finanse i ruch w klubie', 'Kwoty są zmyślone i ekran to mówi.', 4, lambda: przewin(w, 900, 5))
                    P.ekran(w, 'Wykorzystanie')
                    scena(w, 'Czego klub używa, a czego nie', 'Raport wykorzystania z ostatnich 28 dni.', 3, lambda: przewin(w, 600, 4))
                    t = F.wejdz(k, url, 'Lena', 'Zajęcia w studiu', 1440, 720)
                    P.ekran(t, 'Plany siłowe')
                    scena(t, 'Trenerka układa plany', 'Wyniki podopiecznej widać dopiero za jej zgodą.', 4, lambda: t.locator('summary', has_text='Ola').first.click())
                    P.ekran(w, 'Kreator klubu')
                    scena(w, 'Nowy klub w jednym kroku', 'Najpierw podgląd. Nic nie zapisuje się bez drugiego przycisku.', 4, lambda: (w.get_by_label('Nazwa klubu').fill('Flagship nad rzeką'), w.wait_for_timeout(1200), P.klik(w, 'Pokaż, co powstanie'), expect(w.get_by_role('heading', name='Powstanie')).to_be_visible(), przewin(w, 300, 1)))
                    P.ekran(w, 'Wiesław')
                    scena(w, 'Wiesław ma swój grafik', 'Najwyżej dwanaście godzin dziennie. Chłop ma już swoje lata.', 5)
                    assert not w.obce and not a.obce and not t.obce, (w.obce, a.obce, t.obce)
                    for p in (w, a, t):
                        p.context.close()
                finally:
                    s.stdin.close()
                    s.wait(timeout=30)
            # Część druga: jeden trening siłowy, telefon i lustro obok siebie.
            k.zegar = ''
            s, maszyny = P.serwer(), []
            try:
                w = P.wejdz(b, s, 'wiola')
                P.ekran(w, 'Wiesław')
                for d in ('Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob'):
                    for pole, v in ((' od', '10:00'), (' do', '20:00')):
                        w.get_by_label(d + pole, exact=True).fill(v)
                P.klik(w, 'Zapisz grafik Wiesława')
                expect(w.locator('.wieslaw-mowi')).to_have_text('Jestem w pracy.')
                l = lustro_nagrane(b, k, s, w)
                maszyny.append(Q.symulator_lustra(s, w))
                P.polecenie(s, 'wejscie k3')
                z = P.wejdz(k, s, 'k3', 'Moje studio', 480, 1040)
                P.ekran(z, 'Siła')
                g = P.sekcja(z, 'Gotowe treningi')
                g.locator('summary', has_text='Siła dla biegacza').click()
                d = g.locator('details', has_text='Siła dla biegacza').first
                M.pole(d, 'Gdzie zaczynasz', 'Smart Mirror')
                ul, uz = Ujecie(l), Ujecie(z)
                l.wait_for_timeout(1500)
                ul.start(), uz.start()
                l.wait_for_timeout(2500)
                P.klik(z, 'Zacznij trening', d)
                Q.etap(l, 'prezentacja')
                l.wait_for_timeout(7000)
                Q.dotkniecie(l, 'Zaczynam serię')
                Q.etap(l, 'seria')
                expect(l.locator('.studio-wielki')).to_have_text('5', timeout=40000)
                Q.dotkniecie(l, 'Koniec serii')
                Q.etap(l, 'zapis')
                l.wait_for_timeout(1500)
                l.locator('.studio-zapas').get_by_role('button', name='2', exact=True).click()
                l.wait_for_timeout(2000)
                Q.dotkniecie(l, 'Zapisz serię')
                Q.etap(l, 'przerwa')
                l.wait_for_timeout(6000)
                Q.dotkniecie(l, 'Zakończ trening')
                Q.etap(l, 'podsumowanie')
                l.wait_for_timeout(6000)
                ul.stop(), uz.stop()
                assert not P.obce and not P.bledy, (P.obce, P.bledy)
                for p in (l, z):
                    p.context.close()
            finally:
                for m in maszyny:
                    m.kill()
                s.stdin.close()
                s.wait(timeout=30)
            # Montaż: pas z podpisem pod każdym ujęciem, plansza na początku i na końcu.
            czesci = []
            def z_planszy(nazwa, duze, male, sekund):
                o = plansza(b, kat, nazwa, duze, male)
                ff('-loop', 1, '-t', sekund, '-i', o, '-vf', 'fade=in:0:12', *NA, kat / (nazwa + '.mp4'))
                czesci.append(kat / (nazwa + '.mp4'))
            z_planszy('start', 'BiegaMy Studio OS', 'Klub Flagship: 500 klientów, 26 osób zespołu, 56 stanowisk. Wszyscy są zmyśleni, maszyny symulowane.', 4)
            for i, (u, duze, male) in enumerate(ujecia):
                o = plansza(b, kat, 'pas%d' % i, duze, male, True)
                ff('-ss', round(u.od, 2), '-t', round(u.do - u.od, 2), '-i', u.p.video.path(), '-loop', 1, '-i', o, '-filter_complex', '[0:v]scale=1920:960:flags=lanczos,setsar=1[a];[a][1:v]vstack=shortest=1', *NA, '-t', round(u.do - u.od, 2), kat / ('u%d.mp4' % i))
                czesci.append(kat / ('u%d.mp4' % i))
            o = plansza(b, kat, 'pasl', 'Smart Mirror prowadzi serię po serii', 'Zaczyna i zatwierdza człowiek. Powtórzenia liczy symulator, lustro nie ocenia techniki.', True)
            czas = round(ul.do - ul.od, 2)
            ff('-ss', round(uz.od, 2), '-t', czas, '-i', z.video.path(), '-ss', round(ul.od, 2), '-t', czas, '-i', l.video.path(), '-loop', 1, '-i', o,
               '-filter_complex', '[0:v]scale=-2:880,setsar=1,pad=960:960:(ow-iw)/2:(oh-ih)/2:color=0x141416[z];[1:v]scale=-2:940,setsar=1,pad=960:960:(ow-iw)/2:(oh-ih)/2:color=0x141416[l];[z][l]hstack[g];[g][2:v]vstack=shortest=1', *NA, '-t', czas, kat / 'lustro.mp4')
            czesci.append(kat / 'lustro.mp4')
            z_planszy('koniec', 'Gotowe do pokazu', 'Pilotaż czeka na prawnika, niezależny odbiór i pierwszą prawdziwą maszynę.', 4)
            (kat / 'lista').write_text(''.join("file '%s'\n" % c for c in czesci))
            ff('-f', 'concat', '-safe', 0, '-i', kat / 'lista', '-c', 'copy', '-movflags', '+faststart', wynik)
            b.close()
    print('Film: ' + wynik)

def lustro_nagrane(b, k, s, w):
    """Lustro sparowane poza kadrem, a nagrywane w nowej karcie. Nagranie nie pokazuje kodu parowania."""
    p = P.urzadzenie(b, s, w, 'Smart Mirror', 'Lustro w sali', 'Smart Mirror', 1080, 1920)
    dane = p.evaluate("localStorage.getItem('studio-urzadzenie')")
    p.context.close()
    l = P.karta(k, s, 1080, 1920)
    l.goto(s.info['url'] + '/stanowisko')
    l.evaluate("x=>localStorage.setItem('studio-urzadzenie',x)", dane)
    l.reload()
    expect(l.get_by_role('heading', name='Wolne stanowisko')).to_be_visible()
    return l

if __name__ == '__main__':
    main()
