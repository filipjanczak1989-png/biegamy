import live as a
import json,tempfile,sys,shutil
from pathlib import Path
from unittest.mock import patch
with tempfile.TemporaryDirectory() as td:
    a.BASE=Path(td)
    (a.BASE/'releases').mkdir()
    src=a.unpack(Path(sys.argv[1]))
    a.link('current',src)
    dest=a.BASE/'test'
    shutil.copytree(src,dest)
    def change(n,**fields):
        p=dest/n
        p.write_text(json.dumps({**json.loads(p.read_bytes()),**fields}))
    for n,fields in [('wersja.json',dict(sha='0'*40)),('one/alpha/mobile/wydanie.json',dict(sequence=29)),('one/alpha/mobile/wydanie.json',dict(approved=False)),('one/alpha/mobile/wydanie.json',dict(maxClient=0)),('release.json',dict(version='2.0.0')),('one/wersje.json',{'kalendarz.html':'0'*64})]:
        change(n,**fields)
        try:a.validate(dest)
        except ValueError:pass
        else:raise AssertionError(n)
        shutil.copyfile(src/n,dest/n)
    change('one/alpha/mobile/wydanie.json',sequence=29)
    change('release.json',sequence=29)
    with patch.object(a,'svc') as svc,patch.object(a,'ready',side_effect=['1',None,'0','0']),patch.object(a,'probe'):
        a.DATA=a.BASE/'data';a.DATA.mkdir()
        a.COPIES=a.BASE/'copies';a.COPIES.mkdir()
        assert a.activate(dest) is False and a.activate(dest) is False
        svc.assert_not_called()
        a.activate(dest)
        assert [x.args[0] for x in svc.call_args_list]==['stop','start']
        assert (a.BASE/'current').resolve()==dest
    print('6 rozbieżności odrzuconych, 2 odroczenia i wznowienie OK (symulacja)')
