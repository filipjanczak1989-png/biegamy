from pathlib import Path
from html import escape
d=Path(__file__).parent
with (d/'Galeria.html').open('w') as f:
 print('<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>One • Grand Inspection</title><style>body{background:#161616;color:white;font:16px system-ui;margin:4vw}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(315px,100%),1fr));gap:20px}a{color:#ffa15a}img{display:block;width:100%;height:390px;object-fit:contain;background:#080808}</style><h1>One • Grand Inspection</h1><p>Motyw oznacza próbę z kontrolą przełącznika. W pierwszej serii ekrany nazwa opisuje wybór przy wejściu. Otwórz obraz w pełnym rozmiarze.</p>',file=f)
 for folder in ['motyw','retry','ekrany','przed','poI','.','film']:
  print('<h2>'+folder+'</h2><main>',file=f)
  for p in sorted((d/folder).glob('**/*.mp4' if folder=='film' else '*.png')):
   u=escape(str(p.relative_to(d)))
   print('<a href="'+u+'">'+('' if folder=='film' else '<img loading="lazy" alt="" src="'+u+'">')+u+'</a>',file=f)
  print('</main>',file=f)
 print('</html>',file=f)
