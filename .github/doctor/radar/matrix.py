"""Osobna kolumna prób roboczych. Nie zmieniaj dowodów 1.4.2."""
from importer import D, SHA, load, require, table
import csv
with (D.parent/'nlb142/funkcje.csv').open(encoding='utf-8-sig') as f:
    rows=list(csv.DictReader(f,delimiter=';'))
require(len(rows)==len(set(r['ID'] for r in rows))==285,'macierz')
e=D/'rc143'
doc=load(e/'results.json')
require(doc['product']==SHA,'SHA')
live=(e/'live14.txt').read_text()
require(doc['steps']['goals14']['status']=='PASS' and 'RC14-UI ["RC14-B"]' in live
        and 'po zmianie nazwy Baza II 26500 [30001, 0, 41002, 34997]' in live
        and 'odczyty 0' in live and 'Zgłoszenia bólu · 1' in live,'sprawdź dowody')
for r in rows:
    id=r['ID']
    state,proof={
        'XIV-16':('PASS RC14-G','goals14.txt + live14.txt'),
        'XIV-09':('BLOCK RC14-B','live14.txt'),
        'XIV-08':('PASS po F5','live14.txt'),
        **{f'XIV-{n}':('PASS laboratorium','goals14.txt') for n in (12,13,14,15,17)}
    }.get(id,('NOT TESTED',''))
    r['Próby 1.4.3 '+SHA]=state
    r['Dowód rc143']=proof
table(e/'macierz285.csv',rows)
