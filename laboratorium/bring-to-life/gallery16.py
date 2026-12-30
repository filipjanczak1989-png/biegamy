from pathlib import Path
import base64,sys
o=Path(sys.argv[1])
s="""<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>BiegaMy · Train With Us</title>
<style>body{background:#0d1014;color:white;font:16px system-ui;max-width:1500px;margin:auto;padding:3vw}h1{font-size:clamp(34px,6vw,80px);margin:18px 0}h2{margin-top:42px;border-top:1px solid #444;padding-top:20px}b,summary{color:#ff994b}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,282px),1fr));gap:16px}img{width:100%;border-radius:12px;display:block;margin:10px 0}summary{cursor:pointer}article:has(details[open]){grid-column:1/-1}article:has(details[open]) img{width:auto;max-width:100%;margin:auto}</style>
<b>BIEGAMY / RC XVI</b><h1>Trenuj z nami</h1>Symulacje na danych laboratoryjnych. Wybierz podpis, aby powiększyć zrzut."""
for title,w,items in [
 ('Region i pamięć',360,'space map saved'),('Ćwiczenia',360,'list detail guide voice'),('Tryb lekki',390,'start list mirror voice'),('Najmniejszy ekran',320,'guide voice'),('Coach i Studio · 1366 × 584',1366,'coach guide')]:
 s+='<h2>'+title+'</h2><section>'
 for f in items.split():
  t=dict(space='Za mało miejsca',map='Wstrzymanie',saved='Pobrany region',list='Biblioteka',detail='Warianty',guide='Wiesław',voice='Poprawianie wypowiedzi',start='Studio',mirror='Lustro',coach='Podgląd z karty zawodnika')[f]
  data=base64.b64encode((o/f'{f}{w}.png').read_bytes()).decode()
  s+=f'<article><details><summary>{t}</summary></details><img alt="{t}" src="data:image/png;base64,{data}"></article>'
 s+='</section>'
(o/'Galeria.html').write_text(s+'<p>🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE</p></html>')
