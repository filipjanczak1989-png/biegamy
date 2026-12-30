"""Backend rozliczeń Haiku TEST. Nie ma klienta sieciowego ani dostępu do klucza API."""
import sqlite3, datetime, json, tempfile, re, sys
from pathlib import Path
from contextlib import closing
from concurrent.futures import ThreadPoolExecutor

MODEL='claude-haiku-5-5'
SCHEMA="""CREATE TABLE ledger (
 id TEXT PRIMARY KEY, d TEXT NOT NULL, u TEXT NOT NULL,
 bound INTEGER NOT NULL, outmax INTEGER NOT NULL, cost INTEGER NOT NULL,
 inp INTEGER, wr INTEGER, hit INTEGER, outp INTEGER, actual INTEGER
) STRICT"""
def conn(p,mode='rw'):
    return closing(sqlite3.connect((p/'ledger.sqlite').resolve().as_uri()+'?mode='+mode,uri=True,timeout=3))
def valid(x): return type(x) is int and 0<x<=10**9
def token(x): return isinstance(x,str) and re.fullmatch('[a-f0-9]{32,64}',x)
def price(i,w,h,o):
    # Mikro-USD. Wpis cache 5 min. Tylko standardowy cennik krótkich zapytań.
    return (100*i+125*w+10*h+500*o+999)//1000
def reserve(p,request,user,purpose,bound,now=None):
    """Przed wysyłką. bound to górny limit całego wejścia przekazany przez zaufany serwer."""
    try:
        if not (token(request) and token(user) and valid(bound)): return False
        out={'rozumienie':200,'wypowiedz':400}[purpose]
        stamp=(now or datetime.datetime.now(datetime.timezone.utc)).date().isoformat()
        with conn(p) as db:
            db.execute('BEGIN IMMEDIATE')
            cfg=json.loads((p/'policy.json').read_text())
            if ((p/'STOP').exists() or not (p/'ENABLED').is_file() or cfg['enabled'] is not True or
                cfg['model']!=MODEL or cfg['rate_usd_per_million']!=[0.10,0.125,0.01,0.50] or
                stamp>datetime.date.fromisoformat(cfg['valid_until']).isoformat() or
                not all(valid(cfg[k]) for k in ('day','month','person_day','person_month','max_input')) or
                bound>min(8192,cfg['max_input'])): return False
            # Całe wejście jak najdroższy zapis cache. Brak zwalniania rezerwacji po timeout.
            amount=price(0,bound,0,out)
            for k,cond,args in [('day','d=?',(stamp,)),('month','substr(d,1,7)=?',(stamp[:7],)),
                    ('person_day','d=? and u=?',(stamp,user)),('person_month','substr(d,1,7)=? and u=?',(stamp[:7],user))]:
                total=db.execute('SELECT coalesce(sum(cost),0) FROM ledger WHERE '+cond,args).fetchone()[0]
                if total+amount>cfg[k]: return False
            db.execute('INSERT INTO ledger(id,d,u,bound,outmax,cost) VALUES(?,?,?,?,?,?)',(request,stamp,user,bound,out,amount))
            db.commit()
            return True
    except Exception: return False

def record(p,request,usage):
    # Tylko liczniki. Nie wolno tu podawać pełnej odpowiedzi ani treści użytkownika.
    fields=('input_tokens','cache_creation_input_tokens','cache_read_input_tokens','output_tokens')
    if not token(request) or set(usage)!=set(fields): raise ValueError('STOP nieznane rozliczenie')
    i,w,h,o=[usage[k] for k in fields]
    if any(type(x) is not int or x<0 for x in (i,w,h,o)): raise ValueError('STOP nieprawidłowe użycie')
    with conn(p) as db:
        db.execute('BEGIN IMMEDIATE')
        row=db.execute('SELECT bound,outmax FROM ledger WHERE id=? AND actual IS NULL',(request,)).fetchone()
        if not row or i+w+h>row[0] or o>row[1]: raise ValueError('STOP niespójny pomiar')
        db.execute('UPDATE ledger SET inp=?,wr=?,hit=?,outp=?,actual=? WHERE id=?',(i,w,h,o,price(i,w,h,o),request))
        db.commit()

def report(p,month,user=None):
    if not re.fullmatch(r'[0-9]{4}-[0-9]{2}',month) or (user is not None and not token(user)): raise ValueError()
    with conn(p,'ro') as db:
        row=db.execute("""SELECT count(*),sum(actual IS NULL),sum(inp),sum(wr),sum(hit),sum(outp),sum(cost),sum(actual)
            FROM ledger WHERE substr(d,1,7)=? AND (? IS NULL OR u=?)""",(month,user,user)).fetchone()
    return dict(zip('operacje nierozliczone wejscie zapis_cache odczyt_cache wyjscie rezerwacja_uUSD pomiar_uUSD'.split(),[x or 0 for x in row]))

def test():
    with tempfile.TemporaryDirectory() as d:
        p=Path(d)
        cfg=json.loads((Path(__file__).parent/'szablony/policy.json').read_text())
        def put(**changes): (p/'policy.json').write_text(json.dumps({**cfg,**changes}))
        def ident(n):return '%032x'%n
        def trial(n,user=1,day=1):return reserve(p,ident(n),ident(user),'wypowiedz',800,datetime.datetime(2026,1,day))
        put()
        assert not trial(1)
        (p/'ENABLED').touch()
        with closing(sqlite3.connect(p/'ledger.sqlite')) as db: db.execute(SCHEMA)
        assert not trial(1)
        cfg.update(enabled=True,day=600,month=900,person_day=300,person_month=300)
        put(valid_until='2020-01-01')
        assert not trial(1)
        cfg.update(valid_until='2026-01-31')
        put()
        assert trial(1) and not trial(1,2) and not trial(2)
        assert not trial(3,1,2)
        with ThreadPoolExecutor(5) as pool:
            assert sum(pool.map(lambda i:trial(i,i),range(10,20)))==1
        assert not trial(20,99)
        (p/'STOP').touch()
        assert not trial(21,99,2)
        (p/'STOP').unlink()
        assert trial(21,99,2) and not trial(22,98,2)
        record(p,ident(1),dict(input_tokens=300,cache_creation_input_tokens=200,cache_read_input_tokens=100,output_tokens=50))
        r=report(p,'2026-01')
        assert r['rezerwacja_uUSD']==900 and r['pomiar_uUSD']==81 and r['nierozliczone']==2
        assert report(p,'2026-01',ident(1))['operacje']==1
        print('PASS Haiku OFF, termin, duplikaty, równoległość, 4 limity, STOP i usage',r)
if __name__=='__main__':
    if len(sys.argv)==1: test()
    elif len(sys.argv)==3: print(json.dumps(report(Path(sys.argv[1]),sys.argv[2])))
    else: sys.exit('budzet.py katalog YYYY-MM')
