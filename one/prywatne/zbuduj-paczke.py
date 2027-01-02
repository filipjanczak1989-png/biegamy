"""Paczka Windows x64 z zatwierdzonego commitu: Centrum, One, Node, przykłady, instrukcja, sumy. Bez Gita, Pythona i instalatora po stronie użytkownika.
python3 one/prywatne/zbuduj-paczke.py <katalog> --runtime <node.exe> [--rodzaj prywatna|demonstracja] [--sha <commit>]
Wszystko pochodzi z podanego commitu, nigdy z katalogu roboczego. Te same dane wejściowe dają ten sam plik co do bajtu."""
import argparse,hashlib,io,json,re,subprocess as sp,sys,tarfile,zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
a=argparse.ArgumentParser();a.add_argument('cel');a.add_argument('--runtime',required=True);a.add_argument('--licencja',required=True);a.add_argument('--rodzaj',default='prywatna',choices=['prywatna','demonstracja']);a.add_argument('--sha',default='HEAD');a.add_argument('--stan',default='kandydat');a=a.parse_args()
git=lambda *x:sp.run(['git','-C',str(ROOT),*x],check=True,stdout=sp.PIPE).stdout
SHA=git('rev-parse',a.sha).decode().strip()
sys.path.insert(0,str(Path(__file__).parent));from sklad import w_paczce,bez_tajemnic
tree=tarfile.open(fileobj=io.BytesIO(git('archive','--format=tar',SHA)))
drzewo={m.name:tree.extractfile(m).read() for m in tree.getmembers() if m.isfile() and w_paczce(m.name)}
manifest=json.loads(tree.extractfile('one/alpha/mobile/wydanie.json').read());NR=manifest['version']
DATA=sp.run(['git','-C',str(ROOT),'show','-s','--format=%cs',SHA],check=True,stdout=sp.PIPE).stdout.decode().strip();r,m,d=DATA.split('-')
MIES='stycznia lutego marca kwietnia maja czerwca lipca sierpnia września października listopada grudnia'.split()
suma=lambda b:hashlib.sha256(b).hexdigest()
opis=json.dumps({'numer':NR,'sha':SHA,'stan':a.stan,'data':'%d %s %s'%(int(d),MIES[int(m)-1],r),'wezel':'24.12.0'},ensure_ascii=False,indent=1).encode()
wydanie={**drzewo,'wersja.json':opis};wydanie['sumy.json']=json.dumps({n:suma(b) for n,b in sorted(wydanie.items())},indent=0).encode()
bez_tajemnic(wydanie)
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
