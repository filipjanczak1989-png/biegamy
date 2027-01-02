"""Próba na prawdziwym Linuksie z systemd: instalacja z paczki, granice, aktualizacja, odrzucenia, zawody, awaria i powrót. Tylko jednorazowa maszyna, nigdy prawdziwy serwer.
sudo python3 one/live/proba-serwera.py <katalog rozpakowanej paczki> <katalog z wydaniami: dobre/ zepsute/ starsze/> <klucz testowy>"""
import functools,http.client,http.server,json,os,re,shutil,subprocess as sp,sys,threading,time
from datetime import datetime,timedelta,timezone
from pathlib import Path
PACZKA,WYD,KLUCZ=map(lambda x:Path(x).resolve(),sys.argv[1:4])
if os.environ.get('CI')!='true' or os.geteuid():sys.exit('Ta próba zmienia system. Uruchamia się tylko na jednorazowej maszynie CI, jako root.')
B=Path('/opt/biegamy-live');D=Path('/var/lib/biegamy-live');CONF=Path('/etc/biegamy-live.conf');KAL=Path('/etc/biegamy-live/calendar.json');HOST='one.test.ts.net';ile=0
def krok(t):
  global ile;ile+=1;print('OK  '+t,flush=True)
def sh(*a,ok=True,**k):
  w=sp.run(a,capture_output=True,text=True,**k)
  if ok and w.returncode:raise AssertionError(' '.join(map(str,a))+'\n'+w.stdout[-2500:]+w.stderr[-2500:]+sp.run(['journalctl','-u','biegamy-live*','-n','40','--no-pager'],capture_output=True,text=True).stdout[-3000:])
  return w
def pyt(metoda,sciezka,tresc=None,kto='filip@test',**n):
  c=http.client.HTTPConnection('127.0.0.1',47313,timeout=5);c.request(metoda,sciezka,json.dumps(tresc) if tresc is not None else None,{'Host':HOST,'Tailscale-User-Login':kto,'Content-Type':'application/json','apikey':'ten-komputer',**({'Origin':'https://'+HOST} if metoda!='GET' else {}),**n});r=c.getresponse();t=r.read()
  try:return r.status,json.loads(t or b'null'),r
  except ValueError:return r.status,t,r
def wersja():
  try:return pyt('GET','/wersja-live')[1]['version']
  except (OSError,TypeError,KeyError):return None
def czekaj(f,s=60,co='warunek'):
  for _ in range(s*2):
    if f():return
    time.sleep(.5)
  raise AssertionError('nie doczekano: '+co+'\n'+sh('journalctl','-u','biegamy-live*','-n','60','--no-pager',ok=False).stdout[-4000:])
stan=lambda:sh('systemctl','show','-p','ActiveState','--value','biegamy-live.service').stdout.strip()
def aktualizuj(ok=True):
  sh('systemctl','reset-failed','biegamy-live-update.service',ok=False);w=sh('systemctl','start','biegamy-live-update.service',ok=False);d=sh('journalctl','-u','biegamy-live-update.service','-n','14','--no-pager').stdout
  assert (w.returncode==0)==ok,d;return d
def zawody(*imprezy,do=20):
  t=datetime.now(timezone.utc).replace(microsecond=0);f=lambda m:(t+timedelta(minutes=m)).isoformat()
  KAL.write_text(json.dumps({'enabled':True,'valid_from':f(-1440),'valid_until':f(do*1440),'events':[{'id':i,'start':f(a),'end':f(b),'finished_at':None if m is None else f(m)} for i,a,b,m in imprezy]}))
# Instalacja
CONF.write_text('ONE_HOST=%s\nONE_USERS=filip@test,kasia@test\n'%HOST);CONF.chmod(0o600);shutil.copy(str(KLUCZ)+'.pub',PACZKA/'wydawca.pub')
w=sh('bash','install.sh','check',cwd=PACZKA);print(w.stdout);assert not B.exists();krok('Kontrola niczego nie zmienia')
w=sh('bash','install.sh','install',cwd=PACZKA,ok=False);assert w.returncode and 'calendar.json' in w.stdout and stan()!='active',w.stdout;krok('Bez kalendarza zawodów instalacja się zatrzymuje')
shutil.rmtree(B,ignore_errors=True);KAL.parent.mkdir(exist_ok=True);zawody();t0=time.time();w=sh('bash','install.sh','install',cwd=PACZKA);print(w.stdout[-900:]);pierwsza=wersja();assert pierwsza;krok('Instalacja w %d s, działa %s'%(time.time()-t0,pierwsza))
p=dict(x.split('=',1) for x in sh('systemctl','show','biegamy-live.service','-p','MainPID,MemoryMax,MemorySwapMax,CPUQuotaPerSecUSec,TasksMax,User,MemoryCurrent,IOWriteBandwidthMax').stdout.strip().splitlines());print(p)
assert p['MemoryMax']=='536870912' and p['MemorySwapMax']=='0' and p['CPUQuotaPerSecUSec']=='500ms' and p['TasksMax']=='64' and p['User']=='biegamy-live'
cg=Path('/sys/fs/cgroup')/sh('systemctl','show','-p','ControlGroup','--value','biegamy-live.service').stdout.strip().lstrip('/');print('cgroup',{n:(cg/n).read_text().strip() for n in ('cpu.max','memory.max','memory.swap.max','pids.max','io.max') if (cg/n).exists()});assert (cg/'cpu.max').read_text().startswith('50000 ');krok('Granice procesora i pamięci naprawdę działają w jądrze')
assert sh('ls','-ld',D).stdout.startswith('drwx------') and pyt('GET','/wersja-live',kto='obcy@test')[0]==403;gn=sh('python3','-c','import socket\nfor l in open("/proc/net/tcp").read().splitlines()[1:]:\n a=l.split()\n if a[3]=="0A" and int(a[1].split(":")[1],16)==47313:print(a[1].split(":")[0])').stdout.split();assert gn==['0100007F'],gn;krok('Słucha tylko lokalnie, dane zamknięte, obcy odbija się')
s,k,_=pyt('POST','/konto-one/auth/v1/konta',{'nazwa':'Filip','haslo':'sosnowy las 77'});assert s==200,k;s,z,_=pyt('POST','/konto-one/auth/v1/token?grant_type=password',{'email':k['login'],'password':'sosnowy las 77','zapamietaj':True});assert s==200;krok('Konto założone, telefon zapamiętany')
def nadal():
  global z
  s,n,_=pyt('POST','/konto-one/auth/v1/token?grant_type=refresh_token',{'refresh_token':z['refresh_token']});assert s==200,n;z=n;assert [x['nazwa'] for x in pyt('GET','/konto-one/auth/v1/konta')[1]['konta']]==['Filip']
# Kanał z tej maszyny
kanal=Path('/tmp/kanal');kanal.mkdir(exist_ok=True);serwer=http.server.ThreadingHTTPServer(('127.0.0.1',48080),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(kanal)));serwer.RequestHandlerClass.log_message=lambda *a:None;threading.Thread(target=serwer.serve_forever,daemon=True).start()
l=B/'live.py';t=l.read_text();a=re.search(r"^URL='.*'$",t,re.M).group(0);l.write_text(t.replace(a,"URL='http://127.0.0.1:48080/'"))
def wystaw(n,klucz=KLUCZ,psuj=False):
  for x in kanal.iterdir():x.unlink()
  shutil.copy(WYD/n/'release.tgz',kanal);sh('ssh-keygen','-Y','sign','-f',str(klucz),'-n','biegamy-live',str(kanal/'release.tgz'))
  if psuj:
    with (kanal/'release.tgz').open('ab') as f:f.write(b'X')
NOWA=json.loads((WYD/'dobre/opis.json').read_text())['version']
obcy=Path('/tmp/obcy');sh('ssh-keygen','-q','-t','ed25519','-N','','-f',str(obcy));wystaw('dobre',klucz=obcy);d=aktualizuj(ok=False);assert wersja()==pierwsza;krok('Wydanie podpisane obcym kluczem odrzucone')
aktualizuj();assert wersja()==pierwsza;krok('Odrzucone wydanie nie wraca co dwie minuty')
wystaw('dobre',psuj=True);aktualizuj(ok=False);assert wersja()==pierwsza;krok('Uszkodzona paczka odrzucona')
wystaw('starsze');d=aktualizuj();assert wersja()==pierwsza and 'starsze' in d,d;krok('Starsze wydanie pominięte bez alarmu')
wystaw('dobre');pyt('POST','/edycja-live');d=aktualizuj();assert wersja()==pierwsza and 'ktoś właśnie pisze' in d,d;krok('Gdy ktoś pisze, aktualizacja czeka')
zawody(('bieg',45,105,None));d=aktualizuj();assert wersja()==pierwsza;sh('systemctl','start','biegamy-live-zawody.service');time.sleep(2);assert stan()=='active';krok('Godzinę przed startem: BiegaMy działa, aktualizacja czeka')
zawody(('bieg',20,80,None));sh('systemctl','start','biegamy-live-zawody.service');czekaj(lambda:stan()=='inactive',30,'zatrzymanie na zawody');krok('Pół godziny przed startem: BiegaMy stoi')
sh('systemctl','start','biegamy-live.service',ok=False);time.sleep(2);assert stan()!='active';zawody();sh('systemctl','start','biegamy-live-zawody.service');time.sleep(3);assert stan()!='active','wykreślenie imprezy odblokowało serwer';krok('W czasie zawodów nie da się go włączyć, nawet usuwając imprezę z kalendarza')
zawody(('bieg',-120,-60,-45));Path('/var/lib/biegamy-live-zawody/pending.json').write_text(json.dumps({'bieg':(datetime.now(timezone.utc)-timedelta(minutes=60)).isoformat(timespec='seconds')})) # jakby plan od początku kończył się godzinę temu
sh('systemctl','start','biegamy-live-zawody.service');czekaj(lambda:wersja()==pierwsza,40,'powrót po zawodach');nadal();krok('Po mecie i pół godziny przerwy BiegaMy wstaje samo, telefon nadal zalogowany')
zawody();czekaj(lambda:pyt('GET','/wersja-live')[2].getheader('x-one-busy')=='0',150,'koniec pisania');t0=time.time();d=aktualizuj();assert wersja()==NOWA,d;nadal();h=pyt('GET','/wersja-live')[1];krok('Aktualizacja %s → %s w %d s, konto i zapamiętany telefon zostały'%(pierwsza,NOWA,time.time()-t0))
assert len(list(Path('/var/backups/biegamy-live').iterdir()))>=1 and (D/'live.json').exists() and len(json.loads((D/'live.json').read_text()))==2;krok('Jest kopia sprzed aktualizacji i zapis, kiedy weszła')
pid=sh('systemctl','show','-p','MainPID','--value','biegamy-live.service').stdout.strip();os.kill(int(pid),9);czekaj(lambda:wersja()==NOWA,40,'wstanie po zabiciu');nadal();krok('Zabity program wstaje sam')
wystaw('zepsute');aktualizuj(ok=False);czekaj(lambda:wersja()==NOWA,40,'powrót po zepsutym');nadal();krok('Wydanie, które nie wstaje, odrzucone, działa poprzednie')
sh('bash','-c','set -a;. /etc/biegamy-live.conf;set +a;python3 -B /opt/biegamy-live/live.py powrot');assert wersja()==pierwsza;nadal();krok('Ręczny powrót do poprzedniej wersji, dane zostały');aktualizuj();assert wersja()==pierwsza;krok('Po ręcznym powrocie aktualizacje stoją, dopóki człowiek ich nie wznowi')
(Path('/etc/biegamy-live')/'STOP').touch();sh('systemctl','start','biegamy-live-zawody.service');czekaj(lambda:stan()=='inactive',30,'STOP');(Path('/etc/biegamy-live')/'STOP').unlink();krok('Plik STOP zatrzymuje od ręki')
sh('systemctl','start','biegamy-live-zawody.service');czekaj(lambda:wersja()==pierwsza,40,'start po STOP');print('PAMIĘĆ po próbie',int(sh('systemctl','show','-p','MemoryCurrent','--value','biegamy-live.service').stdout)//1048576,'MB, szczyt',int(sh('systemctl','show','-p','MemoryPeak','--value','biegamy-live.service').stdout.strip() or 0)//1048576,'MB')
print('KROKI',ile)
