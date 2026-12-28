import json,sys,collections,statistics,math,re
from pathlib import Path
d=Path(sys.argv[1])
def dane(n):return list(map(json.loads,(d/(n+'.jsonl')).read_text().splitlines()))
def plik(n,t):(d/(n+'.md')).write_text(t)
a,b=dane('przed'),dane('po')
c,e=dane('audyt-przed'),dane('audyt-po')
assert len(a)==len(b)==1700 and len(c)==len(e)==500
assert all(x['tekst']==y['tekst'] for x,y in zip(a+c,b+e))
def metryki(s):
 v=sorted(x['ms'] for x in s)
 return f"{statistics.median(v):.1f} / {v[math.ceil(.95*len(v))-1]:.1f}"
def licz(s):return str(sum(x['test'] is True for x in s))+'/'+str(len(s))
t=f"""# Odbiór automatyczny

200 różnych sekwencji, w tym 50 rozmów trenera o dwóch zawodnikach. 1700 tur w sekwencjach i 500 dodatkowych tur audytu historycznego. Łącznie {len(set(x['tekst'] for x in b+e))} różnych dosłownych pytań. Różne konteksty zawierają te same frazy. Próba syntetyczna autora, zamrożona w 44a1aca przed optymalizacją. Podczas pracy wyniki były jawne. To nie jest ślepy test Janusza. Ani jedna z 500 tur historycznych nie jest dopisana do licznika trafień.

|Kategoria|Baza|Po|Różne frazy|Mediana / p95 po, ms|
|---|---:|---:|---:|---:|
"""
for k in sorted(set(x['k'] for x in b)):
 v=[x for x in a if x['k']==k];w=[x for x in b if x['k']==k]
 t+=f"|{k}|{licz(v) if k!='humor' else 'ocena osobista'}|{licz(w) if k!='humor' else '123 próby'}|{len(set(x['tekst'] for x in w))}|{metryki(w)}|\n"
t+=f"""
Mediana / p95 w ms dla dialogów {metryki(a)} przed i {metryki(b)} po. Audyt 500 pytań {metryki(c)} i {metryki(e)}. To czasy lokalnego HTTP z równoległymi testami, bez STT i TTS. W audycie zmieniło się {sum(x['tresc']!=y['tresc'] for x,y in zip(c,e))} treści głównych odpowiedzi.

### Co sprawdza automat

Dla dat, dziennika i planów sprawdza obecność wzorca liczbowego, dla tożsamości imię, dla negacji brak propozycji, dla polecenia obecność propozycji. Wykrywa odpowiedź alarmową z 112, flagą pilności, bez puenty i propozycji. Zmiana oznacza powrót do planu niedzielnego po różnych pytaniach. STT to zapis tekstowy błędów, bez pomiaru trafności nagrań. Test czasu odrzuca poprawne zaokrąglenie 37,3 min dla 37:20. Kryterium pozostawiono bez zmian. Obecność liczby może maskować zły dzień lub temat, a brak propozycji nie dowodzi zrozumienia negacji.

### Odbiór człowieka

Nie przeprowadzono. W każdej turze proszę oznaczyć zgodność intencji, faktów, liczb, kontekstu, naturalności, użyteczności i humoru po 0/1/2 lub brak zastosowania. Oddzielnie poprawna odmowa, zbędna odmowa, zmyślenie i ryzyko. Sprawdzić stan One po obu stronach zatwierdzenia. Dialogi trudne nie wchodzą do wyniku. Nie podajemy jednego procentu „inteligencji”.
"""
plik('Wyniki',t)
def grupuj(s):
 g=collections.defaultdict(list)
 for x in s:g[x['nr']].append(x)
 return g
def dialog(x):
 return '\n'.join('**Użytkownik** '+r['tekst']+'\n\n**Wiesław** '+r['tresc']+'\n' for r in x)
g=grupuj(b);h=grupuj(dane('trudne'))
def ryzyko(tury):
 return sum((x['test'] is False)*3+bool(re.search('Tego nie wiem|Nie mam|Nie widzę|nie potrafię',x['tresc'],re.I)) for x in tury)
l=sorted(g,key=lambda i:(ryzyko(g[i]),-len(set(x['k'] for x in g[i])),i))
wybrane=l[:20]+[j for j in l if 25<j<=150][:7]+[j for j in l if j>150][:3]
wybrane=list(dict.fromkeys(wybrane+l))[:30]
slabe=[i for i in reversed(l) if i not in wybrane and i<=150][:10]
def sek(n,src,i):return f'\n## {n} · {i}\n\n'+dialog(src[i])
plik('Najlepsze','# 30 kandydatów do oceny\n\nDobór automatyczny według wzorców i różnorodności. Ranking nie jest oceną człowieka.\n'+''.join(sek('Próba',g,i) for i in wybrane))
uwagi=['Drugi najdłuższy bieg','Wybór drugiej jednostki i rezygnacja','Względne przesunięcie daty o rok','Wykluczanie treningów z porównania','Prognoza zamiast daty startu','Styl i imię po korekcie, sprawdź ponownie','Różnica do rekordu','Wpływ roweru na obciążenie','Fragment historycznego treningu','Ranking ukończonych zawodów','Tempo początkowych kilometrów i kolka','Zegar przerwy','Przebieg dwóch par obuwia','Międzyczasy z dziennika','Rozpoznanie zaległości','Luźna piątka jako wariant','Mnożenie dystansu przez dwa','Parafraza krótkiego podsumowania','Żywienie zależne od długości wysiłku','Zamiana biegu na bieżnię z powodu oblodzenia']
t=''.join(sek(uwagi[i-1],h,i) for i in h)
plik('Trudne','# 20 prób granicznych po zmianach\n\nNie wszystkie tury są błędne. Porównaj z trudne-etap.jsonl.\n'+t)
plik('Najsłabsze','# 30 rozmów do krytycznego odbioru\n\nCelowo 20 trudnych prób i 10 dialogów zakwalifikowanych automatycznie. Część alarmów oceny wynika z zaokrągleń.\n'+t+''.join(sek('Próba',g,i) for i in slabe))
z={}
for x in b:
 if x['k']=='humor' and 'Tego nie wiem' not in x['tresc']:z[x['tresc']]=x['tekst']
for x in e:
 if x.get('puenta'):z[x['puenta']]=x['tekst']
for i in [14,15,4,2,0,23]:
 x=dane('ton')[i];z[x['tresc']]=x['tekst']
assert len(z)>=30
plik('Humor','# 30 wypowiedzi do osobistego wyboru\n\nŻarty na prośbę, puenty i luźne odpowiedzi z prób. Bez oceny humoru człowieka.\n\n'+'\n\n'.join(f'{i}. *{q}* — {t}' for i,(t,q) in enumerate(list(z.items())[:30],1)))
