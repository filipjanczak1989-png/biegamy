"""BiegaMy LIVE na prywatnym serwerze: pierwsze wydanie z paczki, następne tylko z podpisem wydawcy. Na podstawie host/live.py Wicedyrektora (wicedyrektor/one-oracle 8b132d23).
Kolejność: podpis, zawartość, kopia danych, próba nowej wersji na tej kopii, przełączenie, sprawdzenie, a przy kłopocie powrót do poprzedniej.
Danych nie cofa nigdy: powrót zmienia kod, a dziennik, zgody i ich cofnięcia zostają takie, jakie są."""
import fcntl,hashlib,json,os,re,shutil,subprocess as sp,sys,tarfile,tempfile,time,urllib.error,urllib.request
from pathlib import Path
import zawody
BASE=Path('/opt/biegamy-live');DATA=Path('/var/lib/biegamy-live');COPIES=Path('/var/backups/biegamy-live')
URL='https://raw.githubusercontent.com/filipjanczak1989-png/biegamy/wydanie/oracle-live/'
UNIT='biegamy-live.service';KTO='biegamy-live';NODE=BASE/'node/bin/node';KOPII=5;START='one/prywatne/serwer.mjs'
BAZA={'read':'director-iii','write':'director-iii','migration':'none'}
def check(ok,msg):
    if not ok:raise ValueError(msg)
def info(d):
    r=json.loads((d/'release.json').read_text())
    check(type(r['sequence']) is int and r['sequence']>=30 and re.fullmatch('[a-f0-9]{40}',r['sha']) and re.fullmatch(r'\d+\.\d+\.\d+',r['version']),'Niezrozumiałe wydanie')
    # Zmiana budowy baz wymaga człowieka: wtedy powrót kodu mógłby nie wystarczyć.
    check(r['database']==BAZA,'To wydanie zmienia budowę danych. Zainstaluj je ręcznie.')
    return r
def validate(d):
    r=info(d);m=json.loads((d/'one/alpha/mobile/wydanie.json').read_text());w=json.loads((d/'wersja.json').read_text())
    check(w['sha']==r['sha'] and w['numer']==r['version']==m['version'] and m['sequence']==r['sequence'] and m['database']==r['database'] and m['approved'] is True,'Numery w paczce się nie zgadzają')
    jest={str(p.relative_to(d)) for p in d.rglob('*') if p.is_file()}-{'release.json'}
    check(jest==set(r['sumy']),'Lista plików się nie zgadza')
    for n,h in r['sumy'].items():check(hashlib.sha256((d/n).read_bytes()).hexdigest()==h,'Zmieniony plik '+n)
    check(START in jest,'Brak programu serwera');return r
def unpack(p):
    skrot=hashlib.sha256(p.read_bytes()).hexdigest();cel=BASE/'releases'/skrot
    if not cel.exists():
        with tempfile.TemporaryDirectory(dir=BASE) as td,tarfile.open(p,'r:gz') as f:
            widziane=set();razem=0;rob=Path(td)/'w';rob.mkdir()
            for m in f:
                n=Path(m.name);razem+=m.size
                check(m.isreg() and not n.is_absolute() and '..' not in n.parts and n not in widziane and len(widziane)<5000 and razem<160*1024**2,'Niepoprawne archiwum')
                widziane.add(n);q=rob/n;q.parent.mkdir(exist_ok=True,parents=True)
                with q.open('xb') as o:shutil.copyfileobj(f.extractfile(m),o)
                q.chmod(0o644)
            validate(rob)
            for k,_,_ in os.walk(rob):os.chmod(k,0o755)
            rob.rename(cel)
    validate(cel);return cel
def link(nazwa,cel):
    t=BASE/('.'+nazwa);t.unlink(missing_ok=True);t.symlink_to(cel);os.replace(t,BASE/nazwa)
def svc(op):
    # Systemd liczy szybkie starty i po kilku odmawia, także dobrej wersji, do której wracamy. Licznik dotyczy awarii, a nie naszych przełączeń.
    if op!='stop':sp.run(['systemctl','reset-failed',UNIT],check=False)
    sp.run(['systemctl',op,UNIT],check=True)
def dziala():return sp.run(['systemctl','is-active','--quiet',UNIT]).returncode==0
def ready(r,prob=45):
    for _ in range(prob):
        try:
            q=urllib.request.Request('http://127.0.0.1:47313/wersja-live',headers={'Host':os.environ['ONE_HOST'],'Tailscale-User-Login':os.environ['ONE_USERS'].split(',')[0].strip()})
            with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(q,timeout=2) as o:
                w=json.load(o)
                if (w['sha'],w['sequence'])==(r['sha'],r['sequence']):return o.headers.get('x-one-busy')
        except (OSError,ValueError,KeyError):pass
        time.sleep(1)
    raise RuntimeError('BiegaMy nie potwierdziło uruchomienia wersji '+r['version'])
def probe(cel,kopia):
    with tempfile.TemporaryDirectory(dir=BASE/'trial') as td:
        t=Path(td)
        if kopia:shutil.copytree(kopia,t,dirs_exist_ok=True)
        for o in [t,*t.rglob('*')]:shutil.chown(o,user=KTO,group=KTO)
        sp.run([str(NODE),'--no-warnings',START],cwd=cel,env={k:v for k,v in os.environ.items() if k.startswith('ONE_') or k in ('TZ','PATH')}|{'ONE_PROBE':'1','ONE_DATA':td},user=KTO,group=KTO,extra_groups=[],check=True,timeout=180)
def sprzataj():
    for p in sorted(x for x in COPIES.iterdir() if x.name.isdigit())[:-KOPII]:shutil.rmtree(p)
    zostaje={(BASE/n).resolve() for n in ('current','previous') if (BASE/n).is_symlink()}
    for p in sorted((BASE/'releases').iterdir(),key=lambda x:x.stat().st_mtime)[:-3]:
        if p.resolve() not in zostaje:shutil.rmtree(p)
def activate(cel,powrot=False):
    r=info(cel);stary=(BASE/'current').resolve(strict=True)
    if cel==stary:return True
    if not powrot:
        check(r['sequence']>info(stary)['sequence'],'Starsza wersja')
        if zawody.zywe(naprzod=30*zawody.MIN)!='OPEN':print('Aktualizacja poczeka: zawody albo przygotowania');return False
    validate(cel);chodzi=dziala();wczesniej=(BASE/'previous').resolve() if (BASE/'previous').is_symlink() else None
    if chodzi and not powrot and ready(info(stary))!='0':print('Aktualizacja poczeka: ktoś właśnie pisze albo zapisuje');return False
    if chodzi:svc('stop')
    try:
        check(not any(p.is_symlink() for p in DATA.rglob('*')),'Nieoczekiwany odnośnik w danych')
        ile=sum(p.stat().st_size for p in DATA.rglob('*') if p.is_file())
        for d in (BASE,COPIES):check(shutil.disk_usage(d).free>ile*3+256*1024**2,'Za mało miejsca na kopię')
        kopia=COPIES/str(time.time_ns());shutil.copytree(DATA,kopia);os.chmod(kopia,0o700)
        probe(cel,kopia);link('previous',stary);link('current',cel)
        if chodzi:svc('start');ready(r)
    except BaseException:
        link('current',stary)
        # Nieudane przełączenie nie zabiera drogi do wersji sprzed obecnej.
        if wczesniej:link('previous',wczesniej)
        else:(BASE/'previous').unlink(missing_ok=True)
        if chodzi:svc('restart');ready(info(stary))
        raise
    sprzataj();print('Działa',r['version'],r['sha'],flush=True);return True
def download(nazwa,p,limit):
    with urllib.request.urlopen(URL+nazwa,timeout=30) as o:
        check(o.geturl()==URL+nazwa,'Nieoczekiwany adres');b=o.read(limit+1);check(0<len(b)<=limit,'Rozmiar pliku');p.write_bytes(b)
def signed(p,sig):
    with p.open('rb') as f:sp.run(['ssh-keygen','-Y','verify','-f',str(BASE/'allowed_signers'),'-I','wydanie','-n','biegamy-live','-s',str(sig)],stdin=f,check=True,stdout=sp.DEVNULL,stderr=sp.DEVNULL)
def zapisz_stan(**k):
    p=BASE/'kanal.json';d=json.loads(p.read_text()) if p.exists() else {};d.update(k,czas=int(time.time()));t=BASE/'.kanal';t.write_text(json.dumps(d,ensure_ascii=False));os.replace(t,p)
def refresh():
    if (BASE/'hold').exists():return
    with tempfile.TemporaryDirectory(dir=BASE) as d:
        sig=Path(d)/'release.tgz.sig';p=Path(d)/'release.tgz';download(sig.name,sig,16384);znak=hashlib.sha256(sig.read_bytes()).hexdigest()
        k=BASE/'kanal.json';znane=json.loads(k.read_text()).get('widziane') if k.exists() else None
        # To samo wydanie, zainstalowane albo odrzucone, nie wraca co minutę. Ruszy dopiero następne.
        if znak==znane:return
        try:
            # Odłożone wydanie jest już sprawdzone i rozpakowane. Nie pobieramy go co minutę od nowa.
            pobrane=(json.loads(k.read_text()).get('pobrane') if k.exists() else None) or {}
            cel=BASE/'releases'/pobrane.get('skrot','-')
            if pobrane.get('znak')!=znak or not cel.is_dir():
                download(p.name,p,48*1024**2);signed(p,sig);cel=unpack(p);zapisz_stan(pobrane={'znak':znak,'skrot':cel.name})
            r=info(cel)
            if cel!=(BASE/'current').resolve() and r['sequence']<=info(BASE/'current')['sequence']:
                zapisz_stan(widziane=znak,wynik='starsze wydanie, pominięte');return print('W kanale jest starsze wydanie')
            if activate(cel) is False:return
            zapisz_stan(widziane=znak,wynik='działa '+r['version'])
        except urllib.error.URLError:raise
        except BaseException as e:
            zapisz_stan(widziane=znak,wynik='odrzucone: '+(type(e).__name__ if isinstance(e,sp.SubprocessError) else str(e))[:200]);raise
def main(a):
    os.umask(0o022)
    with (BASE/'lock').open('a') as l:
        fcntl.flock(l,fcntl.LOCK_EX|fcntl.LOCK_NB);op=a[0]
        if op=='init':
            check(not (BASE/'current').is_symlink(),'BiegaMy jest już zainstalowane');cel=unpack(Path(a[1]))
            dane=any(DATA.iterdir());kopia=None
            if dane:kopia=COPIES/str(time.time_ns());shutil.copytree(DATA,kopia);os.chmod(kopia,0o700)
            probe(cel,kopia);link('current',cel)
        elif op=='paczka':print('Gotowe' if activate(unpack(Path(a[1]))) else 'Nie teraz')
        elif op=='update':refresh()
        elif op=='powrot':(BASE/'hold').touch();activate((BASE/'previous').resolve(strict=True),True)
        elif op=='sprawdz':r=info(BASE/'current');print(r['version'],r['sha'],'zajęte' if ready(r)!='0' else 'wolne')
        else:raise ValueError(op)
if __name__=='__main__':
    try:main(sys.argv[1:])
    except BlockingIOError:print('Inna czynność trwa')
    except Exception as e:print('BŁĄD:',e,file=sys.stderr);sys.exit(1)
