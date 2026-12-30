"""Kontrola zamrożonej macierzy offline. Zależności: Python Playwright, Chromium."""
import csv, json, os, hashlib
from pathlib import Path
from collections import Counter
from playwright.sync_api import sync_playwright
p=Path(__file__).resolve().parent
r=list(csv.reader((p/'macierz.csv').open(encoding='utf-8-sig'),delimiter=';'))[1:]
m=json.loads((p/'ready/doctor.json').read_text())
assert len(r)==len({x[0] for x in r})==285
assert all(x[-1]==m['product'] and (x[4] or x[2]=='NOT TESTED') for x in r)
assert Counter(s['status'] for s in m['steps'].values())=={'PASS':8,'BLOCK':5}
print(m['product'],round(sum(s['seconds'] for s in m['steps'].values()),2),'s')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM','/usr/bin/chromium'))
    t=b.new_page(offline=True)
    t.set_content((p/'index.html').read_text(encoding='utf8'))
    assert t.locator('tbody tr:visible').count()==285
    links=t.locator('a').evaluate_all("aa=>aa.map(a=>a.getAttribute('href'))")
    assert all((p/a).is_file() for a in links)
    t.select_option('#s','BLOCK')
    assert t.locator('tbody tr:visible').count()==14
    t.fill('#q','VI-01')
    assert t.locator('tbody tr:visible').count()==1
    print('Chromium',b.version,'285 / BLOCK 14 / VI-01 1',len(links),'links OK')
    b.close()
raw=(p.parent/'radar/xvi/wynik/katalog.json').read_bytes()
assert hashlib.sha256(raw).hexdigest()=='9dc436c06849e44e00ccfb3e468eb60e30016ba605da77d29103186a1a07abb6'
a=json.loads(raw)
assert len({x['id'] for x in a})==len(a)==130
assert Counter(x['etap'] for x in a)=={'TOP30':30,'K100':100}
assert all(x['publikacja'] is False and x['media']=='wyłączone' and x['zatwierdzenie']=='oczekuje' for x in a)
print('RADAR 130/130',hashlib.sha256(raw).hexdigest())
