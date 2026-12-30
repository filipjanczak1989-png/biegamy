"""Tylko kopia syntetycznej bazy RC26. Brak zapisu do źródła."""
import subprocess,sqlite3,sys,hashlib,shutil,tempfile,asyncio
from pathlib import Path
assert not sys.flags.optimize
def digest(p):
    return hashlib.sha256(p.read_bytes()).digest()
def counts(p):
    db=sqlite3.connect(p.as_uri()+'?mode=ro',uri=True)
    try:
        assert db.execute('pragma integrity_check').fetchall()==[('ok',)]
        return [db.execute('select count(*) from '+t).fetchone()[0] for t in ('plan_biegow','przyjete_importy')]
    finally:db.close()
def fault(src):
    with tempfile.TemporaryDirectory() as td:
        d=Path(td)
        base=d/'baza'
        shutil.copyfile(src,base)
        reference=counts(base)
        assert reference==[53575,50163]
        good=d/'last';shutil.copyfile(base,good)
        checksum=digest(good)
        child=subprocess.run([sys.executable,'-I','-c',"""
import os,sqlite3
a=sqlite3.connect('baza')
b=sqlite3.connect('pending')
def fail(s,n,total):
    if 0<n<total//2:os._exit(47)
a.backup(b,pages=32,progress=fail)
"""],cwd=d)
        assert child.returncode==47 and digest(good)==checksum and counts(good)==reference
        assert digest(d/'pending')!=checksum and digest(base)==checksum
        print('PASS przerwana kopia i poprzedni komplet',reference)
        with base.open('r+b') as f:f.write(bytes(4096))
        try:counts(base)
        except sqlite3.DatabaseError:pass
        else:raise AssertionError()
        clean=d/'clean'
        shutil.copyfile(good,clean)
        assert digest(clean)==checksum and counts(clean)==reference
        print('PASS uszkodzenie, wykrycie, czyste odtworzenie i ponowne otwarcie')
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'etap-V'))
from tury import Lab
async def ai():
    l=Lab(':memory:',(100,100,100,100),(3,3))
    k=('lab','a')
    s=l.room(k);s.consent=True
    calls=[]
    async def ok():return 'clear'
    async def unavailable(text):
        calls.append(True)
        raise TimeoutError()
    async def request():
        try:return await l.turn(k,'lab',ok,unavailable,100)
        except TimeoutError:return None
    assert await request() is None
    assert l.db.execute('select phase,charged from ledger').fetchall()==[('unknown',100)]
    assert await request() is None and len(calls)==1 and not s.history
    assert l.hold(('lab','b'),1,'reader') is None
    print('PASS timeout, rezerwa zachowana, brak ponowienia i blokada drugiego toru')
fault(Path(sys.argv[1]))
asyncio.run(ai())
