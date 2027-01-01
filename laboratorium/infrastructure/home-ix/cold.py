"""Isolation check for the extra MC VIII checkpoint. No access to other installations."""
import os,sys,shutil,tempfile,sqlite3,signal
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'ready-viii'))
from vault import Vault,DB,tree
os.umask(0o077)
with tempfile.TemporaryDirectory() as work:
    root=Path(work)
    src=root/'node'
    (src/'live').mkdir(parents=True)
    for n in DB:
        with sqlite3.connect(src/'live'/(n+'.sqlite')) as d:
            d.execute('create table sample(epoch integer)')
            d.execute('insert into sample values(1)')
        d.close()
    ledger=src/'witness'
    ledger.write_text('1')
    v=Vault(root/'objects',root/'control',True)
    v.save(src,'test')
    old=(root/'control/head').read_bytes()
    v.pending()
    for n in DB:
        with sqlite3.connect(src/'live'/(n+'.sqlite')) as d:
            d.execute('update sample set epoch=2')
        d.close()
    ledger.write_text('2')
    try:
        v.restore(root)
        raise AssertionError('unsafe')
    except ValueError:
        print('HOLD no current checkpoint')
    v.save(src,'test')
    current=v.head()
    expected=tree(src)
    ledger.unlink()
    assert not v.matches(src)
    print('HOLD missing witness after seal')
    ledger.write_text('1')
    assert not v.matches(src)
    print('HOLD stale witness after seal')
    ledger.write_text('2')
    for n in DB:
        f=src/'live'/(n+'.sqlite')
        data=f.read_bytes()
        with sqlite3.connect(f) as d:
            d.execute('update sample set epoch=1')
        d.close()
        assert not v.matches(src)
        f.write_bytes(data)
    print('HOLD five single-file swaps after seal')
    shutil.rmtree(src)
    pid=os.fork()
    if pid==0:
        read=v.read
        def kill(key):
            if key!=current['id']:os.kill(os.getpid(),signal.SIGKILL)
            return read(key)
        v.read=kill
        v.restore(root)
        os._exit(1)
    assert os.waitpid(pid,0)[1]==signal.SIGKILL and v.head()==current
    assert tree(v.restore(root))==expected
    print('PASS retry into fresh quarantine after SIGKILL')
    (root/'control/head').write_bytes(old)
    assert (v.restore(root)/'witness').read_text()=='1'
    print('LIMIT old authenticated control head accepted without independent proof')
