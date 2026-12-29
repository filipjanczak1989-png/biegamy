from profiles import profiles
from lab import *
from rules import *
import csv
root=W/'wyniki'
def data(path):return json.loads((root/path).read_text())
def table(path,cols,rows):
 with (root/path).open('x') as f:
  w=csv.writer(f);w.writerow(cols.split('|'));w.writerows(rows)
if __name__=='__main__':
 rows=[]
 for group in ['marsz2','rower','sila']:
  for i in range(7):
   try:
    r=data(f'{group}/{i}.json');exp={k:r[k] for k in ['dzien','czas','metry','rodzaj']}
    counts=[s.count(exp) for s in (data(group+'/before.json'),r['after'],data(group+'/restart.json')['rows'])]
    rows.append([group,i+1,*exp.values(),*counts,'PASS' if counts==[0,1,1] else 'FAIL'])
   except FileNotFoundError:rows.append([group,i+1,*['']*7,'INCOMPLETE'])
 for k in range(3):
  for r in data(f'tydzien/{k}.json'):
   rows.append([r['user'],r['dayNo'],r['dzien'],r['czas'],r['metry'],'Tempo',*[len(r[key]) if key in r else '' for key in ['before','after','reopen']],r['status']])
 table('tygodnie.csv','Profil|Lp|Dzień|Sekundy|Metry|Rodzaj|Przed|Po|Ponownie|Wynik',rows)
 table('profile.csv','Persona|Konto|Rola|Zadanie|Cel|Zakres dowodu|Materiał',[[*v,n,d] for v,n,d in zip(profiles,['tydzień','tylko wąski ekran','przerwano dzień 5','tydzień','tydzień, konto ma historię','bez potwierdzonego planu maratonu','tydzień','tydzień','tylko przejście do wiadomości','timeout, wielkość grupy niepotwierdzona','pola bez synchronizacji','tylko skok zegara','konto zawiera wcześniejszy bieg','bez dwóch lat danych'],['marsz2','role/1','tydzien/1','tydzien/2','tydzien/0','role/5','rower','sila','role/8','role/9','C4-s/fields','role/11','role/12','role/13'])])
 table('gpx.csv','Numer|Plik|Kontrola komunikatu lub obliczeń',[[i,data(f'import2/{i}.json')['file'],('PASS' if gpx(i,data(f'import2/{i}.json')['text']) else 'FAIL') if i<3 else 'NOT TESTED'] for i in range(7)])
 records=[]
 for folder in ['demo2','B4-b','D4-b','C4-b','B4-s','D4-s','C4-s']:
  for file in sorted((root/folder).glob('*.json')):
   r=json.loads(file.read_text())
   if 'visible' not in r:continue
   records.append([folder,file.stem,r['sha'],r.get('steps',''),r['ms'],r['scroll'],r['overflow'],r['focusVisible'],r['cls'],r.get('changed',''),r['visible'],r['problems'],bool(re.search('Czekam na odpowiedź|Aktualizuję…',r['text'])),str(file.relative_to(root))])
 table('ekrany.csv','Kopia|Widok|SHA|Kroki od punktu wejścia|ms z oczekiwaniem|Y|Nadmiar X|Fokus widoczny|Przesunięcia łącznie|Zmiana tytułu|Widoczne środki|Sygnały DOM|W trakcie ładowania|Źródło',records)
