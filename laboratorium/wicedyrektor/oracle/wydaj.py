"""Buduj z konkretnego wydania Git bez uruchamiania jego kodu przy kluczu podpisu."""
from pathlib import Path
import tempfile,subprocess as sp,sys,json,hashlib,tarfile,re,os
here=Path(__file__).resolve().parent
repo='https://github.com/filipjanczak1989-png/biegamy.git'
feed='refs/heads/wydanie/oracle-live'
def git(*args,cwd=here):
    return sp.check_output(['git',*args],cwd=cwd)
def require(cond,msg):
    if not cond:raise SystemExit(msg)
def get(sha,path):
    return git('show',sha+':'+path)
def build(sha,tmp):
    # Używamy wyłącznie przypiętej listy plików ze znanego generatora.
    builder=get(sha,'one/prywatne/zbuduj-paczke.py')
    require(hashlib.sha256(builder).hexdigest()=='f755473e97da2f0afc9815a77841ed873645fc15ffa9e41acb1e6cb39413a1c3','Zmieniono generator. Wymagany przegląd listy plików.')
    m=json.loads(get(sha,'one/alpha/mobile/wydanie.json'))
    v=m['version'];seq=m['sequence']
    require(re.fullmatch(r'\d+\.\d+\.\d+',v) and type(seq)==int and seq>=28 and m['approved'] is True and m['channel']=='personal-alpha' and m['api']==1 and m['database']==dict(read='director-iii',write='director-iii',migration='none'),'Niezgodne wydanie, API lub migracja')
    files=tmp/'pliki';files.mkdir()
    with (tmp/'one.tar').open('wb') as f:sp.run(['git','archive','--format=tar',sha],stdout=f,cwd=here.parents[2],check=True)
    sums={}
    def add(n,b):
        p=files/n
        require(p.resolve().is_relative_to(files) and n not in sums,'Niezgodna ścieżka')
        if n in ('js/bieg.mjs','zawodnik.html','kalendarz.html'):scan=re.sub(rb'[\w.+-]+@[\w.-]+',b'',b)
        else:scan=b
        require(not re.search(rb'[\w.+-]+@(gmail|wp|onet|o2|interia)\.[a-z]{2,}|sb_secret_[A-Za-z0-9_-]{12,}|BEGIN [A-Z ]*PRIVATE KEY',scan),'Wymagany przegląd '+n)
        p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b);sums[n]=hashlib.sha256(b).hexdigest()
    with tarfile.open(tmp/'one.tar') as t:
        for entry in t:
            if entry.isfile() and w_paczce(entry.name):add(entry.name,t.extractfile(entry).read())
    r,month,d=git('show','-s','--format=%cs',sha).decode().strip().split('-')
    month='stycznia lutego marca kwietnia maja czerwca lipca sierpnia września października listopada grudnia'.split()[int(month)-1]
    add('wersja.json',json.dumps(dict(numer=v,sha=sha,stan='kandydat',data=f'{int(d)} {month} {r}',wezel='24.12.0'),ensure_ascii=False,indent=1).encode())
    (files/'sumy.json').write_text(json.dumps(sums,sort_keys=True))
    out=tmp/'release.tgz'
    sp.run([sys.executable,'-B',str(here/'pack.py'),str(files),str(out)],check=True)
    require(out.stat().st_size<=32*1024**2,'Za duże wydanie')
    return v,seq,out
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

def publish(sha,key,tmp):
    v,seq,out=build(sha,tmp)
    if not key:return
    ref='refs/heads/wydanie/one-'+v
    require(git('ls-remote',repo,ref).split()[:1]==[sha.encode()],'Brak zgodnej gałęzi wydania')
    old=git('ls-remote',repo,feed).split()[0].decode()
    git('init','-q', '-b','wydanie/oracle-live',cwd=tmp)
    git('fetch','-q','--depth=1',repo,feed,cwd=tmp)
    require(git('rev-parse','FETCH_HEAD',cwd=tmp).decode().strip()==old,'Kanał się zmienił')
    git('update-ref',feed,old,cwd=tmp)
    git('read-tree','HEAD',cwd=tmp)
    with (tmp/'before').open('wb') as f:sp.run(['git','show','HEAD:release.tgz'],cwd=tmp,stdout=f,check=True)
    (tmp/'before.sig').write_bytes(git('show','HEAD:release.tgz.sig',cwd=tmp))
    pub=sp.check_output(['ssh-keygen','-y','-f',str(key)]).decode().strip() if key.suffix!='.pub' else key.read_text().strip()
    require(re.fullmatch('ssh-ed25519 [A-Za-z0-9+/=]+( [^\n]*)?',pub),'Wymagany klucz wydawcy Ed25519')
    (tmp/'trust').write_text('wydanie '+(here/'start-28.pub').read_text().strip()+'\nwydanie '+pub+'\n')
    def verify(p):
        with p.open('rb') as f:sp.run(['ssh-keygen','-Y','verify','-f',str(tmp/'trust'),'-I','wydanie','-n','biegamy-live','-s',str(p)+'.sig'],stdin=f,check=True)
    verify(tmp/'before')
    with tarfile.open(tmp/'before') as t:prev=json.load(t.extractfile('release.json'))
    require(seq>prev['sequence'],'Sekwencja już wydana lub starsza')
    sp.run(['ssh-keygen','-Y','sign','-f',str(key),'-n','biegamy-live',str(out)],check=True)
    verify(out)
    git('add','--','release.tgz','release.tgz.sig',cwd=tmp)
    git('commit','-qm',f'One LIVE {v} · {seq} · {sha}',cwd=tmp)
    git('push',repo,'HEAD:'+feed,cwd=tmp)
    require(git('rev-parse','HEAD',cwd=tmp).strip()==git('ls-remote',repo,feed).split()[0],'Sprawdź publikację')
    print('Opublikowano',v,sha)
if __name__=='__main__':
    require(len(sys.argv)==3 and re.fullmatch('[a-f0-9]{40}',sys.argv[1]),'wydaj.py PEŁNY_SHA --sprawdz|KLUCZ_WYDAWCY')
    with tempfile.TemporaryDirectory() as d:
        publish(sys.argv[1],None if sys.argv[2]=='--sprawdz' else Path(sys.argv[2]).resolve(strict=True),Path(d))
