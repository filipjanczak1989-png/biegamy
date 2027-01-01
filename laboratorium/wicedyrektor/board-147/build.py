import json,csv,subprocess,re,hashlib
from pathlib import Path
from datetime import date
root=Path(__file__).resolve().parent
def read(n):return (root/n).read_text(encoding="utf-8")
d=json.loads(read("stan.json"))
def check(b):
 if not b: raise ValueError('Niezgodność danych lub dowodu')
def git(k,p):
 return subprocess.check_output(['git','show',d[k]+':'+p])
date.fromisoformat(d['date'])
for k in ['registry','one','native','rc']: check(re.fullmatch('[a-f0-9]{40}',d[k]))
reg=json.loads(git('registry','one/koordynacja/REJESTR-WYDAN.json'))
check(reg['kandydat']==d['one'] and any(x['sha']==d['one'] and x['sekwencja']==24 and x['stan']=='kandydat' for x in reg['wydania']))
check(json.loads(git('native','native-run/zgodnosc/one.json'))['sha']==d['one'])
check(d['apk'] in git('registry','one/koordynacja/ODBIOR-1.4.7.md').decode())
base='https://github.com/filipjanczak1989-png/biegamy/blob/'
refs={}
def ref(key,name,k,path):
 check(git(k,path))
 refs[key]=[name,base+d[k]+'/'+path]
for key,name,file in [('scope','Podział odbioru','ODBIOR-1.4.7'),('author','Raport Architekta','ODBIOR'),('A','Karta A · One','WERDYKT-ONE-1.4.7'),('B','Karta B · Wiesław','WERDYKT-WIESLAW-1.4.7'),('list','Otwarte sprawy','SPIS-1.4.7'),('maps','Plan map i Replay','PLAN-MAPY'),('assembly','Rejestr integracji','FINAL-ASSEMBLY'),('install','Instrukcja uruchomienia','WYDANIE-1.4.7')]:
 ref(key,name,'registry','one/koordynacja/'+file+'.md')
ref('registry','Rejestr wydań','registry','one/koordynacja/REJESTR-WYDAN.json')
ref('native','Zgodność Native Run','native','native-run/zgodnosc/one.json')
p='laboratorium/wicedyrektor/rc40/'
ref('rc','Raport RC XL','rc',p+'README.md')
check(d['one'] in git('rc',p+'README.md').decode())
for k,n in [('direct','Pięć odtworzeń'),('bez','Kontrola planów'),('boundary','Granica 30 dni'),('guard','Ochrona i eksport'),('clock','Dwie godziny 02:10')]:
 ref(k,n,'rc',p+'wyniki/'+k+'.log')
r=[json.loads(l) for l in git('rc',p+'wyniki/direct.log').decode().splitlines() if l.startswith('{')][1:]
check([x['round'] for x in r]==[1,2,3,4,5] and all(x['runs']==1500 and x['metres']==11749500 and x['refilled']==0 and not any(x['issues'].values()) for x in r))
for key,entry in d.get("reports",{}).items():
 name,sha,path=entry
 check(re.fullmatch('[a-z0-9_-]+',key) and key not in refs and re.fullmatch('[a-f0-9]{40}',sha))
 check(re.fullmatch('[a-zA-Z0-9_./-]+',path) and '..' not in path and re.fullmatch(r'[\w .·-]+',name))
 check(d['one'].encode() in subprocess.check_output(['git','show',sha+':'+path]))
 refs[key]=[name,base+sha+'/'+path]
d.update(refs=refs,rounds=r)
check(len(set(x[0] for x in d['team']))==len(d['team'])==10)
for row in d['areas']+d['team']+d['decisions']:
 check(row[-1] in refs and all(isinstance(s,str) and s.strip() and s[0] not in '=+-@' and '|' not in s for s in row))
for row in d['team']:
 check(row[2] in ['NOMINACJA','PASS','CZEKAMY','BLOCK','INCOMPLETE','FAIL','NOT TESTED'])
 if row[2]!='CZEKAMY':check(d['one'].encode() in subprocess.check_output(['git','show',refs[row[-1]][1][len(base):].replace('/',':',1)]))
check(type(d['revision']) is int and d['revision']>0)
(root/'live.json').write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
html=read('panel.tpl').replace('LIVE_CODE',read('live.js')).replace('DATA_JSON',json.dumps(d,ensure_ascii=False).replace('<','\\u003c'))
(root/'Panel.html').write_text(html,encoding='utf-8')
md=['# BiegaMy One 1.4.7 · Wspólny odbiór','Stan '+d['date']+' · sekwencja 24 · [instrukcja](README.md) · [panel do pobrania](Panel.html)','','One `'+d['one']+'` · Dane syntetyczne. Użytkowanie prywatne pozostaje wstrzymane.','']
with (root/'Odbior.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f,delimiter=';')
 w.writerow(['One SHA','Grupa','Temat','Stan','Odpowiedzialność','Opis','Źródło'])
 for key,title in [('areas','Gotowość'),('team','Zespół'),('decisions','Decyzje do podjęcia')]:
  md+=['## '+title,'','|Temat|Stan|Zakres lub właściciel|Opis|Źródło|','|---|---|---|---|---|']
  for row in d[key]:
   a,b,c,e=(row[0],row[1],row[4]+' · '+row[2],row[3]) if key=='areas' else (row[0],row[2],row[1],row[3]) if key=='team' else (row[0],'Otwarte',row[1],row[2])
   name,url=refs[row[-1]]
   w.writerow([d['one'],title,a,b,c,e,url])
   md.append(f'|{a}|{b}|{c}|{e}|[{name}]({url})|')
  md+=['']
(root/'Odbior.md').write_text('\n'.join(md),encoding='utf-8')
