import json
rows=json.load(open('results/scores.json'))
names={'vosk':'Vosk bezpośrednio','one':'Vosk port One','ks':'sherpa + Parakeet INT8','co':'Cohere Nano','para':'Parakeet HF'}
print('''# Wyniki dla zamrożonego korpusu

Mniej błędów słów (WER) oznacza lepszy wynik. Kolumny trybów podają WER w procentach. Zgodność całej frazy po normalizacji.

| ASR | WER % | Zwykła | Szybka | Szum | Fraza /60 | Liczby /36 | Dystans /12 | Tempo /12 | 174 /3 | Nie /12 | Nadmiarowe nie /48 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|''')
for r in rows:
    a=r['all']
    print('|',names[r['model']],'|',*([str(r[k]['wer'])+' |' for k in ['all','normal','fast','noise']]+[str(a[k])+' |' for k in ['exact','numeric','distance','pace','cadence','neg','falseNeg']]))
print('''
| ASR | Pliki MiB | Start s | p50 ms | p95 ms | RSS MiB | CPU s | CPU % | RTF | Powtórzone po restarcie /4 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
'''.rstrip())
for r in rows:
    print('|',names[r['model']],'|',round(r['bytes']/1048576,1),'|',*[str(r[k])+' |' for k in ['init','p50','p95','rssMiB','cpuSec','cpuPercent','rtf','restart']])
print('''
| ASR | Cisza | Ucięte „nie kończ treningu” | Koniec przerwy | Został jeden kilometr | Zwolnij | Zakończ trening |
|---|---|---|---|---|---|---|''')
for r in rows:
    print('|',names[r['model']],'|',*[(s or '∅')+' |' for s in r['probes'].values()])
print('\n∅ oznacza pusty wynik. Szczegóły metody i zastrzeżenia w README.md.\n\nASTRA CLOUD III — OPERATION HEAR ME — SPEAK TO ME')
