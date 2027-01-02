"""One LIVE. Zaufany start z lokalnej paczki, kolejne wydania tylko z podpisem operatora."""
import fcntl,hashlib,json,os,pwd,re,shutil,subprocess as sp,sys,tarfile,tempfile,time,urllib.request
from pathlib import Path
BASE=Path('/opt/biegamy-live')
DATA=Path('/var/lib/biegamy-live')
COPIES=Path('/var/backups/biegamy-live')
URL='https://raw.githubusercontent.com/filipjanczak1989-png/biegamy/wydanie/oracle-live/'
UNIT='biegamy-live.service'
def check(ok,msg):
    if not ok:raise ValueError(msg)
def info(d):
    r=json.loads((d/'release.json').read_text())
    check(type(r['sequence']) is int and r['sequence']>=28 and re.fullmatch('[a-f0-9]{40}',r['sha']) and re.fullmatch(r'\d+\.\d+\.\d+',r['version']) and r['database']=={'read':'director-iii','write':'director-iii','migration':'none'},'Wymagany ręczny odbiór')
    return r
def validate(d):
    r=info(d)
    m=json.loads((d/'one/alpha/mobile/wydanie.json').read_text())
    w=json.loads((d/'wersja.json').read_text())
    check(w['sha']==r['sha'] and w['numer']==r['version']==m['version'] and type(m['sequence']) is int and m['sequence']==r['sequence'] and m['database']==r['database'],'Rozbieżność manifestów')
    check(m['approved'] is True and m['channel']=='personal-alpha' and m['schema']==1 and m['api']==1 and m['minClient']<=1<=m['maxClient'],'Niezgodny klient')
    check(r['wieslaw'] is True and all((d/n).is_file() for n in ('wiechu.mjs','wiechu.css','one/pierwsze.mjs','one/prywatne/start.mjs')),'Brak modułów')
    check(hashlib.sha256((d/'oracle.mjs').read_bytes()).hexdigest()=='21388e87c3c67a035d7df0a41473fc97bbfeeafedfdf6ce5ca4325f0524dc575','Zmiana bramy wymaga przeglądu')
    pinned=json.loads((d/'one/wersje.json').read_text())
    check(len(pinned)>=42,'Niepełna lista przypięć')
    for name,h in pinned.items():
        check(not Path(name).is_absolute() and '..' not in Path(name).parts,'Ścieżka')
        q=(d/'one' if name.startswith(('world/','next-lokalny/')) else d)/name
        if not q.exists() and name.startswith(('world/node_modules/','next-lokalny/')):continue
        b=q.read_bytes()
        check(hashlib.sha256(b if name.endswith('.png') else b.replace(b'\r',b'')).hexdigest()==h,'Niezgodny składnik '+name)
    return r
def unpack(p):
    digest=hashlib.sha256(p.read_bytes()).hexdigest()
    dest=BASE/'releases'/digest
    if not dest.exists():
        with tempfile.TemporaryDirectory(dir=BASE) as td,tarfile.open(p,'r:gz') as f:
            seen=set();total=0
            for m in f:
                n=Path(m.name);total+=m.size
                check(m.isreg() and not n.is_absolute() and '..' not in n.parts and n not in seen and len(seen)<5000 and total<128*1024**2,'Niepoprawne archiwum')
                seen.add(n);q=Path(td)/n;q.parent.mkdir(exist_ok=True,parents=True,mode=0o755)
                with q.open('xb') as w:shutil.copyfileobj(f.extractfile(m),w)
                q.chmod(0o644)
            validate(Path(td))
            check((Path(td)/'oracle.mjs').is_file(),'Brak startu')
            for d,_,_ in os.walk(td):os.chmod(d,0o755)
            Path(td).rename(dest)
    validate(dest)
    return dest
def link(name,target):
    tmp=BASE/('.'+name)
    tmp.unlink(missing_ok=True);tmp.symlink_to(target);os.replace(tmp,BASE/name)
def svc(op):
    sp.run(['systemctl',op,UNIT],check=True)
def ready(r):
    for _ in range(30):
        try:
            req=urllib.request.Request('http://127.0.0.1:47313/wersja-live',headers={'Host':os.environ['ONE_HOST'],'Tailscale-User-Login':os.environ['ONE_USERS'].split(',')[0].strip()})
            with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(req,timeout=2) as res:
                if json.load(res)==r:
                    return res.headers.get('x-one-busy')
        except (OSError,ValueError):pass
        time.sleep(1)
    raise RuntimeError('Brak potwierdzenia uruchomienia wersji')
def probe(dest,snapshot):
    with tempfile.TemporaryDirectory(dir=BASE/'trial') as td:
        tmp=Path(td)
        if snapshot:shutil.copytree(snapshot,tmp,dirs_exist_ok=True)
        for obj in [tmp,*tmp.rglob('*')]:shutil.chown(obj,user='biegamy-live',group='biegamy-live')
        sp.run(['/usr/bin/node',str(BASE/'brama.mjs')],cwd=dest,env=dict(os.environ,ONE_PROBE='1',ONE_DATA=td),user='biegamy-live',group='biegamy-live',extra_groups=[],check=True,timeout=120)
def activate(dest,rollback=False):
    r=info(dest);old=(BASE/'current').resolve(strict=True)
    if dest==old:return
    if not rollback:check(r['sequence']>info(old)['sequence'],'Stara sekwencja')
    validate(dest)
    busy=ready(info(old))
    if not rollback and busy!='0':
        print('Aktualizacja odłożona: edycja, zapis lub brak sygnału bramy')
        return False
    svc('stop')
    try:
        check(not any(p.is_symlink() for p in DATA.rglob('*')),'Nieoczekiwany link w danych')
        size=sum(p.stat().st_size for p in DATA.rglob('*') if p.is_file())
        for d in (BASE,COPIES):check(shutil.disk_usage(d).free>size*3+256*1024**2,'Za mało miejsca')
        backup=COPIES/str(time.time_ns())
        shutil.copytree(DATA,backup)
        probe(dest,backup)
        link('previous',old)
        link('current',dest)
        svc('start');ready(r)
    except BaseException:
        svc('stop');link('current',old);svc('start');ready(info(old))
        raise
    print('Aktywne',r['version'],r['sha'])
def download(name,p,limit):
    with urllib.request.urlopen(URL+name,timeout=20) as res:
        check(res.geturl()==URL+name,'Nieoczekiwany adres')
        data=res.read(limit+1)
        check(0<len(data)<=limit,'Rozmiar pliku')
        p.write_bytes(data)
def signed(p,sig):
    with p.open('rb') as f:
        sp.run(['ssh-keygen','-Y','verify','-f',str(BASE/'allowed_signers'),'-I','wydanie','-n','biegamy-live','-s',str(sig)],stdin=f,check=True)
def refresh():
    if (BASE/'hold').exists():return
    with tempfile.TemporaryDirectory(dir=BASE) as d:
        sig=Path(d)/'release.tgz.sig';p=Path(d)/'release.tgz'
        download(sig.name,sig,16384)
        if (BASE/'last.sig').exists() and (BASE/'last.sig').read_bytes()==sig.read_bytes():return
        download(p.name,p,32*1024**2);signed(p,sig)
        dest=unpack(p)
        if dest!=(BASE/'current').resolve() and info(dest)['sequence']<=info((BASE/'current'))['sequence']:raise ValueError('Stara sekwencja')
        try:
            if activate(dest) is False:return
        except BaseException:
            (BASE/'hold').touch()
            raise
        os.replace(sig,BASE/'last.sig')
if __name__=='__main__':
    os.umask(0o022)
    with (BASE/'lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        op=sys.argv[1]
        if op=='init':
            check(not (BASE/'current').is_symlink(),'Jest instalacja')
            dest=unpack(Path(sys.argv[2]));probe(dest,None);link('current',dest)
        elif op=='update':refresh()
        elif op=='rollback':
            (BASE/'hold').touch();activate((BASE/'previous').resolve(strict=True),True)
        elif op=='check':ready(info(BASE/'current'))
        else:raise ValueError(op)
