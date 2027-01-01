"""Polski zapis dat, godzin i liczb na każdym ekranie, w przeglądarce ustawionej po angielsku i w strefie Nowego Jorku.
Filip jako zawodnik, trener i właściciel oraz Kasia. Każdy ekran z dolnego menu i każdy przycisk na ekranie. Dane zmyślone, tylko 127.0.0.1."""
from pathlib import Path
import json,os,re,subprocess as sp,sys,tempfile
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[2]
raport='--raport' in sys.argv
# --kto=Kasia albo --kto=Trener: jedna część przeglądu. Bez tego wszystkie cztery.
KTO=next((a[6:] for a in sys.argv if a.startswith('--kto=')),None)
ZDJECIA=os.getenv('BM_ZDJECIA')
ANG=r'January|February|March|April|June|July|August|September|October|November|December|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday'
SKROT=r'Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|Mon|Tue|Wed|Thu|Fri|Sat|Sun'
ZASADY=[('data dla komputera',re.compile(r'(?<![\d-])20\d\d-\d\d-\d\d(?!\d)')),('godzina AM/PM',re.compile(r'\d ?[AaPp]\.?[Mm]\b\.?(?!\w)')),
  ('data amerykańska',re.compile(r'\b(?:0?[1-9]|1[0-2])/(?:0?[1-9]|[12]\d|3[01])/(?:20)?\d\d\b')),('angielska nazwa',re.compile(r'\b(?:'+ANG+r')\b|\b(?:'+SKROT+r')\.? \d|\d (?:'+SKROT+r')\b')),
  # Słowa przycisków, pól i komunikatów, które przeglądarka albo biblioteka wstawia po swojemu. Nazwy własne i standardy (GPS, FIT, GPX, TCX, Bluetooth, World, Heritage) zostają.
  ('angielskie słowo',re.compile(r'\b(?:Choose|No file|Browse|Upload|Download|Replay|Play|Pause|Reset|Loading|Retry|Error|Save|Cancel|Submit|Close|Search|Settings|Log ?(?:in|out)|Sign ?(?:in|out|up)|Send|Back|Next|Previous|Delete|Edit|Open|Update|Warning|Failed|Success|Share|Copy|Undo|Redo|Yes|Please|Required|Invalid|Unknown|Undefined|null|NaN|bpm|pace|heart rate|distance|elevation|Zoom|Layers?|Fullscreen|Speed|Laps?|Workout|Dashboard|Feedback|Light|Dark|Editorial|Classic|offline|online|Email|Password|Username)\b',re.I)),
  ('kropka zamiast przecinka',re.compile(r'\b\d+\.\d+ ?(?:km|kg|m|min|%|l|g)\b(?!/)|^\d+\.\d$'))]
POMIN=re.compile(r'^(Zmień konto|Odśwież|Wróć|Pobierz|Wyloguj|Usuń|Odłącz|Zakończ|Drukuj)')
# Teksty, które wpisał człowiek albo które są nazwą pliku, zostają takie, jakie są.
WYJATKI=re.compile(r'\.(?:gpx|fit|tcx|zip|json)\b|Wiesław Next|Git [0-9a-f]{12}',re.I)
wady,ekrany,bledy={},0,[]
def obejrzyj(p,gdzie):
  global ekrany
  ekrany+=1
  # Tekst widoczny oraz to, co czyta czytnik ekranu i co stoi w polach.
  linie=p.evaluate("""()=>{const w=e=>e.getClientRects().length;return [...document.body.innerText.split('\\n'),...[...document.querySelectorAll('[aria-label],[title],[placeholder],[alt]')].filter(w).flatMap(e=>[e.getAttribute('aria-label'),e.title,e.placeholder,e.alt]),
    ...[...document.querySelectorAll('input:not([aria-hidden]),textarea,option')].filter(e=>e.tagName==='OPTION'||w(e)).map(e=>e.tagName==='OPTION'?e.textContent:e.value)].filter(Boolean)}""")
  natywne=p.evaluate("[...document.querySelectorAll('input[type=date],input[type=time],input[type=month],input[type=datetime-local],input[type=week]')].filter(e=>!e.closest('.pl-pole')).length")
  if natywne:wady.setdefault(('pole w zapisie systemu',str(natywne)),gdzie)
  for l in linie:
    if WYJATKI.search(l):continue
    for nazwa,wzor in ZASADY:
      if wzor.search(l):wady.setdefault((nazwa,re.sub(r'\d','9',l.strip())[:110]),gdzie+' → '+l.strip()[:170])
def spokoj(p):
  p.wait_for_function("()=>document.querySelector('main')?.getAttribute('aria-busy')!=='true'",timeout=20000)
  p.evaluate("()=>document.querySelectorAll('main details:not([open])').forEach(d=>d.open=true)")
  p.wait_for_timeout(120)
KLIK="""n=>{const b=[...document.querySelectorAll('main button')].find(e=>e.textContent.trim()===n&&e.getClientRects().length&&!e.disabled);b?.click();return !!b}"""
def przyciski(p):
  l=p.evaluate("()=>[...document.querySelectorAll('main button')].filter(e=>e.getClientRects().length&&!e.disabled&&!e.closest('.pl-pole,.pl-kalendarz')).map(e=>e.textContent.trim())")
  return [n for n in dict.fromkeys(l) if n and len(n)<70 and not POMIN.search(n) and not re.fullmatch(r'[\d\s•.,:×+−-]+',n)]
with tempfile.TemporaryDirectory() as d,sync_playwright() as pw:
  opis=Path(d)/'wydanie.json';opis.write_text((ROOT/'one/alpha/mobile/przyklad.json').read_text(encoding='utf-8'),encoding='utf-8')
  proc=sp.Popen(['node','--no-warnings','one/product-first/director.mjs'],cwd=ROOT,stdin=sp.PIPE,stdout=sp.PIPE,text=True,encoding='utf-8',env={**os.environ,'BM_DIRECTOR_HOME':str(Path(d)/'studio'),'BM_ONE_ALPHA':str(opis),'BM_DIRECTOR_OPEN':'0'})
  try:
    url=next(l for l in proc.stdout if l.startswith('http://127.0.0.1:')).split()[0]
    b=pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM'),args=['--lang=en-US'])
    for osoba,rola in [('Kasia','Wejdź'),('Filip','Zawodnik'),('Filip','Trener'),('Filip','Właściciel')]:
      if KTO and KTO not in (osoba,rola):continue
      kto=osoba+(' · '+rola if osoba=='Filip' else '')
      c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,locale='en-US',timezone_id='America/New_York')
      p=c.new_page();p.set_default_timeout(20000)
      p.on('pageerror',lambda e:bledy.append(str(e)[:200]));p.on('dialog',lambda x:(wady.setdefault(('okno przeglądarki',x.message[:80]),kto),x.dismiss()));p.add_locator_handler(p.locator('dialog.one-pytanie[open]'),lambda d:d.get_by_role('button').last.click())
      p.goto(url+'/genesis')
      p.locator('.osoby article',has=p.get_by_role('heading',name=osoba,exact=True)).get_by_role('button',name=rola,exact=True).click()
      p.wait_for_selector('main h1')
      assert p.evaluate("new Date(0).toLocaleTimeString()").endswith('PM'),'przeglądarka miała być angielska'
      start=lambda:(p.goto(url+'/'),p.wait_for_selector('main h1'),spokoj(p))
      spokoj(p);obejrzyj(p,kto+' · start')
      if ZDJECIA:Path(ZDJECIA).mkdir(parents=True,exist_ok=True);p.screenshot(path=ZDJECIA+'/'+re.sub(r'\W+','-',kto)+'.png')
      menu=p.evaluate("()=>[...document.querySelectorAll('nav.sig-nawigacja button,nav.sig-nawigacja a')].filter(e=>e.getClientRects().length).map(e=>e.textContent.trim())")
      widziane=set()
      for m in [None,*menu]:
        def na():
          start()
          if m:p.evaluate("n=>[...document.querySelectorAll('nav.sig-nawigacja button,nav.sig-nawigacja a')].find(e=>e.textContent.trim()===n)?.click()",m);p.wait_for_timeout(250);spokoj(p)
        na();obejrzyj(p,kto+' · '+(m or 'start'))
        for n in przyciski(p):
          if n in widziane:continue
          widziane.add(n)
          try:
            na()
            if not p.evaluate(KLIK,n):continue
            p.wait_for_timeout(250)
            # Pytanie „tak czy nie” czeka na człowieka. Próba zagląda do niego i odpowiada „nie”.
            okno=p.locator('dialog.one-pytanie[open]')
            if okno.count():obejrzyj(p,kto+' · '+(m or 'start')+' · '+n+' · pytanie');okno.get_by_role('button').last.evaluate('b=>b.click()')
            spokoj(p);obejrzyj(p,kto+' · '+(m or 'start')+' · '+n)
          except Exception as e:bledy.append(kto+' · '+n+': '+str(e).splitlines()[0][:150])
      p.goto(url+'/genesis#konto');p.wait_for_selector('main h2');p.wait_for_timeout(600)
      for n in p.evaluate("()=>[...document.querySelectorAll('#zakladki button')].map(e=>e.textContent.trim())"):
        p.evaluate("n=>[...document.querySelectorAll('#zakladki button')].find(e=>e.textContent.trim()===n)?.click()",n);p.wait_for_timeout(350);obejrzyj(p,kto+' · Moje konto · '+n)
      c.close();print(kto,'· ekranów razem',ekrany,flush=True)
    b.close()
  finally:proc.stdin.close();proc.wait(30)
for (rodzaj,_),gdzie in sorted(wady.items()):print('WADA',rodzaj,'·',gdzie)
for x in dict.fromkeys(bledy):print('BŁĄD',x)
print('EKRANY',ekrany,'· wady',len(wady),'· błędy',len(set(bledy)))
if not raport:assert not wady and not bledy and ekrany>60
