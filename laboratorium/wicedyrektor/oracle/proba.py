import os,tempfile,subprocess as sp,sys,shutil,json,tarfile,time
from pathlib import Path
import live as a
from unittest.mock import patch
os.environ.update(ONE_HOST='one.test.ts.net',ONE_USERS='test')
with tempfile.TemporaryDirectory() as d:
    root=Path(d);a.BASE=root/'srv';a.DATA=root/'state';a.COPIES=root/'copies'
    for p in (a.BASE/'releases',a.BASE/'trial',a.DATA,a.COPIES):p.mkdir(parents=True)
    src=Path(sys.argv[1]).resolve();old=a.unpack(src);a.link('current',old)
    assert a.info(old)['sequence']==28
    key=root/'tmp'
    sp.run(['ssh-keygen','-q','-t','ed25519','-N','','-f',str(key)],check=True)
    (a.BASE/'allowed_signers').write_text('wydanie '+key.with_suffix('.pub').read_text())
    feed=root/'feed';feed.mkdir()
    def build(seq,broken=False):
        with tempfile.TemporaryDirectory() as stage:
            folder=Path(stage);shutil.copytree(old,folder,dirs_exist_ok=True)
            (folder/'release.json').write_text(json.dumps(dict(a.info(old),sequence=seq,version='1.4.'+str(seq))))
            if broken:(folder/'oracle.mjs').write_text("process.exit(1)")
            with tarfile.open(feed/'release.tgz','w:gz') as f:
                for q in folder.rglob('*'):
                    if q.is_file():f.add(q,arcname=str(q.relative_to(folder)))
            (feed/'release.tgz.sig').unlink(missing_ok=True)
            sp.run(['ssh-keygen','-Y','sign','-f',str(key),'-n','biegamy-live',str(feed/'release.tgz')],check=True)
    proc=None
    def svc(op):
        global proc
        if op=='start':
            proc=sp.Popen(['node','oracle.mjs'],cwd=a.BASE/'current',env=dict(os.environ,ONE_DATA=str(a.DATA)))
        elif proc:
            proc.terminate();proc.wait(20);proc=None
    def probe(dest,snapshot):
        with tempfile.TemporaryDirectory() as td:
            shutil.copytree(snapshot,td,dirs_exist_ok=True)
            sp.run(['node','oracle.mjs'],cwd=dest,env=dict(os.environ,ONE_DATA=td,ONE_PROBE='1'),check=True)
    a.svc=svc;a.probe=probe
    a.download=lambda n,p,l:shutil.copyfile(feed/n,p)
    try:
        svc('start');a.ready(a.info(old));print('start OK')
        (a.DATA/'kontrola').write_text('ok')
        build(29)
        with (feed/'release.tgz').open('ab') as f:f.write(b'X')
        try:a.refresh();raise AssertionError()
        except sp.CalledProcessError:print('uszkodzenie odrzucone')
        build(29);a.refresh();a.refresh()
        assert a.info(a.BASE/'current')['sequence']==29 and len(list(a.COPIES.iterdir()))==1
        print('aktualizacja i powtórzenie OK')
        build(28)
        try:a.refresh();raise AssertionError()
        except ValueError as e:assert 'sekwencja' in str(e)
        print('stara wersja odrzucona')
        build(30,True)
        try:a.refresh();raise AssertionError()
        except sp.CalledProcessError:pass
        assert (a.BASE/'hold').exists() and a.info(a.BASE/'current')['sequence']==29
        print('nieudany rozruch i blokada ponowień OK')
        a.activate((a.BASE/'previous').resolve(),True)
        assert a.info(a.BASE/'current')['sequence']==28 and (a.DATA/'kontrola').read_text()=='ok'
        print('powrót na tych samych danych OK')
    finally:svc('stop')
