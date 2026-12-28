"""Długa sesja World bez dotykania ekranu: własna trasa przez tyle sektorów, ile mieści podany czas, brama za bramą.
Sprawdza, że żadna brama nie zatrzymuje jazdy, licznik się nie cofa i nie skacze, pamięć strony i obrazu nie rośnie, serwer zna każdą bramę,
a na koniec jest jedna meta. Dziennik prawdziwych treningów ma zostać nietknięty co do bajtu.
Ta próba używa dawnego laboratorium („Zawodnik 02”), które nie odnawia logowania i po trzydziestu minutach zamyka także grę. Dłuższą jazdę
sprawdza one/convergence/proba-dlugiej-sesji.py, na żywym studiu.
  BM_CHROMIUM=<chrome> python3 one/world/qa/dluga.py [minuty, najwyżej i domyślnie 25] [plik z odczytami.json]
"""
import json, os, sqlite3, subprocess, sys, tempfile, time
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ONE = Path(__file__).resolve().parents[2]
MINUTY = float(sys.argv[1]) if len(sys.argv) > 1 else 25
assert MINUTY <= 25, 'dawne laboratorium kończy sesję po 30 minutach, użyj one/convergence/proba-dlugiej-sesji.py'
RAPORT = Path(sys.argv[2]) if len(sys.argv) > 2 else None
# Rower z rytmem 120 pokonuje sektor w około 84 sekundy. Trasa może mieć najwyżej 50 sektorów (atlas.mjs).
SEKTOROW = max(2, min(50, round(MINUTY * 60 / 84)))
NAZWY = ['polska', 'iten', 'gory', 'morze', 'miasto', 'stadion']
SERWER = """import {serwer} from './one/serwer.mjs'
import {klub} from './one/klub.mjs'
import {seriaSQLite} from './one/seria-sqlite.mjs'
import {DatabaseSync} from 'node:sqlite'
const [,dir]=process.argv
const s=serwer(null,seriaSQLite(dir+'/serie.sqlite'),undefined,null,klub(dir+'/klub.sqlite'),null,new DatabaseSync(dir+'/heritage.sqlite',{timeout:5000}))
s.listen(0,'127.0.0.1',()=>console.log(s.address().port))
process.stdin.resume();process.stdin.on('end',()=>process.exit(0))"""
bledy, odczyty = [], []


def dziennik(dir):
    with sqlite3.connect(dir + '/serie.sqlite', timeout=5) as db:
        seria = db.execute('SELECT * FROM migawka').fetchall()
    with sqlite3.connect(dir + '/klub.sqlite', timeout=5) as db:
        return seria, db.execute('SELECT count(*) FROM aktywnosci').fetchone()[0]


def stan(dir):
    with sqlite3.connect(dir + '/heritage.sqlite', timeout=5) as db:
        w = db.execute('SELECT dane FROM u3_stan').fetchone()
    return json.loads(w[0]) if w else {}


with tempfile.TemporaryDirectory() as dir, sync_playwright() as pw:
    s = subprocess.Popen(['node', '--no-warnings', '--input-type=module', '-e', SERWER, dir], cwd=ONE.parent, stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
    url = 'http://127.0.0.1:' + s.stdout.readline().strip()
    b = pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM') or None, headless=True)
    p = b.new_page(viewport={'width': 830, 'height': 840})
    p.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url + '/') else (bledy.append(r.request.url), r.abort()))
    p.on('pageerror', lambda e: bledy.append(str(e)))
    p.set_default_timeout(15000)
    # Rzeczywiste odstępy wysłanych klatek World, również przez bramy.
    if RAPORT:
        p.add_init_script("""(()=>{
          const proto=WebGL2RenderingContext.prototype, oryginal=proto.fenceSync
          let ostatni=0,buf=[],kompilacje=0
          const kompiluj=proto.compileShader
          proto.compileShader=function(...args){kompilacje++;return kompiluj.apply(this,args)}
          proto.fenceSync=function(...args){
            const t=performance.now()
            if(ostatni)buf.push([Math.round((t-ostatni)*1000),kompilacje,this.canvas.dataset.trasa])
            ostatni=t;kompilacje=0
            return oryginal.apply(this,args)
          }
          window.odczytRamek=()=>{const a=buf;buf=[];return a}
        })()""")
        RAPORT.with_suffix('.jsonl').write_text('')
    p.goto(url)
    p.get_by_text('Zawodnik 02', exact=True).first.click()
    przed = dziennik(dir)
    p.get_by_text('World', exact=True).first.click()
    f = p.frame_locator('iframe[title=World]')
    expect(f.locator('#start')).to_be_enabled(timeout=40000)
    if not f.locator('#konfiguracja').evaluate('e=>e.open'): f.locator('#konfiguracja > summary').click()
    for pole, wartosc in [('#grafika', 'Potato'), ('#tryb', 'rower'), ('#naped', 'symulator'), ('#format', 'trening')]:
        f.locator(pole).select_option(wartosc)
    if not f.locator('#trasaPF').is_visible(): f.locator('#wybierzPF').click()
    f.locator('#atlas summary').click()
    f.locator('#marszruta').fill(''.join(str(i % 6 + 1) for i in range(SEKTOROW)))
    f.locator('#dodaj').click()
    expect(f.locator('#trasy button').first).to_be_visible()
    if not f.locator('#trasaPF').is_visible(): f.locator('#wybierzPF').click()
    f.locator('#atlas summary').click()
    f.locator('#start').click()
    f.locator('#kadencja').evaluate("e=>{e.value=e.max;e.dispatchEvent(new Event('input'))}")
    plotno, start, metry = f.locator('canvas'), time.monotonic(), 0
    while True:
        p.wait_for_timeout(5000)
        z = plotno.evaluate("""c=>({gra:document.body.classList.contains('gra'),info:document.querySelector('#info').textContent,m:parseInt(document.querySelector('#metry').textContent),
          trasa:c.dataset.trasa,pauza:c.dataset.pauza,opoznienie:c.dataset.opoznienie,pamiec:performance.memory.usedJSHeapSize,scena:JSON.parse(c.dataset.scena)})""")
        z['t'] = round(time.monotonic() - start, 1)
        if RAPORT:
            with RAPORT.with_suffix('.jsonl').open('a') as plik:
                plik.write(json.dumps(dict(**z,klatki=plotno.evaluate('c=>window.odczytRamek()')))+'\n')
            if len(odczyty)%12==0:print(z['t'],z['m'],z['trasa'],flush=True)
        if not z['gra']:
            break
        # Najszybszy rower ma 45 km/h. Skok licznika ponad to, albo cofnięcie, to błąd.
        assert metry <= z['m'] <= metry + 12.5 * (z['t'] - (odczyty[-1]['t'] if odczyty else 0) + 2), (metry, z['m'], z['t'])
        assert not z['pauza'], ('bieg stanął', z['pauza'], z['opoznienie'], z['m'], z['trasa'])
        metry = z['m']
        odczyty.append(z)
        if z['t'] > MINUTY * 60 * 2 + 120:
            raise AssertionError('sesja trwa dwa razy dłużej, niż powinna: %d m' % metry)
    assert 'Meta %d m' % (SEKTOROW * 800) in z['info'], z['info']
    for _ in range(50):
        d = stan(dir)
        if d.get('etap') is None:
            break
        p.wait_for_timeout(100)
    assert d['etap'] is None and d['trofea'] == [SEKTOROW] and sorted(d['odwiedzone']) == list(range(min(6, SEKTOROW))), d
    kolej = [z['trasa'] for i, z in enumerate(odczyty) if not i or z['trasa'] != odczyty[i - 1]['trasa']]
    assert kolej == [NAZWY[i % 6] for i in range(SEKTOROW)], kolej
    # Pamięć strony: najniższy odczyt po sprzątaniu w pierwszej i ostatniej ćwiartce. Obraz: ten sam sektor na początku i na końcu.
    n = max(1, len(odczyty) // 4)
    na_start, na_koniec = (min(z['pamiec'] for z in q) / 1e6 for q in (odczyty[:n], odczyty[-n:]))
    assert na_koniec <= na_start + 8, (na_start, na_koniec)
    ile = lambda zz: {t: max((z['scena']['geometries'], z['scena']['textures']) for z in zz if z['trasa'] == t) for t in {z['trasa'] for z in zz}}
    pierwsze, ostatnie = ile(odczyty[:len(odczyty) // 2]), ile(odczyty[len(odczyty) // 2:])
    if SEKTOROW >= 12:
        assert all(ostatnie[t][0] <= g + 3 and ostatnie[t][1] <= x + 3 for t, (g, x) in pierwsze.items()), (pierwsze, ostatnie)
    assert dziennik(dir) == przed, 'dziennik prawdziwych treningów się zmienił'
    assert not bledy, bledy
    if RAPORT:
        RAPORT.write_text(json.dumps(odczyty))
    b.close()
    s.stdin.close()
    s.wait()
print('Długa sesja World: %d s, %d m, %d sektorów, %d bram bez zatrzymania, pamięć strony %.0f i %.0f MB, dziennik nietknięty' % (z['t'], SEKTOROW * 800, SEKTOROW, SEKTOROW - 1, na_start, na_koniec))
