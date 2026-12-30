"""Izolowane, syntetyczne ćwiczenie. Bez wejść z produkcji."""
import hashlib,hmac,json,secrets,sqlite3,tempfile
from pathlib import Path
from time import monotonic
def check(ok):
    if not ok: raise ValueError("kwarantanna")
def seal(key,obj):
    data=json.dumps(obj,sort_keys=True).encode()
    return data,hmac.digest(key,data,'sha256')
def verify(key,pair):
    data,tag=pair
    check(hmac.compare_digest(hmac.digest(key,data,'sha256'),tag))
    return json.loads(data)
def run(kind):
    t=monotonic()
    key,witness=secrets.token_bytes(32),secrets.token_bytes(32)
    rows=[['ok',1,'wynik-42' if kind=='wyniki' else 'utwor-A'],
          ['forget',2,'skasowane'],['ok',3,'cofniete']]
    pack=seal(key,[kind,1,rows])
    ledger=seal(witness,[kind,3,['forget'],[3]])
    def restore(dest,archive,journal,latest):
        check(not any(dest.iterdir()))
        k,seq,items=verify(key,archive)
        check(journal is not None)
        service,rev,users,objects=verify(witness,journal)
        check(k==service==kind and seq<=rev==latest)
        safe=[r for r in items if r[0] not in users and r[1] not in objects]
        check(safe==[rows[0]])
        if kind=='wyniki':
            db=sqlite3.connect(dest/'nowa.db')
            with db:
                db.execute('create table results(owner,id primary key,result)')
                db.executemany('insert into results values(?,?,?)',safe)
            check(db.execute('pragma integrity_check').fetchone()==('ok',))
            check(db.execute('select * from results').fetchall()==[tuple(rows[0])])
            db.close()
        else:
            for owner,i,title in safe:
                (dest/str(i)).write_bytes(title.encode())
                (dest/'okladka').write_bytes(b'LAB')
            (dest/'playlista').write_text(json.dumps([r[1] for r in safe]))
            check(json.loads((dest/'playlista').read_text())==[1])
            with (dest/'1').open('rb') as f:
                f.seek(2)
                check(f.read()==b'wor-A')
            check(not (dest/'2').exists() and not (dest/'3').exists())
            check((dest/'okladka').read_bytes()==b'LAB')
    for a,l in [((pack[0]+b'x',pack[1]),ledger),(pack,None),
                (pack,seal(witness,[kind,2,[],[]])),(pack,seal(witness,['other',3,[],[]]))]:
        with tempfile.TemporaryDirectory() as d:
            try:restore(Path(d),a,l,3)
            except ValueError:check(not list(Path(d).iterdir()))
            else:raise AssertionError()
    with tempfile.TemporaryDirectory() as d:restore(Path(d),pack,ledger,3)
    print(kind,'PASS model + 4 odmowy',round(monotonic()-t,4),'s')
for k in ('wyniki','radio'):run(k)
