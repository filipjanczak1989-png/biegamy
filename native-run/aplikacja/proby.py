"""Próby ekranu treningu w Chromium na stanach z silnika w Kotlinie. Most jest podstawiony, pomiar nie. To nie jest odbiór telefonu.
python3 native-run/aplikacja/proby.py <katalog zasobów> <klatki.json> <katalog wyników>"""
import functools, http.server, json, os, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

zasoby, klatki, out = sys.argv[1], json.loads(Path(sys.argv[2]).read_text()), Path(sys.argv[3])
out.mkdir(parents=True, exist_ok=True)
CSP = "default-src 'self'; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; worker-src 'none'"
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self): self.send_header('Content-Security-Policy', CSP); super().end_headers()
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=zasoby))
threading.Thread(target=srv.serve_forever, daemon=True).start()
MOST = """(k=>{const s={klatki:k,bieg:null,i:0,glos:{wlaczony:false,stan:null},przerwana:null,sesje:{},blad:null,zdrowie:{ciszaMs:400,lokalizacja:true},polecenia:[],odmow:null};globalThis.__s=s
const ID='00000000-0000-4000-8000-0000000000aa',proba={pierwszyOdczytMs:0,lukaGpsMs:1000,ciszaDziennikaMs:1000,odczytow:600,przerw:0,przerwaMs:0,bateriaStart:80,bateriaKoniec:77,komunikatow:9,wypowiedzianych:9}
s.klatka=()=>{const x=structuredClone(s.klatki[s.bieg].klatki[s.i]);x.sesja=ID;if(s.pauza){x.stan='pauza';x.sygnal=null;x.tempoChwilowe=null;if(x.szczegoly.odcinek)x.szczegoly.odcinek.wobecCelu=null}else if(x.stan==='zakonczona')x.stan='trwa';return x}
const zapisz=(id=ID)=>{const g=s.klatki[s.bieg],x=structuredClone(g.klatki.at(-1));s.sesje[id]={zapis:'zakonczona',utc:g.utc,rodzaj:g.opis.rodzaj,stan:x,proba:{...proba,przerw:x.przerwy.length,przerwaMs:x.przerwy.reduce((n,p)=>n+p.ms,0)}};s.bieg=null}
globalThis.__ost=()=>s.polecenia.filter(x=>x.typ!=='wysylka').at(-1);globalThis.NativeRun={wyslij(j){const q=JSON.parse(j),ok=(x={})=>JSON.stringify({v:1,ok:true,...x});if(q.typ!=='stan')s.polecenia.push(q);if(s.odmow&&q.typ!=='stan')return JSON.stringify({v:1,ok:false,powod:s.odmow})
switch(q.typ){case 'stan':return ok({stan:s.bieg?s.klatka():null,opis:s.bieg?s.klatki[s.bieg].opis:null,przerwana:s.bieg?null:s.przerwana,zdrowie:s.bieg?s.zdrowie:null,blad:s.blad,glos:s.glos})
case 'start':s.bieg={Interwały:'interwaly',Spacer:'spacer'}[q.rodzaj]??'pauza';s.i=0;s.pauza=false;return ok()
case 'pauza':s.pauza=true;return ok();case 'wznow':s.pauza=false;return ok();case 'okrazenie':return ok()
case 'zakoncz':zapisz();return ok();case 'glos':s.glos={wlaczony:q.wlaczony,stan:'gotowy'};return ok()
case 'oAplikacji':return ok({aplikacja:{wersja:'0.3-lab',kod:3,podpis:'ab12'.repeat(16),android:'13',telefon:'samsung SM-M127F'}})
case 'kopia':case 'przywroc':case 'podsumowanie':return ok()
case 'wysylka':return ok({wysylka:{polaczenie:s.polaczenie??null,sesje:s.wyslane??{}}});case 'polacz':s.polaczenie={adres:'https://one.test.ts.net',nazwa:'Filip'};return ok();case 'rozlacz':s.polaczenie=null;return ok();case 'otworzOne':return ok()
case 'wyslij':s.wyslane={...s.wyslane,[q.sesja]:{stan:'oczekuje',powod:'brak-polaczenia-z-one'}};return ok()
case 'sesje':return ok({sesje:Object.entries(s.sesje).map(([sesja,t])=>({sesja,utc:t.utc,rodzaj:t.rodzaj,stan:t.zapis,metryZmierzone:t.stan?.metryZmierzone,metrySzacowane:t.stan?.metrySzacowane,czasAktywnyMs:t.stan?.czasAktywnyMs}))})
case 'trening':return ok({trening:s.sesje[q.sesja]??{zapis:'przerwana',stan:s.klatki.przerwa.klatki[8],proba}})
case 'wznowPrzerwana':s.przerwana=null;s.bieg='przerwa';s.i=s.klatki.przerwa.klatki.length-3;return ok()
case 'zakonczPrzerwana':s.bieg='przerwa';zapisz(q.sesja);s.przerwana=null;return ok();case 'wycofaj':delete s.sesje[q.sesja];if(s.przerwana===q.sesja)s.przerwana=null;return ok()}}}})""" + '(' + json.dumps(klatki) + ')'
zle, ile = [], 0
def proba(co, ok, szczegol=''):
    global ile
    ile += 1
    if not ok: zle.append(co)
    print(('OK  ' if ok else 'ŹLE ') + co + (' · ' + str(szczegol) if szczegol != '' else ''))
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None, args=['--no-sandbox'])
    def nowa(w=390, h=844, **kw):
        c = br.new_context(viewport=dict(width=w, height=h), locale='pl-PL', timezone_id='Europe/Warsaw', has_touch=True, **kw); c.add_init_script(MOST); p = c.new_page()
        p.set_default_timeout(4000); p.bledy = []; p.on('pageerror', lambda e: p.bledy.append(str(e))); p.on('console', lambda m: p.bledy.append(m.text) if m.type == 'error' and 'favicon' not in m.location.get('url', '') else None)
        p.goto(f'http://127.0.0.1:{srv.server_port}/index.html'); return p
    def klik(p, *a):
        for x in a: p.locator(f'[data-a="{x}"]').click()
    def klatka(p, i): p.evaluate('i=>{__s.i=i;document.dispatchEvent(new Event("visibilitychange"))}', i)
    tekst = lambda p: p.inner_text('body')
    zdj = lambda p, n: p.screenshot(path=str(out / (n + '.png')))
    def audyt(p):
        return p.evaluate("""()=>({szer:document.documentElement.scrollWidth-innerWidth,wys:document.documentElement.scrollHeight-innerHeight,male:[...document.querySelectorAll('main button')].filter(b=>b.offsetHeight<44||b.offsetWidth<44).map(b=>b.innerText),puste:[...document.querySelectorAll('main .big,main .num')].filter(x=>!x.textContent).length,zle:/undefined|NaN|\\[object|null/.test(document.body.innerText)})""")
    # 1. Wymiary: osiem rozmiarów, trzy motywy, każdy widok.
    usterki = []
    for w, h in [(320, 568), (360, 616), (360, 640), (375, 667), (390, 844), (412, 915), (430, 932), (768, 1024)]:
        p = nowa(w, h)
        for m in ['styl', 'stylday', 'stylsun']:
            klik(p, 'motyw', m)
            def a(widok, bezPrzewijania=True):
                x = audyt(p)
                if x['szer'] > 0 or x['male'] or x['puste'] or x['zle'] or bezPrzewijania and x['wys'] > 0: usterki.append((w, m, widok, x))
                if w in (390, 320): zdj(p, f'{w}-{m}-{widok}')
            klik(p, 'trening2'); a('start'); klik(p, 'start')
            for i in (0, 10, 13): klatka(p, i); a(f'tempo{i}')
            klik(p, 'karta1'); a('dane'); klik(p, 'karta2'); a('odcinki'); klik(p, 'karta0', 'blokuj'); a('blokada'); klik(p, 'odblokuj', 'takOdblokuj', 'pauza'); a('pauza')
            klik(p, 'zakoncz', 'takZakoncz'); a('wynik', False); klik(p, 'historia'); a('historia', False); klik(p, 'gotowe')
        if p.bledy: usterki.append((w, p.bledy[:3]))
        p.close()
    proba('osiem rozmiarów × trzy motywy × dziesięć widoków: bez przewijania w bok, małych przycisków i pustych liczb', not usterki, [(u[0],u[1],u[2],u[3]['wys'],u[3]['szer'],u[3]['male'],u[3]['puste'],u[3]['zle']) if len(u)==4 else u for u in usterki] if usterki else '')
    # 2. Trening z planem od startu do wyniku.
    p = nowa(); klik(p, 'trening2', 'plan'); t = p.inner_text('dialog'); proba('plan: sześć szybkich odcinków, pięć przerw', t.count('Szybko') == 6 and t.count('Przerwa') == 5 and '3:49–4:03' in t); klik(p, 'zamknij', 'start')
    q = p.evaluate('__ost()'); proba('start wysyła rodzaj i pełny plan', q['typ'] == 'start' and q['rodzaj'] == 'Interwały' and len(q['plan']['odcinki']) == 13)
    n = len(klatki['interwaly']['klatki']); widziane = set(); bezPrzysp = True
    for i in range(n - 1):
        klatka(p, i); t = tekst(p); s = klatki['interwaly']['klatki'][i]; o = s['szczegoly']['odcinek']
        if o: widziane.add(o['nr']); assert f"Odcinek {o['nr']} z 13" in t.replace('\xa0', ' '), (i, t)
        m = s['metryZmierzone'] + s['metrySzacowane']; assert f"{int(m/10)/100:.2f}".replace('.', ',') in t, (i, m, t)
        bezPrzysp &= 'przyspiesz' not in t.lower()
    proba('każda klatka: numer odcinka i dystans zgodne z silnikiem', len(widziane) == 13, f'{n-1} klatek, {len(widziane)} odcinków')
    proba('ekran nigdy nie każe przyspieszyć', bezPrzysp)
    klik(p, 'zakoncz'); proba('zakończenie wymaga potwierdzenia', p.evaluate('__ost().typ') != 'zakoncz'); klik(p, 'takZakoncz'); t = tekst(p)
    proba('po zakończeniu widać wynik z dziennika', 'Interwały' in t and '9,84' in t and 'Szybko' in t); p.locator('summary').click(); proba('karta próby: liczniki bez trasy', 'Najdłuższa cisza dziennika' in tekst(p)); zdj(p, 'karta-proby')
    klik(p, 'usun', 'takUsun'); proba('usunięcie wraca do startu', 'Zacznij trening' in tekst(p) and p.evaluate('__ost().typ') == 'wycofaj'); p.close()
    # 3. Utrata sygnału, przerwany proces, uszkodzony zapis, odmowa.
    p = nowa(); klik(p, 'trening0', 'start'); k = klatki['spacer']['klatki']; brak = next((i for i, s in enumerate(k) if s['sygnal'] == 'brak' and s['metryZmierzone'])); szac = next(i for i, s in enumerate(k) if s['metrySzacowane'])
    klatka(p, brak); proba('bez sygnału: jawny napis, tempo puste', 'Bez sygnału GPS' in tekst(p) and p.inner_text('.big') == '--:--')
    p.evaluate('__s.zdrowie={ciszaMs:900,lokalizacja:false}'); p.wait_for_timeout(1200); proba('wyłączona lokalizacja: ekran mówi, co włączyć, i nie twierdzi, że pomiar stoi', 'Lokalizacja w telefonie jest wyłączona' in tekst(p) and 'nie odpowiada' not in tekst(p))
    p.evaluate('__s.zdrowie={ciszaMs:14000,lokalizacja:true}'); p.wait_for_timeout(1200); proba('pomiar stoi: inne zdanie niż przy braku GPS', 'Pomiar nie odpowiada od 14 s' in tekst(p) and 'Bez sygnału GPS' not in tekst(p)); zdj(p, 'pomiar-stoi')
    p.evaluate('__s.zdrowie={ciszaMs:400,lokalizacja:true}'); klatka(p, szac); klik(p, 'karta1'); proba('szacowane metry są nazwane', 'Oszacowane bez sygnału' in tekst(p)); p.close()
    p = nowa(); p.evaluate("__s.przerwana='00000000-0000-4000-8000-0000000000bb'"); p.wait_for_selector('[data-a=wznowPrzerwana]'); zdj(p, 'przerwany'); proba('przerwany trening: trzy decyzje i zapisane liczby', all(p.locator(f'[data-a={a}]').count() == 1 for a in ('wznowPrzerwana', 'zakonczPrzerwana', 'usun')) and p.inner_text('[data-p=dystans]') not in ('', '—'))
    klik(p, 'wznowPrzerwana'); proba('po wznowieniu przerwa jest widoczna', 'Przerwa w pomiarze' in tekst(p)); p.close()
    p = nowa(); p.evaluate("__s.przerwana='00000000-0000-4000-8000-0000000000bb'"); klik(p, 'zakonczPrzerwana'); proba('zakończenie przerwanego pokazuje wynik', 'Średnie' in tekst(p)); p.close()
    p = nowa(); p.evaluate("__s.sesje={'00000000-0000-4000-8000-0000000000cc':{zapis:'uszkodzona',rodzaj:'Spacer',stan:__s.klatki.spacer.klatki[3],proba:{}},'00000000-0000-4000-8000-0000000000dd':{zapis:'nowsza-wersja',rodzaj:null,stan:null,proba:{}}}"); klik(p, 'historia'); t = tekst(p); proba('historia nazywa uszkodzony i nowszy zapis', 'uszkodzony zapis' in t and 'nowszej wersji' in t)
    p.locator('.lista button').nth(1).click(); proba('zapisu z nowszej wersji nie da się usunąć', p.locator('[data-a=usun]').count() == 0 and 'Zaktualizuj' in tekst(p)); p.close()
    p = nowa(); p.evaluate("__s.odmow='jest-przerwana'"); klik(p, 'start'); proba('odmowa jest po polsku i mówi, co zrobić', 'Najpierw zdecyduj' in p.inner_text('dialog')); p.close()
    p = nowa(); p.locator('#glos').check(); proba('głos włącza człowiek, a stan głosu widać', p.evaluate('__ost().wlaczony') is True and 'polski głos gotowy' in tekst(p)); p.close()
    p = nowa(); klik(p, 'trening0', 'start', 'glos'); proba('głos da się włączyć w biegu', 'Głos włączony' in tekst(p)); p.evaluate("__s.glos.stan='sluchawki-odlaczone'"); p.get_by_text('Włącz głos').wait_for(); klik(p, 'glos'); proba('po odłączeniu słuchawek jedno dotknięcie przywraca głos', p.evaluate('__ost().wlaczony') is True and 'Głos włączony' in tekst(p)); p.close()
    p = nowa(); klik(p, 'historia'); proba('bez treningów kopii nie ma, przywrócenie jest', p.locator('[data-a=kopia]').count() == 0 and p.locator('[data-a=przywroc]').count() == 1); klik(p, 'gotowe', 'trening0', 'start', 'zakoncz', 'takZakoncz', 'podsumowanie')
    q = p.evaluate('__ost()'); proba('podsumowanie do pliku dotyczy otwartego treningu', q == {'v': 1, 'typ': 'podsumowanie', 'sesja': '00000000-0000-4000-8000-0000000000aa'});  klik(p, 'historia'); p.locator('summary').click(); t = tekst(p)
    proba('wersja, podpis i telefon są na ekranie', '0.3-lab (3)' in t and 'ab12 ab12 ab12 ab12' in t and 'SM-M127F' in t); klik(p, 'kopia'); proba('kopia: polecenie bez hasła na stronie', p.evaluate('__ost()') == {'v': 1, 'typ': 'kopia'} and p.locator('input[type=password]').count() == 0); zdj(p, 'kopia'); p.close()
    p = nowa(); p.evaluate("__s.sesje={'00000000-0000-4000-8000-0000000000ee':{zapis:'brak-klucza',rodzaj:null,stan:null,proba:{}}}"); klik(p, 'historia'); p.locator('.lista button').click(); proba('zapis bez klucza: bez usuwania, z drogą do kopii', p.locator('[data-a=usun]').count() == 0 and p.locator('[data-a=przywroc]').count() == 1 and 'Uruchom telefon ponownie' in tekst(p)); p.close()
    # Droga do BiegaMy: bez połączenia nic nie obiecuje, z połączeniem wysyła człowiek, a bez internetu bieg czeka.
    p = nowa(); klik(p, 'trening0', 'start', 'zakoncz', 'takZakoncz'); proba('bez połączenia nie ma przycisku wysyłania, jest droga do połączenia', p.locator('[data-a=wyslij]').count() == 0 and p.locator('[data-a=polacz]').count() == 1)
    klik(p, 'polacz'); p.locator('[data-a=wyslij]').wait_for(); zdj(p, 'wyslij'); klik(p, 'wyslij'); q = p.evaluate('__ost()'); proba('wysyła człowiek, dokładnie ten bieg', q == {'v': 1, 'typ': 'wyslij', 'sesja': '00000000-0000-4000-8000-0000000000aa'})
    p.get_by_text('Czeka na internet').wait_for(); proba('bez internetu: bieg czeka, przycisku do ponawiania nie ma', p.locator('[data-a=wyslij]').count() == 0); p.evaluate("__s.wyslane={'00000000-0000-4000-8000-0000000000aa':{stan:'potwierdzony',powod:null}}"); p.locator('[data-a=otworzOne]').wait_for(); proba('po potwierdzeniu: bieg jest w BiegaMy', 'Bieg jest w BiegaMy' in tekst(p)); zdj(p, 'wyslany')
    klik(p, 'historia'); proba('widać, z czyim kontem telefon jest połączony', 'Połączone: Filip, one.test.ts.net' in tekst(p)); klik(p, 'rozlacz'); p.locator('[data-a=polacz]').wait_for(); p.close()
    # 4. Dotknięcie w chwili odświeżenia i klawiatura.
    p = nowa(); klik(p, 'trening2', 'start'); przed = p.evaluate("()=>{const b=document.querySelector('[data-a=pauza]');globalThis.__b=b;return !!b}"); p.wait_for_timeout(2300); proba('przycisk nie powstaje od nowa przy odświeżeniu', przed and p.evaluate("()=>document.querySelector('[data-a=pauza]')===globalThis.__b"))
    p.focus('[data-a=okrazenie]'); p.keyboard.press('Enter'); proba('klawiatura: Enter działa, fokus zostaje', p.evaluate('__ost().typ') == 'okrazenie' and p.evaluate("document.activeElement.dataset.a") == 'okrazenie')
    p.reload(); proba('zamknięcie i powrót: ekran sam pyta o stan', not p.bledy, p.bledy); p.close()
    if os.getenv('AXE'):
        n = []
        for m in ['styl', 'stylday', 'stylsun']:
            c = br.new_context(viewport=dict(width=390, height=844), locale='pl-PL', bypass_csp=True); c.add_init_script(MOST); p = c.new_page(); p.goto(f'http://127.0.0.1:{srv.server_port}/index.html'); p.add_script_tag(path=os.environ['AXE']); klik(p, 'motyw', m)
            def axe(w): n.extend((m, w, v['id'], v['nodes'][0]['html'][:120]) for v in p.evaluate('async()=>(await axe.run()).violations'))
            axe('start'); klik(p, 'trening2', 'start'); klatka(p, 12); axe('tempo'); klik(p, 'karta1'); axe('dane'); klik(p, 'karta2'); axe('odcinki'); klik(p, 'zakoncz'); axe('okno'); klik(p, 'takZakoncz'); axe('wynik'); klik(p, 'historia'); axe('historia'); c.close()
        proba('dostępność (axe) w trzech motywach', not n, n[:6] if n else '')
    br.close()
print(f'{ile - len(zle)}/{ile}')
sys.exit(1 if zle else 0)
