"""Paczka Windows x64 z zatwierdzonego commitu: Centrum, One, Node, przykłady, instrukcja, sumy. Bez Gita, Pythona i instalatora po stronie użytkownika.
python3 one/prywatne/zbuduj-paczke.py <katalog> --runtime <node.exe> [--rodzaj prywatna|demonstracja] [--sha <commit>]
Wszystko pochodzi z podanego commitu, nigdy z katalogu roboczego. Te same dane wejściowe dają ten sam plik co do bajtu."""
import argparse,hashlib,io,json,re,subprocess as sp,sys,tarfile,zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
a=argparse.ArgumentParser();a.add_argument('cel');a.add_argument('--runtime',required=True);a.add_argument('--licencja',required=True);a.add_argument('--rodzaj',default='prywatna',choices=['prywatna','demonstracja']);a.add_argument('--sha',default='HEAD');a.add_argument('--stan',default='kandydat');a=a.parse_args()
git=lambda *x:sp.run(['git','-C',str(ROOT),*x],check=True,stdout=sp.PIPE).stdout
SHA=git('rev-parse',a.sha).decode().strip()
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
    return r.split('/')[0] in KATALOGI and not (r.endswith('.md') and not r.startswith('prywatne/dokumenty/'))
  if n.startswith('supabase/'):return bool(WEZ_SUPABASE.match(n))
  return any(n==p or p.endswith('/') and n.startswith(p) for p in POZA)
tree=tarfile.open(fileobj=io.BytesIO(git('archive','--format=tar',SHA)))
drzewo={m.name:tree.extractfile(m).read() for m in tree.getmembers() if m.isfile() and w_paczce(m.name)}
manifest=json.loads(tree.extractfile('one/alpha/mobile/wydanie.json').read());NR=manifest['version']
DATA=sp.run(['git','-C',str(ROOT),'show','-s','--format=%cs',SHA],check=True,stdout=sp.PIPE).stdout.decode().strip();r,m,d=DATA.split('-')
MIES='stycznia lutego marca kwietnia maja czerwca lipca sierpnia września października listopada grudnia'.split()
suma=lambda b:hashlib.sha256(b).hexdigest()
opis=json.dumps({'numer':NR,'sha':SHA,'stan':a.stan,'data':'%d %s %s'%(int(d),MIES[int(m)-1],r),'wezel':'24.12.0'},ensure_ascii=False,indent=1).encode()
wydanie={**drzewo,'wersja.json':opis};wydanie['sumy.json']=json.dumps({n:suma(b) for n,b in sorted(wydanie.items())},indent=0).encode()
# Żadnego klucza ani adresu. Wyjątkiem są pliki publicznej strony BiegaMy.run, które i tak każdy widzi: mają w treści adres kontaktowy projektu.
PUBLICZNE={'js/bieg.mjs','zawodnik.html','kalendarz.html'}
for n,b in wydanie.items():
  if n in PUBLICZNE:b=re.sub(rb'[\w.+-]+@[\w.-]+',b'',b)
  if re.search(rb'[\w.+-]+@(gmail|wp|onet|o2|interia)\.[a-z]{2,}|sb_secret_[A-Za-z0-9_-]{12,}|BEGIN (RSA |EC )?PRIVATE KEY',b):sys.exit('W paczce jest coś, czego nie wolno rozsyłać: '+n)
GEN="""
import {swiatPrzebiegu,interwaly,doFit,doGpx,doTcx} from './one/swiat-przebieg.mjs'
const u=Date.parse('2026-12-27T08:00:00Z'),b=(o,n,x={})=>swiatPrzebiegu(o,{utc:u+n*864e5,...x}),w=[doFit(b([{s:1500,v:2.95},{s:60,stop:true},{s:1200,v:3.3}],0)),doGpx(b([{s:2400,v:2.7}],1,{ziarno:3})),doTcx(b(interwaly({ile:5,s:180,v:4.2}),2,{ziarno:7}))]
process.stdout.write(JSON.stringify(w.map(x=>Buffer.from(x).toString('base64'))))
"""
import base64
przyklady=dict(zip(['przykładowy bieg.fit','przykładowy bieg w lesie.gpx','przykładowe odcinki na stadionie.tcx'],map(base64.b64decode,json.loads(sp.run(['node','--no-warnings','--input-type=module','-e',GEN],cwd=ROOT,check=True,stdout=sp.PIPE).stdout))))
tekst=lambda p:tree.extractfile('one/prywatne/paczka/'+p).read().decode('utf-8').replace('{{WERSJA}}',NR).replace('{{DATA}}','%d %s %s'%(int(d),MIES[int(m)-1],r))
win=lambda t:'\r\n'.join(t.replace('\r\n','\n').split('\n'))
node=Path(a.runtime).read_bytes()
pliki={'BiegaMy.vbs':win(tekst('BiegaMy.vbs')).encode('utf-16'),'BiegaMy zapasowy start.cmd':win(tekst('BiegaMy.cmd')).encode('ascii'),'CZYTAJ NAJPIERW.txt':b'\xef\xbb\xbf'+win(tekst('CZYTAJ-'+a.rodzaj+'.txt')).encode(),
  'uruchom.mjs':tree.extractfile('one/prywatne/uruchom.mjs').read(),'paczka.json':json.dumps({'rodzaj':a.rodzaj,'wersja':NR}).encode(),'runtime/node.exe':node,'runtime/LICENSE.txt':Path(a.licencja).read_bytes(),**{'przyklady/'+n:b for n,b in przyklady.items()},**{'wersje/'+NR+'/'+n:b for n,b in wydanie.items()}}
pliki['SKLAD.txt']=('\ufeff'+win('BiegaMy, paczka Windows x64\nRodzaj: %s\nWydanie: %s\nCommit: %s\nProgram wykonawczy: Node.js 24.12.0 (win-x64), SHA-256 %s\nPlików: %d\n\nSumy SHA-256 każdego pliku wydania: wersje\\%s\\sumy.json\nSumy pozostałych plików:\n%s\n'%(a.rodzaj,NR,SHA,suma(node),len(pliki),NR,'\n'.join(suma(b)+'  '+n for n,b in sorted(pliki.items()) if not n.startswith('wersje/'))))).encode('utf-8')
cel=Path(a.cel);cel.mkdir(parents=True,exist_ok=True);zp=cel/('BiegaMy-%s-%s-win-x64.zip'%(a.rodzaj,NR))
gora='BiegaMy '+('demonstracja' if a.rodzaj=='demonstracja' else 'dom')
with zipfile.ZipFile(zp,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
  for n,b in sorted(pliki.items()):
    i=zipfile.ZipInfo(gora+'/'+n,(int(r),int(m),int(d),12,0,0));i.compress_type=zipfile.ZIP_DEFLATED;i.external_attr=0o644<<16;z.writestr(i,b)
s=suma(zp.read_bytes());(cel/(zp.name+'.sha256')).write_text(s+'  '+zp.name+'\n')
print(json.dumps({'plik':str(zp),'sha256':s,'MB':round(zp.stat().st_size/1e6,1),'plikow':len(pliki),'wydanieMB':round(sum(map(len,wydanie.values()))/1e6,1),'sha':SHA,'numer':NR},ensure_ascii=False))
