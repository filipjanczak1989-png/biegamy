"""Append the five XVII controls to the frozen 1.4.4 snapshot."""
import csv,html,json,hashlib,collections
from pathlib import Path
p=Path(__file__).resolve().parent
old=p.parent/'nlb144'
a,b=[json.loads((p/r/'results.json').read_text()) for r in ['run1','run2']]
assert a==b and a['status']=='BLOCK'
for f in [p/'run.py',p/'gate.mjs',p.parent/'sport8.mjs']:
    assert hashlib.sha256(f.read_bytes()).hexdigest()==a['files'][f.name]
with (old/'macierz.csv').open(encoding='utf-8-sig') as source:
    h,*data=csv.reader(source,delimiter=';')
assert len(data)==285 and all(r[-1]==a['product'] for r in data)
for r in data:r[4]=' '.join('../nlb144/'+f for f in r[4].split())
h[6:8]=['Priorytet (1.4.2 lub XVII)','Warunek (1.4.2 lub XVII)']
new=[
('Zamknięcie alarmu','P0','Pytanie i zgoda dotycząca kolegi kasują 112.','Utrzymać 112 w obu przypadkach, respektować jednoznaczne potwierdzenie.'),
('Ciągłość po restarcie','P0','112 utrzymany, po restarcie między dwoma sygnałami brak wezwania 112.','Zachować pilność reakcji po restarcie bez zbędnych danych.'),
('Tempo na milę','P1','5 km przy 8:00/mi daje 40:00 zamiast 24:51.','Rozróżnić /km i /mi dla 400 i 5000 m.'),
('Sekundy przy wyliczeniu tempa','P1','1:75 na 400 m przyjęte jako 2:15. Jawne 4:75/km poprawnie zakwestionowane.','Odrzucić sekundy 60, 75 i 99 w obu kierunkach, dopuścić 59.'),
('Prezentacja dystansu','P2','4 257 m daje 21:17, ale etykieta 4,3 km odpowiada 21:30.','Podać dystans zgodny z rachunkiem co do metra i poprawny czas.')]
for i,(task,pri,note,criterion) in enumerate(new,1):
    key=f'XVII-{i:02}'
    assert a['checks'][key]=='BLOCK'
    data.append([key,task,'BLOCK',note,'run1/node.txt run2/node.txt','Cloud III / K1',pri,criterion,'—',a['product']])
assert len(set(r[0] for r in data))==len(data)==290
with (p/'macierz.csv').open('w',encoding='utf-8-sig',newline='') as f:
    csv.writer(f,delimiter=';',lineterminator='\n').writerows([h,*data])
stats=collections.Counter(r[2] for r in data)
template=(old/'index.html').read_text()
e=html.escape
page=template.split('<option value="">')[0].replace('285 kontroli','290 kontroli')
page+='<option value="">Wszystkie</option>'+''.join(f'<option value="{k}">{k} ({v})</option>' for k,v in stats.items())+'</select> <output>290</output><p>285 wcześniejszych kontroli i 5 nowych. Osobno <a href="README.md">XV-01 i cykl życia alarmu</a>.</p><section><table><thead><tr>'+''.join('<th>'+v+'</th>' for v in h[:6])+'</tr></thead><tbody>'
for r in data[::-1]:
    page+='<tr data-s="'+r[2]+'">'+''.join('<td>'+(' '.join('<a href="'+e(a)+'">'+e(a if a.startswith('run') else a.split('/')[-1])+'</a>' for a in v.split()) if i==4 else e(v))+'</td>' for i,v in enumerate(r[:6]))+'</tr>'
page+='</tbody>'+template.split('</tbody>')[1]
(p/'index.html').write_text(page)
print(stats)
