"""Wyprawa World na wspólnym wydaniu. Własna trasa w ulubionych, progresja z partnerem, przerwa, nagły koniec serwera, wznowienie z tego samego
odcinka, brama bez zatrzymania, meta i gablotka. Na koniec trzynaście zmian sektora bez przyrostu pamięci obrazu i umowa z silnikiem obrazu.
Baza leży w pliku, więc próba widzi to samo, co zobaczy serwer po ponownym starcie. Długie sektory skraca wpis w bazie: 770 m zamiast czekania.
  BM_CHROMIUM=<chrome> python3 one/world/qa/wyprawa.py [katalog na zrzuty]
"""
import json, os, re, signal, sqlite3, subprocess, sys, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ONE = Path(__file__).resolve().parents[2]
ZRZUTY = Path(sys.argv[1]) if len(sys.argv) > 1 else None
# timeout jak na prawdziwym serwerze (hosting/gospodarz.mjs): próba czyta plik w trakcie gry i zapis ma na nią poczekać, a nie przepaść.
SERWER = """import {serwer} from './one/serwer.mjs'
import {klub} from './one/klub.mjs'
import {seriaSQLite} from './one/seria-sqlite.mjs'
import {DatabaseSync} from 'node:sqlite'
const [,dir,port]=process.argv
const s=serwer(null,seriaSQLite(dir+'/serie.sqlite'),undefined,null,klub(dir+'/klub.sqlite'),null,new DatabaseSync(dir+'/heritage.sqlite',{timeout:5000}))
s.listen(Number(port),'127.0.0.1',()=>console.log(s.address().port))
process.stdin.resume();process.stdin.on('end',()=>process.exit(0))"""
SILNIK = """async()=>{
 const {gra,kadr,petla}=await import('/gra.mjs'),{krajobraz}=await import('/swiat.mjs')
 const c=document.querySelector('canvas'),g=gra(),sprawdz=(ok,opis)=>{if(!ok)throw Error(opis)}
 let w=krajobraz(c)
 const porty=['wybierz','przygotuj','rysuj','gotowa','jakosc','pora','rozmiar','zwolnij','info','szlak']
 sprawdz(petla===800&&w.opcje&&['kamera','pogoda','trener','stabilna'].every(k=>k in w.opcje),'opcje silnika')
 const stan=JSON.stringify(g.s)
 for(const id of ['polska','iten','gory','morze','miasto','stadion','polska']){
   const przed=c.dataset.trasa
   w.przygotuj(id);w.przygotuj(id)
   sprawdz(c.dataset.trasa===przed,'przygotowanie nie zmienia widoku')
   w=w.wybierz(id)
   sprawdz(c.dataset.trasa===id&&porty.every(k=>typeof w[k]==='function'),'sektor '+id)
   w.jakosc('Potato');w.rozmiar()
   const f=kadr(g,'klub'),z=f.naTrasie(2)
   sprawdz(Object.isFrozen(f)&&Object.isFrozen(f.s)&&f.s!==g.s,'kadr jest kopią')
   z.m=-999
   sprawdz(g.naTrasie(2).m!==-999,'kadr nie oddaje przeszkody gry')
   // Dziś gra tworzy przeszkodę za każdym razem od nowa. Obraz dostaje kopię także wtedy, gdy gra zacznie je pamiętać.
   const wspolna={m:1}
   sprawdz(kadr({...g,naTrasie:()=>wspolna},'klub').naTrasie(0)!==wspolna,'kadr oddaje kopię przeszkody')
   w.rysuj(f,0)
   sprawdz(JSON.stringify(g.s)===stan,'rysowanie nie zmienia gry')
   sprawdz(w.info().wywolania>0,'pusty obraz '+id)
 }
 w.zwolnij()
 return porty.length
}"""
bledy = []


def kroki(tekst):
    print('OK', tekst, flush=True)


def silnik(b):
    """Umowa z obrazem: te same funkcje w każdym sektorze i żadnej drogi, którą obraz mógłby zmienić wynik."""
    kod = "import {serwer} from './one/world/serwer.mjs'\nconst s=serwer().listen(0,'127.0.0.1',()=>console.log(s.address().port))\nprocess.stdin.resume();process.stdin.on('end',()=>process.exit(0))"
    with subprocess.Popen(['node', '--no-warnings', '--input-type=module', '-e', kod], cwd=ONE.parent, stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True) as s:
        url = 'http://127.0.0.1:' + s.stdout.readline().strip()
        p = b.new_page()
        p.route(url + '/', lambda r: r.fulfill(content_type='text/html', body='<canvas style="width:420px;height:340px"></canvas>'))
        p.goto(url + '/')
        assert p.evaluate(SILNIK) == 10
        p.close()
        s.stdin.close()


class Studio:
    """Jeden serwer na pliku. Nagły koniec to SIGKILL, a następny start ma ten sam port i te same pliki."""
    def __init__(self, dir):
        self.dir, self.port, self.s = dir, 0, None

    def start(self):
        self.s = subprocess.Popen(['node', '--no-warnings', '--input-type=module', '-e', SERWER, self.dir, str(self.port)], cwd=ONE.parent, stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
        self.port = int(self.s.stdout.readline())
        return 'http://127.0.0.1:%d' % self.port

    def padnij(self):
        self.s.send_signal(signal.SIGKILL)
        self.s.wait()

    def stan(self):
        with sqlite3.connect(self.dir + '/heritage.sqlite', timeout=5) as db:
            w = db.execute('SELECT dane FROM u3_stan').fetchone()
        return json.loads(w[0]) if w else {}

    def zmien(self, fn):
        with sqlite3.connect(self.dir + '/heritage.sqlite', timeout=5) as db:
            d = json.loads(db.execute('SELECT dane FROM u3_stan').fetchone()[0])
            fn(d)
            db.execute('UPDATE u3_stan SET dane=?', (json.dumps(d),))


with tempfile.TemporaryDirectory() as dir, sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM') or None, headless=True)
    silnik(b)
    kroki('umowa z silnikiem obrazu w siedmiu sektorach')
    st = Studio(dir)
    url = st.start()
    p = b.new_page(viewport={'width': 412, 'height': 860})
    p.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url + '/') else (bledy.append(r.request.url), r.abort()))
    p.on('pageerror', lambda e: bledy.append(str(e)))
    p.set_default_timeout(15000)
    f = p.frame_locator('iframe[title=World]')
    metry = lambda: int(f.locator('#metry').inner_text().split()[0])
    plotno = f.locator('canvas')

    def foto(nazwa):
        if ZRZUTY:
            ZRZUTY.mkdir(parents=True, exist_ok=True)
            p.screenshot(path=str(ZRZUTY / (nazwa + '.png')))

    def world():
        p.goto(url)
        p.get_by_text('Zawodnik 02', exact=True).first.click()
        p.get_by_text('World', exact=True).first.click()
        expect(f.locator('#start')).to_be_enabled(timeout=40000)
        if not f.locator('#konfiguracja').evaluate('e=>e.open'): f.locator('#konfiguracja > summary').click()
        f.locator('#naped').select_option('klawisze')
        f.locator('#grafika').select_option('Potato')
        plotno.evaluate("c=>{window.zdarzenia=[];addEventListener('czeslaw:world',e=>window.zdarzenia.push(e.detail))}")

    def czeslaw(*typy):
        # Zdarzenia dla Wiesława Live: kolejność i wyłącznie pola gry. Nic o osobie ani o jej planie.
        z = plotno.evaluate('c=>window.zdarzenia')
        assert z and all(sorted(x) == ['etap', 'metry', 'rola', 'sekundy', 'typ'] for x in z), z
        assert [x['typ'] for x in z if x['typ'] in typy] == list(typy), [x['typ'] for x in z]

    def nachodza(co, inne):
        for szer, wys in [(412, 860), (375, 667), (360, 780), (320, 640)]:
            p.set_viewport_size({'width': szer, 'height': wys})
            p.wait_for_timeout(150)
            if ZRZUTY:
                foto(co[1:] + '-%d' % szer)
            zle = f.locator('#hud').evaluate("""(h,[co,inne])=>{
              const r=e=>e.getBoundingClientRect(),z=r(document.querySelector(co)),na=b=>b.width&&z.left<b.right-1&&b.left<z.right-1&&z.top<b.bottom-1&&b.top<z.bottom-1
              const px=b=>[b.left,b.top,b.right,b.bottom].map(Math.round)
              return inne.flatMap(x=>[...document.querySelectorAll(x)].map(r).filter(na).map(b=>[x,px(b),px(z),innerWidth,innerHeight]))}""", [co, inne])
            assert not zle, (szer, wys, co, zle)
            # Przycisk pod innym panelem jest tylko obrazkiem, więc w środku każdego musi leżeć on sam.
            zle = f.locator('#hud').evaluate("""()=>[...document.querySelectorAll('#hud button,#pauza,#stop,#obraz')].filter(e=>e.offsetParent).filter(e=>{
              const b=e.getBoundingClientRect(),n=document.elementFromPoint((b.left+b.right)/2,(b.top+b.bottom)/2)
              return n!==e&&!e.contains(n)}).map(e=>e.id||e.textContent)""")
            assert not zle, ('zasłonięte', szer, wys, zle)
        p.set_viewport_size({'width': 412, 'height': 860})

    def biegne():
        przycisk = f.locator('[data-akcja=bieg]')
        przycisk.click()
        expect(przycisk).to_have_text('Bieg · sam')

    def ruszaj(przycisk):
        # Obraz liczony procesorem bywa wolny przy pierwszej klatce. Gra staje wtedy sama i prosi o wznowienie, a człowiek naciska „Wznów”.
        # Drugi powód jest tylko w próbie: sztuczne naciśnięcie bez ruchu palca przeglądarka oddaje czasem stronie pod ramką, a nie grze.
        f.locator(przycisk).click()
        for _ in range(5):
            p.wait_for_timeout(600)
            jeszcze = przycisk if przycisk != '#pauza' and f.locator(przycisk).is_visible() else '#pauza' if plotno.get_attribute('data-pauza') else None
            if not jeszcze:
                return
            print('  drugie naciśnięcie', jeszcze, 'pauza', repr(plotno.get_attribute('data-pauza')), 'klatka', plotno.get_attribute('data-opoznienie'), 'ms')
            f.locator(jeszcze).click()
        raise AssertionError('gra nie rusza, pauza %s, ostatnia klatka %s ms' % (plotno.get_attribute('data-pauza'), plotno.get_attribute('data-opoznienie')))

    def doczekaj(warunek, opis, sekund=60):
        # Postój z powodu wolnej klatki to zabezpieczenie gry, a nie jej błąd. Człowiek naciska „Wznów”, a próba o tym mówi.
        for _ in range(sekund * 5):
            if warunek():
                return
            if plotno.get_attribute('data-pauza') == 'klatka':
                print('  postój z wolnej klatki', plotno.get_attribute('data-opoznienie'), 'ms na', metry(), 'm')
                f.locator('#pauza').click()
            p.wait_for_timeout(200)
        raise AssertionError('%s: %d m, pauza %r, trasa %s, „%s”' % (opis, metry(), plotno.get_attribute('data-pauza'), plotno.get_attribute('data-trasa'), f.locator('#info').inner_text()))

    def przerwa():
        plotno.evaluate("c=>window.dispatchEvent(new Event('blur'))")
        expect(plotno).to_have_attribute('data-pauza', 'widok')

    def zapis(warunek, opis):
        for _ in range(40):
            s = st.stan()
            if warunek(s):
                return s
            p.wait_for_timeout(100)
        raise AssertionError(opis + ': ' + json.dumps(s))

    # Własna trasa. Sektory, które nie sąsiadują, dostają wyjaśnienie zamiast zapisu.
    world()
    if not f.locator('#trasaPF').is_visible(): f.locator('#wybierzPF').click()
    f.locator('#atlas summary').click()
    f.locator('#marszruta').fill('14')
    f.locator('#dodaj').click()
    expect(f.locator('#kronika')).to_contain_text('muszą sąsiadować')
    assert not st.stan().get('ulubione')
    f.locator('#marszruta').fill('123')
    f.locator('#dodaj').click()
    expect(f.locator('#trasy button').first).to_have_text('1 → 2 → 3')
    expect(f.locator('#profil')).to_contain_text('Twoja trasa: 1 → 2 → 3')
    assert zapis(lambda s: s.get('ulubione'), 'ulubione')['ulubione'] == [[0, 1, 2]]
    if not f.locator('#trasaPF').is_visible(): f.locator('#wybierzPF').click()
    f.locator('#atlas summary').click()
    kroki('własna trasa w ulubionych')

    # Progresja z partnerem. Przerwa zapamiętuje metr, czas i odcinek planu.
    f.locator('#format').select_option('progresja')
    f.locator('#partner').select_option('3')
    f.locator('#tryb').select_option('trening')
    ruszaj('#start')
    biegne()
    f.locator('#nastawa').evaluate("e=>{e.value=e.max;e.dispatchEvent(new Event('input'))}")
    expect(f.locator('#roznica')).to_contain_text('Partner (sym.)')
    doczekaj(lambda: re.match('Progresja ', f.locator('#roznica').inner_text()), 'odcinek progresji')
    # Na telefonie opis odcinka nie wchodzi pod inne kontrolki.
    nachodza('#zegar', ['#obraz', '#swiatlo', '#regulator', '#dalej', '#przyciski'])
    nachodza('#regulator', ['.trener', '#przyciski button', '#dalej', '#swiatlo'])
    nachodza('.trener', ['#przyciski', '#zegar', '#dalej'])
    foto('progresja')
    przerwa()
    s = zapis(lambda s: s.get('etap') and s['etap'].get('punkt'), 'przerwa')
    e = s['etap']
    assert e['punkt']['m'] >= 100 and e.get('kursor') and e['kursor']['nr'] == 1 and e['cel'] == [0, 1, 2] and e['droga'] == [0] and e['n'] == 3, e
    kroki('przerwa zapisana na %d m, odcinek %d' % (e['punkt']['m'], e['kursor']['nr']))

    # Serwer pada w trakcie. Gra biegnie dalej w tej karcie i mówi, że archiwum nie odpowiada. Wcześniejszy zapis zostaje cały.
    # Osiem sekund to cztery kontrole dostępu bez odpowiedzi. Każdy inny ekran zamyka się po drugiej, gra zostaje.
    st.padnij()
    ruszaj('#pauza')
    p.wait_for_timeout(8000)
    if plotno.get_attribute('data-pauza') == 'klatka':
        ruszaj('#pauza')
    for _ in range(40):
        dalej = metry()
        if dalej > e['punkt']['m']:
            break
        p.wait_for_timeout(250)
    assert dalej > e['punkt']['m'], (dalej, e['punkt']['m'], plotno.get_attribute('data-pauza'), plotno.get_attribute('data-opoznienie'))
    expect(p.locator('body > aside')).to_contain_text('Nie ma połączenia. Gra biegnie dalej.')
    przerwa()
    expect(p.get_by_text('Archiwum World niedostępne. Gra działa w tej sesji.')).to_be_visible()
    url = st.start()
    assert st.stan() == s
    world()
    expect(f.locator('#atlas')).to_contain_text('1 → 2 → 3')
    ruszaj('#wznow')
    expect(plotno).to_have_attribute('data-trasa', 'polska')
    m = metry()
    assert int(e['punkt']['m']) <= m <= int(e['punkt']['m']) + 15, m
    expect(f.locator('#roznica')).to_contain_text(re.compile(r'^Progresja '))
    kroki('nagły koniec serwera: wznowienie na %d m w tym samym odcinku' % m)

    # Brama w biegu: bez zatrzymania, bez drugiego naciśnięcia i bez skoku licznika.
    przerwa()
    zapis(lambda s: s['etap']['punkt']['m'] >= m, 'druga przerwa')
    st.zmien(lambda d: d['etap']['punkt'].update(m=770, t=300))
    world()
    ruszaj('#wznow')
    biegne()
    f.locator('#nastawa').evaluate("e=>{e.value=e.max;e.dispatchEvent(new Event('input'))}")
    wybrane = f.locator('#rozwidlenie button[aria-pressed=true]')
    doczekaj(lambda: wybrane.count() and 'Iten' in wybrane.inner_text(), 'rozwidlenie przed bramą')
    nachodza('#rozwidlenie', ['#zegar', '#regulator', '.trener', '#przyciski', '#dalej', '#swiatlo'])
    foto('rozwidlenie')
    expect(plotno).to_have_attribute('data-trasa', 'iten', timeout=60000)
    expect(f.locator('[data-akcja=bieg]')).to_have_text('Bieg · sam')
    for _ in range(60):
        m = metry()
        if m > 805:
            break
        p.wait_for_timeout(250)
    assert 805 < m < 860 and f.locator('#pauza').inner_text() == 'Pauza' and not plotno.get_attribute('data-pauza'), (m, plotno.get_attribute('data-pauza'), plotno.get_attribute('data-opoznienie'))
    foto('za-brama')
    s = zapis(lambda s: s['etap'] and not s['etap'].get('punkt'), 'brama')
    assert s['odwiedzone'] == [0] and s['etap']['droga'] == [0] and 'trofea' not in s, s
    czeslaw('wznowienie', 'rozwidlenie', 'odcinek', 'wznowienie')
    kroki('brama bez zatrzymania, licznik %d m' % m)

    # Meta wyprawy: jedno trofeum, nie ma już czego wznawiać, a powtórka mety nie dopisuje drugiego.
    przerwa()
    zapis(lambda s: s['etap'] and s['etap'].get('punkt') and s['etap']['droga'] == [0, 1], 'przerwa w drugim sektorze')
    st.zmien(lambda d: d['etap'].update(droga=[0, 1, 2], punkt={'m': 780, 't': 300}))
    for proba in range(2):
        world()
        ruszaj('#wznow')
        biegne()
        doczekaj(lambda: 'Meta 2400 m' in f.locator('#info').inner_text(), 'meta')
        expect(f.locator('#wznow')).to_be_hidden()
        s = zapis(lambda s: s['etap'] is None, 'meta')
        assert s['trofea'] == [3] and s['odwiedzone'] == [0, 1, 2], s
        czeslaw('wznowienie', 'odcinek', 'meta')
        if not proba:
            kopia = dict(e, droga=[0, 1, 2], punkt={'m': 780, 't': 300})
            st.zmien(lambda d: d.update(etap=kopia))
    foto('meta')
    p.goto(url)
    p.get_by_text('Zawodnik 02', exact=True).first.click()
    p.get_by_text('Wyzwania', exact=True).first.click()
    gablotka = p.get_by_text('Gablotka wypraw · tylko World')
    expect(gablotka).to_be_visible()
    foto('gablotka')
    kroki('meta: jedno trofeum mimo powtórki, gablotka je pokazuje')

    # Sieć znika w połowie biegu i wraca po mecie. Wynik czeka na ekranie i zapisuje się raz, bez niczyjej pomocy.
    world()
    f.locator('#tryb').select_option('trening')
    ruszaj('#start')
    biegne()
    for _ in range(80):
        if metry() >= 20:
            break
        p.wait_for_timeout(250)
    p.context.set_offline(True)
    p.wait_for_timeout(6000)
    f.locator('#stop').click()
    expect(p.get_by_text(re.compile(r'Nie ma połączenia\. Wynik \d+ m zapisze się, gdy wróci'))).to_be_visible()
    przed = st.stan()
    p.context.set_offline(False)
    expect(p.get_by_text(re.compile(r'Wynik wirtualny zapisany · \d+ pkt · \d+ m'))).to_be_visible(timeout=20000)
    expect(p.locator('body > aside')).not_to_contain_text('Nie ma połączenia', timeout=10000)
    bledy[:] = [x for x in bledy if not x.startswith(url)]
    kroki('bez sieci od połowy biegu do mety: gra zostaje, a wynik zapisuje się po jej powrocie')

    # Usunięta ulubiona trasa nie wraca, a wielokrotna zmiana sektora nie zbiera tekstur ani brył.
    world()
    if not f.locator('#trasaPF').is_visible(): f.locator('#wybierzPF').click()
    f.locator('#atlas summary').click()
    f.get_by_label('Usuń trasę 1 → 2 → 3').click()
    expect(f.locator('#trasy button')).to_have_count(0)
    assert zapis(lambda s: not s.get('ulubione'), 'usunięcie')['ulubione'] == []
    if not f.locator('#trasaPF').is_visible(): f.locator('#wybierzPF').click()
    f.locator('#atlas summary').click()
    pomiary = []
    for i in range(13):
        f.locator('#szlak').select_option(index=i % 6)
        p.wait_for_timeout(150)
        pomiary.append(plotno.evaluate('c=>JSON.parse(c.dataset.scena)'))
    assert pomiary[12]['textures'] <= pomiary[6]['textures'] and pomiary[12]['geometries'] <= pomiary[6]['geometries'] + 1, pomiary
    kroki('13 zmian sektora, tekstury %d, bryły %d' % (pomiary[12]['textures'], pomiary[12]['geometries']))
    assert not bledy, bledy
    b.close()
    st.s.stdin.close()
    st.s.wait()
print('Wyprawa World: wszystko się zgadza')
