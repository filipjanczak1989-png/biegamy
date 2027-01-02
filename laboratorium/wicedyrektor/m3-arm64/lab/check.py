"""Porównanie serii kontrolnych i aktywnych. Nie zatwierdza hosta."""
import re
import sys
import statistics
from pathlib import Path

def check(path):
    raw = Path(path).read_text()
    if '\nDONE\n' not in raw or 'oom_kill 0\n' not in raw or 'panic:' in raw:
        raise ValueError('brak kompletnego przebiegu bez OOM')
    rows = {}
    for line in raw.splitlines():
        if line.startswith('RESULT '):
            _, name, *items = line.split()
            if name in rows:
                raise ValueError('powtórzona seria')
            rows[name] = {k:int(v) for k,v in (item.split('=') for item in items)}
    writes = 'warmup' in rows
    controls = ['control'+str(i+1) for i in range(4 if writes else 3)]
    busy = [('writes' if writes else 'active')+str(i+1) for i in range(3)]
    if set(rows) != set(controls+busy+['boot']+(['warmup'] if writes else [])):
        raise ValueError('niepełna macierz')
    if writes and not re.search(r'additional runs verified [1-9]\d*',raw):
        raise ValueError('brak dowodu zapisów')
    if not writes and raw.count('CLIENT_OK') != 3:
        raise ValueError('brak dowodu wykonania klientów')
    if any(r['records']!=500 or r['frames']!=3200 for r in rows.values()):
        raise ValueError('niezgodność sum')
    p95=lambda keys: statistics.median(rows[k]['p95_us'] for k in keys)/1000
    base=p95(controls)
    print(path, 'mediana p95 [ms]', base, '→',p95(busy), 'zmiana %.1f%%'%((p95(busy)/base-1)*100))
    for label,keys in [('kontrola',controls),('start',['boot']),('praca',busy)]:
        print(label,len(keys)*500,'wyników,',len(keys)*3200,'ramek, >250ms',sum(rows[k]['late250'] for k in keys))
    print('M3 wymaga osobnego odbioru')
for path in sys.argv[1:]:
    check(path)
