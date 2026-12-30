from pathlib import Path
from base64 import b64encode
import os,json
root=Path(os.environ['OUT'])
panels=[
 ('pulpit','Poranek','Priorytety całej grupy, filtry i wejście do pierwszego kontaktu.'),
 ('kontakt','Karta zawodnika','Zgłoszenie kontaktu, stan planu, zegarek i ostatnia zmiana.'),
 ('braki','Bez planu','Lista dotyczy wybranego tygodnia i uwzględnia zakres dostępu.'),
 ('kolumny','Widoczne kolumny','Trener sam wybiera zestaw danych na ekranie.'),
 ('filtry','Zestawy filtrów','Nazwany zestaw zapamiętuje również tydzień i widoczne kolumny.'),
 ('porownanie','Cztery osoby','Porównanie bez automatycznych ocen.'),
 ('wdrozenie','Podgląd parametrów','Trener może wyłączyć odbiorcę, zanim otworzy raport.'),
 ('raport','Przed zatwierdzeniem','Zobacz, kto dostanie plan, a kto zostanie pominięty.'),
 ('partia','Wynik partii','Końcowy stan i powód pominięcia każdej osoby.'),
 ('zmiany','Historia zmian','Wartości przed i po oraz numer partii.')]
html="""<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>BiegaMy Coach · Galeria</title>
<style>body{background:#101115;color:#fffbf5;margin:4vw auto;max-width:1450px;padding:0 3vw;font:1rem/1.5 system-ui}
strong,a{color:#ff9044}h1{font-size:clamp(2rem,6vw,5rem);line-height:1;font-style:italic;letter-spacing:-.04em;margin:.4em 0}
h2{font-size:2rem;margin-bottom:0}section{border-top:1px solid #49484c;margin:2.4em 0}
div{display:grid;grid-template-columns:3fr 1fr;gap:14px}figure{margin:0}img{width:100%;border-radius:14px}figcaption{font-weight:bold;margin:10px 0}
nav{display:flex;gap:18px;flex-wrap:wrap}a{min-height:44px}p{max-width:80ch} @media(max-width:680px){div{grid-template-columns:1fr}figure:last-child{max-width:390px}}</style>
<strong>BiegaMy Coach / RC XIV · dane syntetyczne</strong><h1>Poranek trenera</h1>
<p>20 zrzutów z zespołem 50 osób. Wybierz etap lub otwórz obraz w nowej karcie, żeby obejrzeć go w pełnym rozmiarze.</p><nav>"""
html+=''.join(f'<a href="#{key}">{t}</a>' for key,t,d in panels)+'</nav>'
for key,t,d in panels:
 html+=f'<section id="{key}"><h2>{t}</h2><p>{d}</p><div>'
 for w,h in [(1366,768),(390,844)]:
  data=b64encode((root/f'{key}-{w}.png').read_bytes()).decode()
  html+=f'<figure><figcaption>{w} × {h}</figcaption><img loading="lazy" alt="{t}, {w} pikseli" src="data:image/png;base64,{data}"></figure>'
 html+='</div><a href="#">Wróć do spisu</a></section>'
(root/'Galeria.html').write_text(html+'</html>')
