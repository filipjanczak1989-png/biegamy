from pathlib import Path
import json,re
d=Path('wyniki')
def get(f):return (d/f).read_text()
def read(f):return json.loads(get(f))
matrix=[]
def add(env,case,result,evidence):
    matrix.append([env,case,result,evidence])
for p in sorted(d.glob('*.log')):
    m=re.search(r'ℹ pass (\d+)',get(p.name))
    if m:
        assert 'ℹ fail 0\n' in get(p.name)
        add('Node',p.stem,m[1]+' OK',p.name)
for f in ['SamokontrolaKt.log','SamokontrolaZapisuKt.log']:
    add('JVM',f.split('.')[0],get(f).splitlines()[-1],f)
for line in get('crash.log').splitlines():
    add('JVM',line,'RYZYKO' if 'nowy' in line or 'doKopii=true' in line else 'obserwacja','crash.log')
runs=read('sync.json')['wyniki']
assert len(runs)==6 and all(r['ok'] and r['wOne']+r['wycofanych']==11 for r in runs)
add('JVM + One localhost','6 przebiegów',str({k:sum(r[k] for r in runs) for k in runs[0] if k not in ('ok','ziarno')}),'sync.json')
for rid in ['52664390949','52672790226','52675377254','update']:
    name=rid+'.json'
    a=read(name)
    tests=a if rid=='update' else a['tests']
    for x in tests:add('Emulator CI '+rid,x['nazwa'],('OK próby' if x['ok'] else 'BŁĄD')+' '+str(x.get('szczegol',''))[:125],name)
a=read('gpx.json')
assert len(a)==200
for k in ('before','after'):
    b=[abs(x[k]-x['target']) for x in a if x['noise'] and x['target']]
    add('Node',k+' • GPX w ruchu z szumem',f'MAE {sum(b)/len(b):.2f} m, ponad 3% {sum(v>36 for v in b)}/{len(b)}','gpx.json')
for line in get('import.log').splitlines():add('Node','Import',line,'import.log')
for line in get('cache.log').splitlines():add('Atrapa','Głos',line,'cache.log')
add('Tesseract.js + parser','8 syntetycznych obrazów',get('ocr.log').splitlines()[-1],'ocr.log')
for case in ['restart Androida','aktualizacja podczas aktywnego pomiaru','odłączenie Bluetooth','połączenie','alarm','brak pamięci RAM','GPS i bateria M12','instalacja bazy 3']:
    add('Odbiór sprzętowy',case,'NIE WYKONANO','M12.md')
Path('MACIERZ.md').write_text('# Macierz dowodów\n\nWiersz OK oznacza zaliczenie konkretnej asercji. Wiersze informacyjne CI nie oceniają dźwięku ani baterii.\n\n|Poziom|Próba|Wynik|Plik w wyniki/ lub instrukcja|\n|---|---|---|---|\n'+''.join('| '+' | '.join(str(v).replace('|','/').replace('\n',' ') for v in row)+' |\n' for row in matrix)+'\nASTRA CLOUD III — OPERATION NEVER LOSE A RUN\n')
