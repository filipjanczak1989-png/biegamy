"""Rejestr dla każdego nowego pomiaru, bez kasowania poprzednich."""
from lab import *
from rules import *
import csv
root=W/'wyniki'
tag=sys.argv[1]
def read(path):return json.loads((root/path).read_text())
def check(rule):
 try:return 'FAIL' if rule() else 'PASS'
 except (KeyError,IndexError,FileNotFoundError,TypeError):return 'NOT TESTED'
rows=[]
for t in sys.argv[2:]:
 b=t+'-b/';s=t+'-s/'
 def screen(f):
  d=read(b+f+'.json')
  if not d['visible'] or 'Czekam na odpowiedź' in d['text']:raise KeyError
  return d
 def hello():
  v=screen('night')['text']
  if not re.search('Dzień dobry|Dobry wieczór|Dobranoc|Cześć',v):raise KeyError
  return night(v)
 def am():
  if not read('format/'+t+'-b-form.json')['marker']:raise KeyError
  return True
 def cover():
  v=screen('start')
  if 'Porozmawiaj' not in v['text']:raise KeyError
  if 'Porozmawiaj' not in v['visible'] and not any(q[:2]==['zasłonięty środek','Porozmawiaj'] for q in v['problems']):raise KeyError
  return any(q[:2]==['zasłonięty środek','Porozmawiaj'] for q in v['problems'])
 for n,func,path in [('01',hello,b+'night.png'),('02',lambda:not read(s+'content.json')['hit'],s+'social.png'),('03',lambda:'Zamknij' not in screen('keyboard')['visible'],b+'keyboard.png'),('04',am,b+'form.png'),('05',cover,b+'start.png')]:
  rows.append(['J4-'+n,t,git(W/t,'rev-parse','HEAD'),check(func),path])
with (root/tag).open('x') as f:
 w=csv.writer(f);w.writerow(['id','kopia','sha','wynik lokalnej reguły','dowód']);w.writerows(rows)
