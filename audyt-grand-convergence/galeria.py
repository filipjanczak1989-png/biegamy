from pathlib import Path
from base64 import b64encode
from html import escape
d=Path(__file__).parent.resolve()
files={f.stem:f for f in (d/'img').glob('*.png')}
groups={
'01 • Zawodnik w One':'ania profil-sportowy plan-i-wykonanie kal-staly dziennik-treningów forma-i-analiza porównywarka cele starty historia dziennik-żywieniowy powiadomienia wiadomości czesław',
'02 • Trener i studio':'coach-pro warsztat-planów kalendarz-treningowy analiza-serii porównanie-zawodników notatki-i-bloki rozmowy zawody raport-sezonu przelaczenie os',
'03 • Heritage i World':'społeczność odznaki wyzwania miasto-dobra bieg po-roli jazda-polska jazda-iten jazda-gory jazda-morze jazda-miasto jazda-stadion koniec',
'04 • Beyond Premium V2 • osobny projekt 7b94e8e6':' '.join(sorted(k for k in files if k.startswith('v2-')))}
groups['05 • Materiał roboczy • także przejścia i nieudane wejścia']=' '.join(sorted(set(files)-set(' '.join(groups.values()).split())))
for embed in (False,True):
 h="""<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>BiegaMy • Galerie odbioru</title><style>body{background:#121416;color:#fff;font:1rem/1.5 system-ui;margin:4vw}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(345px,100%),1fr));gap:1.6rem}button{background:#212328;border:0;color:white;cursor:zoom-in;text-align:left;font:inherit;padding:12px}img{object-fit:contain;display:block;width:100%;height:55vh}h2{font-size:1.3rem;color:#ff994e;margin-top:3rem}dialog{background:#141414;color:white;width:94vw;max-width:94vw}dialog img{width:auto;height:auto;max-width:100%;margin:auto}dialog button{position:sticky;top:0;cursor:pointer}dialog::backdrop{background:#000d}</style><h1>BiegaMy One • Grand Convergence</h1><p>Chromium • 11ab4418 • dane syntetyczne. Wybierz ekran, aby go powiększyć. V2 pokazujemy oddzielnie.</p>"""
 for title,names in groups.items():
  h+='<h2>'+title+'</h2><main>'
  for n in names.split():
   p=files[n]
   src='data:image/png;base64,'+b64encode(p.read_bytes()).decode() if embed else 'img/'+p.name
   h+=f'<button><img loading="lazy" src="{src}" alt="Powiększ widok">{escape(n.replace("-"," "))}</button>'
  h+='</main>'
 h+='<dialog><button>Zamknij ×</button><img alt="Powiększony ekran"></dialog><script>const d=document.querySelector("dialog");for(const b of document.querySelectorAll("main button"))b.onclick=()=>{d.querySelector("img").src=b.firstChild.src;d.showModal();d.scrollTop=0};d.querySelector("button").onclick=()=>d.close()</script></html>'
 ((d.parent if embed else d)/'Galeria.html').write_text(h)
print(len(files))
