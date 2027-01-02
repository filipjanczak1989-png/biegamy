"""Wydanie na prywatny serwer z podanego commitu, nigdy z katalogu roboczego. Te same dane wejściowe dają ten sam plik co do bajtu.
  python3 one/live/pack.py <katalog> [--sha <commit>]             release.tgz do kanału aktualizacji
  python3 one/live/pack.py <katalog> [--sha <commit>] --instalator  cała paczka pierwszej instalacji: BiegaMy-LIVE-<numer>.tar.gz"""
import argparse,gzip,hashlib,io,json,subprocess as sp,sys,tarfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'one/prywatne'))
from sklad import w_paczce,bez_tajemnic
MIES='stycznia lutego marca kwietnia maja czerwca lipca sierpnia września października listopada grudnia'.split()
INSTALATOR=['install.sh','live.py','zawody.py','wydaj.py','node.sha256','kalendarz-wzor.json','CZYTAJ.md','biegamy-live.service','biegamy-live-update.service','biegamy-live-update.timer','biegamy-live-zawody.service','biegamy-live-zawody.timer']
git=lambda *x:sp.run(['git','-C',str(ROOT),*x],check=True,stdout=sp.PIPE).stdout
suma=lambda b:hashlib.sha256(b).hexdigest()
def archiwum(pliki,prawa=()):
  o=io.BytesIO()
  with gzip.GzipFile(fileobj=o,mode='wb',compresslevel=9,mtime=0,filename='') as g,tarfile.open(fileobj=g,mode='w',format=tarfile.PAX_FORMAT) as t:
    for n,b in sorted(pliki.items()):
      i=tarfile.TarInfo(n);i.size=len(b);i.mode=0o755 if n.endswith('.sh') else 0o644;t.addfile(i,io.BytesIO(b))
  return o.getvalue()
def wydanie(ref='HEAD'):
  sha=git('rev-parse',ref+'^{commit}').decode().strip();drzewo=tarfile.open(fileobj=io.BytesIO(git('archive','--format=tar',sha)))
  plik=lambda n:drzewo.extractfile(n).read()
  pliki={m.name:plik(m.name) for m in drzewo.getmembers() if m.isfile() and w_paczce(m.name)}
  m=json.loads(pliki['one/alpha/mobile/wydanie.json']);r,mi,d=git('show','-s','--format=%cs',sha).decode().strip().split('-')
  if m['approved'] is not True or m['database']['migration']!='none':sys.exit('To wydanie wymaga ręcznej instalacji')
  if json.loads(pliki['one/prywatne/zmiany.json'])[0]['wersja']!=m['version']:sys.exit('Brak opisu zmian dla '+m['version']+' w one/prywatne/zmiany.json')
  pliki['wersja.json']=json.dumps({'numer':m['version'],'sha':sha,'stan':'LIVE','data':'%d %s %s'%(int(d),MIES[int(mi)-1],r)},ensure_ascii=False).encode()
  bez_tajemnic(pliki)
  opis={'version':m['version'],'sequence':m['sequence'],'sha':sha,'database':m['database'],'sumy':{n:suma(b) for n,b in sorted(pliki.items())}}
  return opis,archiwum({**pliki,'release.json':json.dumps(opis).encode()}),{n:plik('one/live/'+n) for n in INSTALATOR}
if __name__=='__main__':
  a=argparse.ArgumentParser();a.add_argument('cel');a.add_argument('--sha',default='HEAD');a.add_argument('--instalator',action='store_true');a=a.parse_args()
  cel=Path(a.cel);cel.mkdir(parents=True,exist_ok=True);opis,tgz,inst=wydanie(a.sha)
  if a.instalator:
    gora='BiegaMy-LIVE-'+opis['version'];pliki={**inst,'start.tgz':tgz}
    pliki['CZYTAJ.md']=pliki['CZYTAJ.md'].decode().replace('{{WERSJA}}',opis['version']).replace('{{SHA}}',opis['sha']).encode()
    pliki['SHA256SUMS']=''.join(suma(b)+'  '+n+'\n' for n,b in sorted(pliki.items())).encode();p=cel/(gora+'.tar.gz');p.write_bytes(archiwum({gora+'/'+n:b for n,b in pliki.items()}))
  else:p=cel/'release.tgz';p.write_bytes(tgz)
  s=suma(p.read_bytes());(cel/(p.name+'.sha256')).write_text(s+'  '+p.name+'\n')
  print(json.dumps({'plik':str(p),'sha256':s,'MB':round(p.stat().st_size/1e6,1),'plikow':len(opis['sumy']),**{k:opis[k] for k in ('version','sequence','sha')}},ensure_ascii=False))
