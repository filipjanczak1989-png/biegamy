"""Wymiana service workera dokładnie wtedy, gdy strona z niego korzysta. Chrome zostawia wówczas następcę w kolejce, a najbliższe przejście do innego
ekranu utyka aż do ponownego stuknięcia. To pomiar, nie bramka, bo trafienie jest losowe: porównuje następcę, następcę z jedną prośbą o wpuszczenie
i zwykłą nową wersję starej aplikacji. Dawny worker jest prawdziwy (sw.js z repozytorium), strony zastępcze. Argumenty: liczba prób każdego
wariantu i opcjonalnie inny sw.js starej aplikacji, na przykład z gałęzi z poprawką."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, re, sys, threading

ILE, NARAZ, INNY = int(sys.argv[1]) if len(sys.argv) > 1 else 48, 6, sys.argv[2] if len(sys.argv) > 2 else None
TU = Path(__file__).parent
stary, nastepca = (TU / '../../../sw.js').read_text(), (TU / 'sw.js').read_text()

def zamien(tresc, wzor, na):
    nowa, ile = re.subn(wzor, na, tresc)
    assert ile == 1, wzor
    return nowa

def nowa_wersja(tresc):
    return zamien(krotki(tresc), r"(const CACHE_VERSION *= *'[^']+)'", r"\1-nowa'")

def krotki(tresc):
    return zamien(tresc, r'const PRECACHE_URLS = \[[\s\S]*?\n\];', "const PRECACHE_URLS = ['/'];")

WARIANTY = {
    'następca': nastepca,
    'następca z jedną prośbą': zamien(nastepca, r'setTimeout\(\(\)=>self\.skipWaiting\(\),\d+\);', ''),
    'nowa wersja starej aplikacji': nowa_wersja(stary),
    **({'nowa wersja z podanego pliku': nowa_wersja(Path(INNY).read_text())} if INNY else {}),
}
stary = krotki(stary)
worker = [stary]

class Serwer(ThreadingHTTPServer):
    def handle_error(self, *a): pass  # przeglądarka zamknęła połączenie

class Strona(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        sw = self.path == '/sw.js'
        tresc = (worker[0] if sw else '<!doctype html><title>Ekran</title><script>navigator.serviceWorker.register("/sw.js")</script>').encode()
        self.send_response(200)
        for k, v in (('Content-Type', 'text/javascript' if sw else 'text/html'), ('Content-Length', str(len(tresc))), ('Cache-Control', 'no-cache')):
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(tresc)

# Przez pół sekundy wymiany strona pyta dawnego workera co kilka milisekund. Potem cisza, w której następca powinien już wejść.
WYMIANA = """() => {window.wKolejce = new Promise(async ok => {
    const r = await navigator.serviceWorker.getRegistration()
    const pytania = setInterval(() => navigator.serviceWorker.controller.postMessage({type: 'BM_WERSJA'}, [new MessageChannel().port2]), 2 + Math.random() * 10)
    setTimeout(() => r.update(), Math.random() * 20)
    setTimeout(() => clearInterval(pytania), 500)
    setTimeout(() => ok(!!r.waiting), 4500)
})}"""
GOTOWY = "!!navigator.serviceWorker.controller && caches.keys().then(n => n.some(x => x.endsWith('-static')))"

serwer = Serwer(('127.0.0.1', 0), Strona)
threading.Thread(target=serwer.serve_forever, daemon=True).start()
url, wyniki = f'http://localhost:{serwer.server_port}/', {}
with sync_playwright() as pw:
    b = pw.chromium.launch(headless=True, executable_path=os.environ.get('BM_CHROMIUM') or None)
    for nazwa, nowy in WARIANTY.items():
        kolejka, utknely, ponowne = 0, 0, []
        for _ in range(ILE // NARAZ):
            worker[0], karty = stary, [b.new_context().new_page() for _ in range(NARAZ)]
            for p in karty:
                p.goto(url)
                while not p.evaluate(GOTOWY):
                    p.wait_for_timeout(30)
            worker[0] = nowy
            for p in karty:
                p.evaluate(WYMIANA)
            for p in karty:
                kolejka += p.evaluate('window.wKolejce')
            for p in karty:
                try:
                    p.reload(timeout=4000)
                except Exception:
                    utknely += 1
                    p.goto(url + '?drugi-raz', timeout=4000)  # drugie stuknięcie ma działać od razu
                p.context.close()
        wyniki[nazwa] = utknely
        print(f'{nazwa}: prób {ILE // NARAZ * NARAZ}, następca w kolejce {kolejka}, przejście utknęło {utknely}, drugie stuknięcie działa zawsze', flush=True)
    print('Chrome', b.version)
    b.close()
if not wyniki['następca z jedną prośbą']:
    sys.exit('Pomiar tym razem w nic nie trafił. Uruchom go jeszcze raz albo z większą liczbą prób.')
sys.exit(1 if wyniki['następca'] or wyniki.get('nowa wersja z podanego pliku') else 0)
