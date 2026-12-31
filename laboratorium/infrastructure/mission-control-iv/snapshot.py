"""Online, syntetyczny klon RC26. Kopia każdego pliku osobno."""
import json,sqlite3,sys,tempfile,shutil,time,hashlib
from pathlib import Path
src=Path(sys.argv[1])
t=time.monotonic()
with tempfile.TemporaryDirectory() as d:
    dest=Path(d)
    files=sorted(src.glob('*.sqlite'))
    assert len(files)==5
    for p in files:
        a=sqlite3.connect(p.as_uri()+'?mode=ro',uri=True)
        b=sqlite3.connect(dest/p.name)
        a.backup(b,pages=128)
        a.close()
        b.close()
    done=time.monotonic()
    size=0
    for f in dest.glob('*.sqlite'):
        size+=f.stat().st_size
        restored=dest/'restore'
        shutil.copyfile(f,restored)
        assert hashlib.sha256(f.read_bytes()).digest()==hashlib.sha256(restored.read_bytes()).digest()
        x=sqlite3.connect(restored)
        assert x.execute('pragma integrity_check').fetchall()==[('ok',)]
        x.close()
    import resource
    ru=resource.getrusage(resource.RUSAGE_SELF)
    io={k:int(v) for k,v in (s.split(": ") for s in open("/proc/self/io"))}
    print(json.dumps(dict(cpu=1000*(ru.ru_utime+ru.ru_stime),rss=ru.ru_maxrss/1024,io=io,bytes=size,copy_ms=1000*(done-t),total_ms=1000*(time.monotonic()-t))))
