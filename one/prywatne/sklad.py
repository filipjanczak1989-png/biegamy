"""Które pliki repozytorium trafiają do wydania. Wspólne dla paczki Windows (zbuduj-paczke.py) i wydania na serwer (one/live/pack.py)."""
import re,sys
# Podkatalogi One, z których serwer domu naprawdę czyta. Reszta to próby, dokumenty zespołów i materiały, których nie ma co rozsyłać.
KATALOGI={'alpha','convergence','czeslaw','design3','fonty','fundament','genesis','heritage','hosting','mapy','media','miasto','next-lokalny','ochrona','prywatne','sport-science','studio','tresci','world','zywe'}
POZA='''assets/fonty/ assets/miasto/ assets/ulica/ css/styl-biegamy.css icon-192.png icon-512.png icon-maskable-192.png icon-maskable-512.png apple-touch-icon.png kalendarz.html logo_transparent.png zawodnik.html LICENSES/ js/bieg.mjs js/cegielki-logika.mjs js/generator-planu.js js/jedzenie-paliwo.mjs js/mfa.mjs js/miasto.mjs js/odznaki-akcji.mjs js/odznaki-katalog.js js/przepisy-szukaj.mjs js/riegel.js js/tekst.mjs js/zrodlo-zegarka.mjs'''.split()
WEZ_SUPABASE=re.compile(r'^supabase/(functions/_shared/[\w-]+\.mjs|migrations/(20261007_is_run_type_jedna_lista_w_bazie|20261102_akcja_typy)\.sql)$')
PRECZ=re.compile(r'(\.test\.mjs|\.test\.ts|\.py|\.patch|\.ps1|\.cmd|\.sh|\.vbs|\.apk|\.kt)$|(^|/)(proba|mutacje|pomiar|audyt|scenariusz|odbior|beta|rc\d)[^/]*$|/(mutacje|koordynacja|widoki)/')
# Moduły, które serwer wczytuje mimo nazwy podobnej do próby.
ZAWSZE={'one/odbior.mjs','one/pomiar-biegu.mjs','one/studio/scenariusze.mjs','one/next-lokalny/czeslaw-next/body/biblioteka.mjs','one/next-lokalny/czeslaw-next/body/oddech641.js','one/next-lokalny/czeslaw-next/body/sesja.mjs'}
def w_paczce(n):
  if n in ZAWSZE:return True
  if PRECZ.search(n):return False
  if n.startswith('one/'):
    r=n[4:]
    if '/' not in r:return r.endswith(('.mjs','.html','.css','.json','.webp','.png','.js','.svg','.txt'))
    return r.split('/')[0] in KATALOGI and not (r.endswith('.md') and not r.startswith(('prywatne/dokumenty/','prywatne/dokumenty-serwera/')))
  if n.startswith('supabase/'):return bool(WEZ_SUPABASE.match(n))
  return any(n==p or p.endswith('/') and n.startswith(p) for p in POZA)
# Żadnego klucza ani adresu. Wyjątkiem są pliki publicznej strony BiegaMy.run, które i tak każdy widzi: mają w treści adres kontaktowy projektu.
PUBLICZNE={'js/bieg.mjs','zawodnik.html','kalendarz.html'}
def bez_tajemnic(pliki):
  for n,b in pliki.items():
    if n in PUBLICZNE:b=re.sub(rb'[\w.+-]+@[\w.-]+',b'',b)
    if re.search(rb'[\w.+-]+@(gmail|wp|onet|o2|interia)\.[a-z]{2,}|sb_secret_[A-Za-z0-9_-]{12,}|BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY',b):sys.exit('W paczce jest coś, czego nie wolno rozsyłać: '+n)
