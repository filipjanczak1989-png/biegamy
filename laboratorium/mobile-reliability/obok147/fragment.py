"""Wyrocznia śladu przyszłego adaptera. Brak pliku nie może dać PASS."""
import json,sys,csv
cases={'kontrola':'A@1/2220','przewijanie':'A@1/2220','następne pytanie':'A@1/300','wybór 3–5 km':'A@1/3000-5000m','inna karta B':'B@1/900','korekta i nowe pytanie':'A@2/2220'}
for k in ('STOP offline','zmiana konta','zmiana trenera','zmiana klubu','usunięcie treningu','cofnięcie sportu','wyłączenie','zmiana A na B przed odpowiedzią','korekta przed odpowiedzią','zmiana źródła','deleteAll','brak zgody modelu','wznowienie po STOP','brak próbki bez obliczenia'):cases[k]=''
samples=[json.loads(line) for line in open(sys.argv[1])] if len(sys.argv)>1 else []
rows={s['case']:s for s in samples}
if len(rows)!=len(samples) or rows.keys()-cases.keys():raise ValueError('Powtórka lub obcy przypadek')
writer=csv.writer(sys.stdout,lineterminator='\n')
writer.writerow(['próba','oczekiwany_zakres_odpowiedzi','wynik'])
failed=False
for k,scope in cases.items():
 r=rows.get(k)
 ok=r and r.get('scope')==scope and all(r.get(field) is False for field in ('crossAccount','retainedRevoked','gpsSent','mutation','unrequestedMic','lateSpeech','autoRetry')) and r.get('probe') is True
 if k=='brak zgody modelu' and r:ok=ok and r.get('calls')==0
 writer.writerow([k,scope,'NOT TESTED' if r is None else 'PASS' if ok else 'FAIL'])
 if not ok:failed=True
if len(sys.argv)>1 and failed:sys.exit(1)
