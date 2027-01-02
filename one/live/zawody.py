"""Ochrona zawodów: radio i wyniki mają pierwszeństwo przed BiegaMy. Kod kalendarza: Wicedyrektor (wicedyrektor/m3-arm64 4ea4f9fa, zawody/guard.py).
Zmiana Klaudiusza I: zamiast kontenera pilnuje usługi biegamy-live, a aktualizacja pyta też o najbliższe pół godziny.
  OPEN  działa wszystko   PREP  od 60 minut przed startem: bez aktualizacji i bez startu, działające BiegaMy zostaje
  RACE  od 30 minut przed startem: BiegaMy stoi   HOLD  nie wiadomo, czy są zawody, albo plik STOP: BiegaMy stoi
Na maszynie bez zawodów w /etc/biegamy-live.conf jest linia ONE_ZAWODY=brak i kalendarza nie ma."""
import fcntl,json,os,re,subprocess,sys
from datetime import datetime,timedelta,timezone
from pathlib import Path
CONF=Path('/etc/biegamy-live');DZIENNIK=Path('/var/lib/biegamy-live-zawody')
ONE='biegamy-live.service';PRACE=('biegamy-live-update.service',)
MIN=timedelta(minutes=1)
def chwila(v):
    if not re.fullmatch(r'\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d',v):raise ValueError('czas z przesunięciem strefy')
    return datetime.fromisoformat(v).astimezone(timezone.utc)
def bez_powtorzen(pary):
    d={}
    for k,v in pary:
        if k in d:raise ValueError('powtórzone pole')
        d[k]=v
    return d
def tryb(data,now):
    if set(data)!={'enabled','valid_from','valid_until','events'}:raise ValueError('pola kalendarza')
    od,do=map(chwila,(data['valid_from'],data['valid_until']))
    if data['enabled'] is not True or not od<=now<do:return 'HOLD'
    if do-od>timedelta(days=31) or not isinstance(data['events'],list):return 'HOLD'
    znane=set();stan='OPEN'
    for e in data['events']:
        if set(e)!={'id','start','end','finished_at'}:raise ValueError('pola imprezy')
        if not re.fullmatch('[a-z0-9-]{1,60}',e['id']) or e['id'] in znane:raise ValueError('id imprezy')
        znane.add(e['id']);a,b=chwila(e['start']),chwila(e['end'])
        if b<=a:raise ValueError('koniec przed startem')
        meta=e['finished_at']
        if meta is not None:
            meta=chwila(meta)
            if not a<=meta<=now:raise ValueError('meta')
        if now>=a-30*MIN and (not meta or now<max(b,meta)+30*MIN):stan='RACE'
        if stan!='RACE' and a-60*MIN<=now<a-30*MIN:stan='PREP'
    return 'RACE' if do-now<=15*MIN else stan
def pamietaj(data,now,katalog):
    # Impreza, która weszła w okno ochrony, zostaje zapamiętana, aż ktoś wpisze metę. Usunięcie jej z kalendarza niczego nie odblokuje.
    with (katalog/'lock').open('a') as l:
        fcntl.flock(l,fcntl.LOCK_EX);p=katalog/'pending.json'
        stare=json.loads(p.read_text()) if p.exists() else {}
        if not isinstance(stare,dict):return 'HOLD'
        po_id={e['id']:e for e in data['events']}
        if not stare.keys()<=po_id.keys():return 'HOLD'
        czeka={}
        for k,e in po_id.items():
            a,b=chwila(e['start']),chwila(e['end'])
            if k in stare:b=max(b,chwila(stare[k]))
            if now>=a-30*MIN or k in stare:
                m=e['finished_at']
                if not m or now<max(b,chwila(m))+30*MIN:czeka[k]=b.isoformat()
        if czeka!=stare:
            t=katalog/'pending.tmp'
            with t.open('w') as f:json.dump(czeka,f);f.flush();os.fsync(f.fileno())
            t.replace(p);fd=os.open(katalog,os.O_DIRECTORY)
            try:os.fsync(fd)
            finally:os.close(fd)
        return 'RACE' if czeka else 'OPEN'
def czytaj(conf=CONF,now=None,*,dziennik=None,naprzod=timedelta(0),bez_zawodow=None):
    if (conf/'STOP').exists():return 'HOLD'
    try:
        if bez_zawodow if bez_zawodow is not None else os.environ.get('ONE_ZAWODY')=='brak':return 'OPEN'
        if now is None:
            z=subprocess.run(['timedatectl','show','-p','NTPSynchronized','--value'],capture_output=True,text=True,timeout=4,check=True)
            if z.stdout.strip()!='yes':return 'HOLD'
            now=datetime.now(timezone.utc)
        plan=json.loads((conf/'calendar.json').read_text(),object_pairs_hook=bez_powtorzen);w=tryb(plan,now)
        if dziennik is not None and w!='HOLD':
            s=pamietaj(plan,now,dziennik)
            if s!='OPEN':return s
        # Aktualizacja trwa do kilku minut i nie może wejść w przygotowania do startu.
        if naprzod and w=='OPEN':w=tryb(plan,now+naprzod)
        return w
    except (OSError,ValueError,TypeError,KeyError,OverflowError,RecursionError,subprocess.SubprocessError):return 'HOLD'
def zywe(**k):return czytaj(dziennik=DZIENNIK if DZIENNIK.exists() else None,**k)
def systemctl(*a):return subprocess.run(['systemctl',*a],capture_output=True,text=True,timeout=10)
def tyk(stan):
    if stan=='PREP':return 0
    if stan!='OPEN':
        w=[systemctl('--no-block','stop',n).returncode for n in (ONE,*PRACE)]
        return int(any(w))
    # Nie podnosimy usługi, która sama padła: to zadanie jej własnego Restart=, a potem człowieka.
    if systemctl('is-enabled',ONE).returncode or systemctl('show','-p','ActiveState','--value',ONE).stdout.strip()!='inactive':return 0
    return systemctl('--no-block','start',ONE).returncode
def main(a):
    if a==['tyk']:s=zywe();print(s,flush=True);return tyk(s)
    if a==['stan']:print(zywe());return 0
    if a==['wolno-one']:return int(zywe()!='OPEN')
    if a==['wolno-aktualizacja']:return int(zywe(naprzod=30*MIN)!='OPEN')
    if len(a)==3 and a[0]=='podglad':print(czytaj(Path(a[1]),chwila(a[2]),bez_zawodow=False));return 0
    return 2
if __name__=='__main__':sys.exit(main(sys.argv[1:]))
