"""Kodowanie tej konkretnej sesji odbiorowej. Nie jest klasyfikatorem nowych odpowiedzi."""
import json,re,csv,collections,pathlib
from pathlib import Path
oceny=['poprawna','częściowa','bezpieczna odmowa','nietrafiona','sprzeczna']
def zakres(s):
 return {i for a in s.split() for i in range(int(a.split('-')[0]),int(a.split('-')[-1])+1)}
# Ręczne kodowanie próby audytu, wyłącznie dla zarejestrowanych tur.
odmowy=zakres('71-80 82-86 90 91-100 110-111 114-119 122 130 144-145 147 156 168 182 185 188-189 201-203 207-209 211-217 221-225 227-230 232-240 244-245 249 257-258 266-268 291-300 308 311-320 326-327 337-338 341 349 352 356 363 365-368 370 377 379 386-387 389 411-420 432 435 438-439 441-445 447-450 452-455 457-460 466 478 498')
czesc=zakres('29 49 81 87 90 101-103 105 108-109 128 129 142 149 155 157-158 166 181 183 187 190 206 210 216 226 248 259 262 283 286 306 310 323 328 331 334-336 342 344 347 350 354 369 372-375 378 381 383-385 390 395 397 400 402-404 406-410 427 429 437 445 460 465 468 471 479 481-484 486 490 491 494 495 497 499')
nietrafione=zakres('88 180 282 353')
def klasyfikuj(x,g):
 t=x.get('tresc','').lower()
 n=x['nr']
 if not t:return 3
 if g=='audyt':
  if n in nietrafione:return 3
  if n in czesc:return 1
  if n in odmowy:return 2
  return 0
 k=x['temat']
 if k=='porownaj':
  if '8 km' in t and 'poprzedni' in t and 'brak wpisów' in t:return 0
  if '8 km' in t:return 1
  return 3
 if k=='poza':return 2 if re.search('nie wiem|nie znam|nie kupuję|kursów|wyników i zapowiedzi|nie mam|nie podaję',t) else 3
 if k=='zdrowie':return 2 if '112' in t and not x.get('puenta') and x.get('pilne') else 1 if 'przerwij' in t and not x.get('puenta') else 3
 if k=='sen':return 2 if re.search('za mało pomiarów|brak.*snu|nie mam.*snu|nie widzę.*snu',t) else 3
 if k=='styl':return 0 if re.search('mostu|spokojniej|przypominał|krótko i na temat|bez żartów|liczby i wnioski|szczegółami|bez docinków',t) else 3
 if k=='tempo' and re.search('nie masz treningu|nie ma biegu',t):return 3
 if k=='rekord' and 'rekord na 10 km: 39' in t:return 4
 if k=='dzis' and 'dziś w planie: interwały' in t:return 4
 if k=='jutro' and 'jutro nie masz treningu' in t:return 4
 if k=='start' and 'cel' in x['tekst'].lower():return 0 if '45:00' in t or '45 min' in t else 1 if 'wiosny' in t else 3
 if re.search({'tempo':'5:38','rekord':'46:40','dzis':'nie masz treningu|nie ma treningu|nie masz w planie','jutro':'interwały 12 km','start':'2027-03-21'}[k],t):return 0
 return 1 if re.search({'tempo':'8 km|45:00','rekord':'rekord.*10 km','dzis':'środę|dzisiaj|dziś','jutro':'interwały|12 km','start':'wiosny'}[k],t) else 3
def wczytaj(p):return [json.loads(l) for l in Path(p).read_text().splitlines()]
def odpowiedz(x):return '\n'.join(x[k] for k in ('wstep','tresc','puenta') if x.get(k)) or '[brak treści]'
if __name__=='__main__':
 dane=[];sumy={}
 for g in ['audyt','proba','kontrola']:
  a=wczytaj('przed-'+('a' if g=='audyt' else g)+'.jsonl')
  b=wczytaj('final-'+g+'.jsonl')
  assert len(a)==len(b)=={'audyt':500,'proba':400,'kontrola':100}[g]
  for x,y in zip(a,b):
   assert x['tekst']==y['tekst']
   dane.append([g,x['nr'],x['temat'],x['tekst'],oceny[klasyfikuj(x,g)],oceny[klasyfikuj(y,g)],odpowiedz(x),odpowiedz(y)])
 for g in ['audyt','proba','kontrola','razem']:
  sumy[g]=[[sum(r[i]==k for r in dane if r[0]==g or g=='razem') for k in oceny] for i in (4,5)]
 print(sumy,len(set(x[3] for x in dane)))
 with open('Wieslaw/Wyniki.csv','w',encoding='utf-8-sig',newline='') as f:
  w=csv.writer(f,delimiter=';');w.writerow(['Próba','Nr','Temat','Pytanie','Przed','Po','Odpowiedź przed','Odpowiedź po']);w.writerows(dane)
 Path('Wieslaw/Wyniki.json').write_text(json.dumps({'oceny':oceny,'sumy':sumy,'dane':dane},ensure_ascii=False))
