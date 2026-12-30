import json,itertools
def facts(file):
    return [json.loads(line) for line in file.read_text().splitlines() if line.startswith('{')]
def balances(base):
    for key,count,title in [('undo',14,'Decyzja o kopiach'),('edit',13,'Korekta, wycofanie i przywrócenie'),('date',11,'Rozkład okresów przy równym saldzie'),('remove',3,'Usunięcie u źródła')]:
        path='trust/'+key+'.log'
        data=[v for v in facts(base/path) if 'book' in v]
        complete=len(data)==len({v['stage'] for v in data})==count and all(v['book']=='legacy/dla-fabianka' for v in data)
        bad=[r for r in data if r['expected']!=r['one'] or r['expected']!=r['action'] or r['distribution']]
        yield key,'Dla Fabianka · '+title+' · różnice '+str(len(bad))+'/'+str(count),'INCOMPLETE' if not complete else 'BLOCK' if bad else 'PASS',path
    rows=[r for r in facts(base/'order.txt') if 'mode' in r]
    expected=set(itertools.product(itertools.permutations(('manual','strava','intervals')),['batch','staged']))
    complete=len(rows)==12 and {(tuple(r['order']),r['mode']) for r in rows}==expected
    bad=[r for r in rows if not r['sameSource'] or r['delta']!=4257 or r['first']!=r['repeat'] or len(r['first']['rows'])!=1]
    yield 'order','Źródło i tożsamość biegu w 12 wariantach','INCOMPLETE' if not complete else 'BLOCK' if bad else 'PASS','order.txt'
    path='trust/deletion4.log'
    rows=facts(base/path)
    complete=len(rows)==8 and {(v['revoke'],v['refresh'],v['action']) for v in rows}==set(itertools.product([False,True],[False,True],['add','withdraw']))
    ok=all(r['expected']==r['actual']==(4257 if r['action']=='add' else 0) for r in rows)
    yield 'deletion4','Ulica Fabianka · osiem wariantów po usunięciu konta','INCOMPLETE' if not complete else 'PASS' if ok else 'BLOCK',path
