from pathlib import Path
import sys,base64
out=Path(sys.argv[1])
s="""<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>BiegaMy · Galeria</title>
<style>body{background:#0d1014;color:white;font:16px system-ui;max-width:1450px;margin:auto;padding:3vw}h1{font-size:clamp(34px,6vw,80px);margin:18px 0}h2{margin-top:54px;border-top:1px solid #444;padding-top:20px}b,summary{color:#ff994b}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,265px),1fr));gap:16px}img{width:100%;border-radius:12px;display:block;margin:10px 0}summary{cursor:pointer}details[open]{grid-column:1/-1}details[open] img{width:auto;max-width:100%;margin:auto}footer{margin-top:70px}</style>
<b>BIEGAMY / LABORATORIUM</b><h1>Poranek i trening</h1>Wybierz podpis, aby powiększyć zrzut. Dane i rozmowy są symulowane."""
def group(title,items):
 global s
 s+=f'<h2>{title}</h2><section>'
 for f,t in items:
  data=base64.b64encode((out/(f+'.png')).read_bytes()).decode()
  s+=f'<article><details><summary>{t}</summary></details><img alt="{t}" src="data:image/png;base64,{data}"></article>'
 s+='</section>'
s=s.replace('details[open]','article:has(details[open])')
group('Coach · 100 osób · 1366 × 584',[('przed','Przed · 1 pełny wiersz'),('po','Po · 8 pełnych wierszy')])
group('W trakcie przeglądania',[('signal','Nowe zgłoszenie'),('quick','Szybki podgląd')])
group('Studio · projekty postaci',[('hosts','Prowadzący'),('speak','Odpowiedź Wiesława')])
for w,title in [(1366,'Niski ekran'),(390,'Telefon'),(360,'Telefon · lekki'),(1920,'Duży ekran')]:
 group(title+' · '+str(w)+' px',[(k+str(w),t) for k,t in zip(['studio','robot','world','mirror','breath'],['Wiesław','Czesław','World','Lustro','Oddech'])])
(out/'Galeria.html').write_text(s+'<footer>ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE</footer></html>')
