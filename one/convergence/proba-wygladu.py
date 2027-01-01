"""Wygląd w jednym motywie na każdym ekranie żywego laboratorium: krój nagłówka i arkusz Design System 3.0, kontrast tekstu z tłem (WCAG AA),
brak przewijania w bok na komputerze i telefonie, także po rozwinięciu wszystkich sekcji. Wypisuje, które ekrany mają własny projekt, a które stoją
w układzie Signature w nowych barwach. Tekst na zdjęciu albo na przejściu barw mierzymy na zrzucie ekranu. Użycie: proba-wygladu.py jasny|ciemny [tabela.json]"""
from collections import Counter
from io import BytesIO
from pathlib import Path
from PIL import Image
from subprocess import Popen, PIPE, STDOUT
from playwright.sync_api import sync_playwright, expect
import json, os, re, subprocess, sys, tempfile

GLOWNY = Path(__file__).resolve().parents[2]
MOTYW = sys.argv[1] if len(sys.argv) > 1 else 'jasny'
assert MOTYW in ('jasny', 'ciemny'), MOTYW
OSOBY = [('Filip', 'Zawodnik'), ('Filip', 'Trener'), ('Filip', 'Właściciel'), ('Ela Kalina', 'Wejdź'), ('Rita Wrona', 'Wejdź')]
PUBLICZNE = ['witaj', 'o-biegamy', 'dla-zawodnikow', 'dla-trenerow', 'dla-klubow', 'trenerzy', 'trenerzy/filip', 'wieslaw', 'world', 'miasto-dobra', 'aktualnosci', 'pomoc', 'kontakt', 'zacznij', 'ograniczenia', 'stanowisko']
obce, bledy, wady, ekrany = [], [], [], {}

KONTRAST = r"""()=>{
 const rgb=c=>{let m=/^rgba?\(([^)]+)\)$/.exec(c);if(m){const v=m[1].split(/[ ,\/]+/).map(Number);return [v[0],v[1],v[2],v[3]??1]}
  m=/^color\(srgb ([^)]+)\)$/.exec(c);if(m){const v=m[1].split(/[ \/]+/).map(Number);return [v[0]*255,v[1]*255,v[2]*255,v[3]??1]}return null}
 const jasnosc=c=>{const f=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*f[0]+.7152*f[1]+.0722*f[2]}
 const na=(g,d)=>g.slice(0,3).map((v,i)=>v*g[3]+d[i]*(1-g[3])).concat(1)
 const zle=[],obrazy=[],byly=new Set(),w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
 let policzone=0
 for(let n;n=w.nextNode();){
  const t=n.data.trim(),e=n.parentElement
  if(!t||!e||byly.has(e)||e.closest('script,style,svg,[aria-hidden=true],.sig-ukryte,option,noscript'))continue
  byly.add(e)
  const s=getComputedStyle(e),r=e.getBoundingClientRect()
  if(!r.width||!r.height||s.visibility!=='visible'||+s.opacity<.5||e.closest('[hidden],details:not([open])>:not(summary)'))continue
  let tla=[],x=e,obraz=false
  for(;x;x=x.parentElement){
   const q=getComputedStyle(x)
   if(q.backgroundImage!=='none'){obraz=true;break}
   const b=rgb(q.backgroundColor)
   if(b&&b[3]>0){tla.push(b);if(b[3]>=1)break}
   if(x.parentElement&&[...x.parentElement.children].some(y=>y.tagName==='IMG'&&getComputedStyle(y).position==='absolute')){obraz=true;break}
  }
  if(obraz){
   const k=document.createRange();k.selectNodeContents(n)
   const o=k.getBoundingClientRect(),c=rgb(s.webkitTextFillColor)??rgb(s.color)
   let widac=1
   for(let p=e;p;p=p.parentElement)widac*=+getComputedStyle(p).opacity
   if(c&&c[3]*widac>.05&&s.backgroundClip!=='text'&&o.width>4&&o.height>6)obrazy.push([t.slice(0,30),e.tagName.toLowerCase(),o.left+scrollX,o.top+scrollY,o.width,o.height,c[0],c[1],c[2],c[3]*widac,parseFloat(s.fontSize),+s.fontWeight])
   continue
  }
  let tlo=rgb(getComputedStyle(document.documentElement).backgroundColor)
  if(!tlo||!tlo[3])tlo=[255,255,255,1]
  for(const b of tla.reverse())tlo=na(b,tlo)
  const c=rgb(s.color)
  if(!c)continue
  policzone++
  const a=jasnosc(na(c,tlo)),b=jasnosc(tlo),k=(Math.max(a,b)+.05)/(Math.min(a,b)+.05),px=parseFloat(s.fontSize),duzy=px>=24||px>=18.66&&+s.fontWeight>=700
  if(k<(duzy?3:4.5))zle.push(k.toFixed(2)+' „'+t.slice(0,30)+'” '+e.tagName.toLowerCase()+' '+s.color+' na '+tlo.map(Math.round).slice(0,3).join())
 }
 return {policzone,zle,obrazy}}"""

# Reguły projektu ponad sam fundament (one.css): ile z nich dotyczy tego ekranu.
WLASNE = r"""()=>{
 let n=0
 const idz=(arkusz,plik)=>{
  let reguly
  try{reguly=arkusz.cssRules}catch{return}
  for(const r of reguly){
   if(r.styleSheet)idz(r.styleSheet,r.href.split('/').pop())
   else if(r.selectorText){
    if(plik==='one.css'||/ds-jasny:checked/.test(r.selectorText))continue
    const s=r.selectorText.replace(/::[\w-]+/g,'').replace(/:(hover|focus-visible|focus-within|focus|active)\b/g,'')
    try{if([...document.querySelectorAll(s)].some(e=>e.closest('main')))n++}catch{}
   }else if(r.media&&matchMedia(r.media.mediaText).matches)idz(r,plik)
  }}
 const a=[...document.styleSheets].find(a=>a.href?.endsWith('/design3/one.css'))
 if(!a)return null
 idz(a,'one.css')
 return n}"""

def jasnosc(c):
    f = lambda v: v / 12.92 if v <= .03928 else ((v + .055) / 1.055) ** 2.4
    return .2126 * f(c[0] / 255) + .7152 * f(c[1] / 255) + .0722 * f(c[2] / 255)

def na_obrazie(p, teksty):
    """Jaka część miejsca pod napisem daje czytelny kontrast z jego kolorem. Najczęstszy kolor to za mało: przy wielkim napisie jest nim sam napis."""
    zrzut, zle = Image.open(BytesIO(p.screenshot(full_page=True))).convert('RGB'), []
    for t, tag, x, y, w, h, r, g, b, a, px, waga in teksty:
        pole = (max(0, int(x)), max(0, int(y)), min(zrzut.width, int(x + w) + 1), min(zrzut.height, int(y + h) + 1))
        if pole[2] - pole[0] < 4 or pole[3] - pole[1] < 4:
            continue
        c = zrzut.crop(pole)
        piksele = (c if c.width * c.height < 40000 else c.resize((200, 80))).tobytes()
        barwy = Counter((r_ >> 3, g_ >> 3, b_ >> 3) for r_, g_, b_ in zip(piksele[0::3], piksele[1::3], piksele[2::3]))
        srodek = lambda q: [v * 8 + 4 for v in q]
        tlo, duzy = srodek(barwy.most_common(1)[0][0]), px >= 24 or px >= 18.66 and waga >= 700
        kolor = jasnosc([a * v + (1 - a) * d for v, d in zip((r, g, b), tlo)])
        ma = lambda q: (max(kolor, jasnosc(srodek(q))) + .05) / (min(kolor, jasnosc(srodek(q))) + .05) >= (3 if duzy else 4.4)
        czytelne = sum(n for q, n in barwy.items() if ma(q)) / sum(barwy.values())
        if czytelne < (.2 if px >= 36 else .3 if duzy else .4):
            zle.append('czytelne %d%% pola „%s” %s rgb(%d, %d, %d) na obrazie' % (100 * czytelne, t, tag, r, g, b))
    return zle

from pulpit import do_pulpitu

def gotowe(p):
    expect(p.locator('[aria-busy=true]')).to_have_count(0, timeout=20000)
    expect(p.locator('[inert]')).to_have_count(0, timeout=20000)
    p.wait_for_timeout(80)

def sprawdz(p, nazwa):
    zle, ile = [], 0
    def kontrast():
        nonlocal ile
        # Kalendarz tygodnia rysuje się w ramce. Motyw dostaje od strony, która ją trzyma.
        for f in p.frames:
            w = f.evaluate(KONTRAST)
            # Miejsca napisów i zrzut muszą pochodzić z tego samego układu. Ekran, który jeszcze dosuwa treść, mierzymy od nowa, a nie porównujemy z cudzym tłem.
            if f == p.main_frame and w['obrazy']:
                for _ in range(12):
                    wynik, po = na_obrazie(p, w['obrazy']), f.evaluate(KONTRAST)
                    if [o[:6] for o in po['obrazy']] == [o[:6] for o in w['obrazy']]:
                        break
                    w = po
                    p.wait_for_timeout(250)
                else:
                    wynik = ['układ nie przestaje się przesuwać']
                zle.extend(x for x in wynik if x not in zle)
            ile = max(ile, w['policzone'])
            zle.extend(x for x in w['zle'] if x not in zle)
    def bok(gdzie):
        o = p.evaluate('document.documentElement.scrollWidth-innerWidth')
        if o > 1:
            wady.append(nazwa + ': przewijanie w bok ' + gdzie + ' o ' + str(o))
    wlasne = p.evaluate(WLASNE)
    if wlasne is None:
        wady.append(nazwa + ': brak arkusza Design System 3.0')
    assert p.locator('#ds-jasny').is_checked() == (MOTYW == 'jasny'), nazwa + ': motyw'
    kroj = p.evaluate("()=>{const h=document.querySelector('main h1');return h&&h.innerText.trim()?getComputedStyle(h).fontFamily.split(',')[0]:null}")
    if kroj not in (None, 'Stride') and nazwa != 'strona /stanowisko':
        wady.append(nazwa + ': krój nagłówka ' + kroj)
    kontrast()
    bok('na komputerze')
    if p.evaluate("()=>{const l=[...document.querySelectorAll('main details:not([open])')];for(const d of l)d.open=true;return l.length}"):
        p.wait_for_timeout(250)
        gotowe(p)
        kontrast()
        bok('na komputerze, po rozwinięciu')
    p.set_viewport_size({'width': 390, 'height': 844})
    p.wait_for_timeout(120)
    bok('na telefonie')
    # Na wąskim ekranie napis potrafi wyjść ze swojego tła na obraz obok.
    kontrast()
    p.set_viewport_size({'width': 1366, 'height': 900})
    wady.extend(nazwa + ': kontrast ' + x for x in zle[:6])
    if len(ekrany)%10==0:print('Przegląd',len(ekrany)+1,nazwa,flush=True)
    ekrany[nazwa] = {'wlasne': wlasne, 'teksty': ile, 'ramka': p.locator('main iframe').count() > 0}

with tempfile.TemporaryDirectory(prefix='one-wyglad-', ignore_cleanup_errors=True) as tmp:
    with Popen(['node', '--no-warnings', 'one/zywe/start.mjs'], cwd=GLOWNY, env={**os.environ, 'BM_ZYWE': tmp}, stdin=PIPE, stdout=PIPE, stderr=STDOUT, text=True, encoding='utf-8',
               creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0)) as serwis:
        try:
            wydruk = []
            for linia in serwis.stdout:
                wydruk.append(linia.strip())
                if linia.startswith('http://127.0.0.1:'):
                    break
            url = re.match(r'http://127\.0\.0\.1:\d+', wydruk[-1] if wydruk else '')
            assert url, wydruk
            url = url.group(0) + '/'
            with sync_playwright() as pw:
                b = pw.chromium.launch(headless=True, executable_path=os.getenv('BM_CHROMIUM') or None)
                try:
                    def okno():
                        k = b.new_context(viewport={'width': 1366, 'height': 900}, locale='pl-PL', timezone_id='Europe/Warsaw', reduced_motion='reduce', color_scheme='null')
                        k.route(re.compile(r'^(?!http://127\.0\.0\.1:[0-9]+/|data:|blob:)'), lambda r: (obce.append(r.request.url), r.abort()))
                        p = k.new_page()
                        p.set_default_timeout(20000)
                        p.on('pageerror', lambda e: bledy.append('strona ' + str(e)[:200]))
                        p.on('response', lambda r: bledy.append(str(r.status) + ' ' + r.url + ' ' + (r.request.post_data or '')[:120]) if r.status >= 400 else None)
                        return p
                    def start(p):
                        if not do_pulpitu(p):
                            p.goto(url)
                        p.wait_for_selector('header select')
                        gotowe(p)
                    for osoba, wejscie in OSOBY:
                        rola = wejscie if osoba == 'Filip' else osoba.split()[0]
                        p = okno()
                        p.goto(url)
                        expect(p.get_by_role('heading', name='Kim dziś jesteś?')).to_be_visible()
                        # Motyw wybiera się raz, przy wejściu. Dalej ma go pamiętać karta, na każdym ekranie One.
                        if MOTYW == 'jasny':
                            p.locator('#ds-jasny').check(force=True)
                        if not ekrany:
                            sprawdz(p, 'wejście')
                        p.locator('.osoby article', has=p.get_by_role('heading', name=osoba, exact=True)).get_by_role('button', name=wejscie, exact=True).click()
                        p.wait_for_selector('header select')
                        gotowe(p)
                        sprawdz(p, rola + ' · start')
                        nazwy = p.evaluate("[...new Set([...document.querySelectorAll('.sig-nawigacja button,.sig-menu button')].map(b=>b.textContent.trim()))].filter(Boolean)")
                        # Ela to też zawodniczka: te same ekrany co u Filipa, sprawdzone wyżej.
                        for n in [] if osoba == 'Ela Kalina' else nazwy:
                            if n in ('Tydzień', 'Planowanie', 'Całe menu', 'Mój dzień', 'Moje studio'):
                                continue
                            if not p.evaluate("n=>[...document.querySelectorAll('.sig-nawigacja button,.sig-menu button')].some(b=>b.textContent.trim()===n&&!b.disabled)",n):
                                start(p)
                            p.evaluate("n=>[...document.querySelectorAll('.sig-nawigacja button,.sig-menu button')].find(b=>b.textContent.trim()===n).click()", n)
                            gotowe(p)
                            sprawdz(p, rola + ' · ' + n)
                        start(p)
                        drzwi = p.locator('[data-drzwi=studio]')
                        if not drzwi.count():
                            drzwi = p.get_by_role('button', name=re.compile('^(Otwórz Studio OS|Studio OS|Recepcja studia)$'))
                        if drzwi.count():
                            drzwi.first.click()
                            gotowe(p)
                            for i in range(p.locator('.studio-menu button').count()):
                                k = p.locator('.studio-menu button').nth(i)
                                n = k.inner_text()
                                k.click()
                                gotowe(p)
                                sprawdz(p, rola + ' · Studio OS · ' + n)
                        p.context.close()
                    # Strony publiczne nie mają skryptów, więc motyw wybiera się na każdej osobno.
                    p = okno()
                    for s in PUBLICZNE:
                        p.goto(url + s)
                        if MOTYW == 'jasny' and not p.locator('#ds-jasny').is_checked():
                            p.locator('#ds-jasny').check(force=True)
                        p.wait_for_timeout(80)
                        sprawdz(p, 'strona /' + s)
                finally:
                    b.close()
        finally:
            serwis.stdin.close()
            try:
                serwis.wait(20)
            except subprocess.TimeoutExpired:
                serwis.kill()
if len(sys.argv) > 2:
    Path(sys.argv[2]).write_text(json.dumps(ekrany, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
assert not obce, obce
assert not bledy, bledy
assert not wady, sorted({re.sub(r"^.*?: (?=kontrast|tekst|za )", "", w) for w in wady}) + wady[:40]
assert len(ekrany) > 60 and sum(e['teksty'] for e in ekrany.values()) > 3000, 'próba nie obejrzała całego produktu'
uklad = [n for n, e in ekrany.items() if not e['wlasne']]
print('Motyw', MOTYW, '· ekranów', len(ekrany), '· sprawdzonych tekstów', sum(e['teksty'] for e in ekrany.values()), '· w układzie Signature', len(uklad))
print('  ' + ', '.join(uklad))
