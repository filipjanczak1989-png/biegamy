"""Jednorazowa bramka zgodności artefaktów i testy negatywne."""
import copy,sys,tempfile
from qualify import D,data,verify,check,run,sha,Path
import json
path=Path(sys.argv[1])
src,base=data(path)
expected=D/'wynik'
with tempfile.TemporaryDirectory() as d:
    out=Path(d)/'dane'
    run(path,out)
    check(sorted(p.name for p in out.iterdir())==sorted(p.name for p in expected.iterdir()),'pliki')
    for file in sorted(out.iterdir()):
        check(file.read_bytes()==(expected/file.name).read_bytes(),file.name)
        print('PASS',file.name,sha(file.read_bytes()))
    bad=Path(d)/'bad.json'
    bad.write_text('[]')
    try:data(bad)
    except ValueError:print('PASS odrzucenie obcej wersji JSON')
    else:raise RuntimeError('SHA')
rows=json.loads((expected/'katalog.json').read_text())
verify(rows,base,src)
for i,k,v in [(0,'id','przysiad'),(30,'free_id',rows[31]['free_id']),(1,'nazwa_pl','  Wspięcie na palce '),(31,'sprzet',[]),(0,'publikacja',True),(1,'media','zdjęcia'),(30,'opis_pl','inny ruch'),(35,'free_commit',''),(4,'powiazany_id','nieistniejący'),(0,'fizjo','zatwierdzone'),(0,'etap','K100')]:
    changed=copy.deepcopy(rows)
    changed[i][k]=v
    try:verify(changed,base,src)
    except (ValueError,KeyError):print('PASS odrzucenie zmiany',k)
    else:raise RuntimeError(k)
print('PASS 30 + 100, bez zgody na publikację ćwiczeń w produkcie')
