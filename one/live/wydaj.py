"""Podpisz i opublikuj wydanie LIVE. Podpis jest zgodą na wdrożenie: kilka minut później wydanie działa na serwerze. Na podstawie wydaj.py Wicedyrektora.
  python3 one/live/wydaj.py <PEŁNY_SHA> --sprawdz            buduje i mówi, co by poszło, niczego nie wysyła
  python3 one/live/wydaj.py <PEŁNY_SHA> ~/.ssh/biegamy-wydania   podpisuje i wysyła na gałąź wydanie/oracle-live
Uruchamia się na komputerze osoby, która trzyma klucz. Klucz prywatny nie trafia do repozytorium, na serwer ani do żadnego agenta.
Skrypt nie uruchamia kodu wydania. Przechodzi tylko commit z zamrożonej gałęzi wydanie/one-<numer> i z wyższą sekwencją niż w kanale."""
import json,re,subprocess as sp,sys,tarfile,tempfile
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent));import pack
REPO='https://github.com/filipjanczak1989-png/biegamy.git';KANAL='refs/heads/wydanie/oracle-live'
def git(*a,cwd=pack.ROOT):return sp.check_output(['git',*a],cwd=cwd).decode().strip()
def wymagaj(ok,t):
  if not ok:raise SystemExit('STOP: '+t)
def main(sha,klucz,repo=REPO):
  wymagaj(re.fullmatch('[a-f0-9]{40}',sha),'podaj pełny numer, 40 znaków')
  opis,tgz,_=pack.wydanie(sha);wymagaj(len(tgz)<48*1024**2,'za duże wydanie')
  wymagaj(git('ls-remote',repo,'refs/heads/wydanie/one-'+opis['version']).split()[:1]==[sha],'gałąź wydanie/one-'+opis['version']+' nie wskazuje na ten numer. Wydajemy tylko zamrożone wydania.')
  with tempfile.TemporaryDirectory() as d:
    d=Path(d);stary=(git('ls-remote',repo,KANAL).split() or [None])[0];git('init','-q','-b','kanal',cwd=d);byla=0
    if stary:
      git('fetch','-q','--depth=1',repo,KANAL,cwd=d);git('reset','-q','--hard','FETCH_HEAD',cwd=d)
      if (d/'release.tgz').exists():
        with tarfile.open(d/'release.tgz') as t:byla=json.load(t.extractfile('release.json'))['sequence']
    wymagaj(opis['sequence']>byla,'w kanale jest już sekwencja %d, a to wydanie ma %d'%(byla,opis['sequence']))
    print('Wydanie',opis['version'],'sekwencja',opis['sequence'],sha,'· w kanale jest',byla)
    for z in json.loads(tarfile.open(fileobj=__import__('io').BytesIO(tgz)).extractfile('one/prywatne/zmiany.json').read())[0]['zmiany']:print('  -',z)
    if klucz is None:return print('To była próba. Niczego nie wysłano.')
    (d/'release.tgz').write_bytes(tgz);(d/'release.tgz.sig').unlink(missing_ok=True)
    sp.run(['ssh-keygen','-Y','sign','-f',str(klucz),'-n','biegamy-live',str(d/'release.tgz')],check=True)
    git('add','release.tgz','release.tgz.sig',cwd=d);git('-c','user.name=BiegaMy LIVE','-c','user.email=noreply@anthropic.com','commit','-qm','LIVE %s · %d · %s'%(opis['version'],opis['sequence'],sha),cwd=d);git('push','-q',repo,'HEAD:'+KANAL,cwd=d)
    wymagaj(git('ls-remote',repo,KANAL).split()[0]==git('rev-parse','HEAD',cwd=d),'sprawdź publikację');print('Opublikowano. Serwer weźmie je w ciągu kilku minut, gdy nikt nie pisze i nie ma zawodów.')
if __name__=='__main__':
  wymagaj(len(sys.argv)==3,'wydaj.py PEŁNY_SHA --sprawdz | wydaj.py PEŁNY_SHA ŚCIEŻKA_KLUCZA');main(sys.argv[1],None if sys.argv[2]=='--sprawdz' else Path(sys.argv[2]).expanduser().resolve(strict=True))
