"""Generate the self-contained screenshot review from accept.py and safety.py."""
from pathlib import Path
import base64,json
labels=dict(day='Dzisiaj',week='Tydzień',brief='Odprawa',guard='Rozmowa ochronna',watch='Zegarek',explain='Wyjaśnienie',confirm='Potwierdzenie',review='Ocena planu',privacy='Prywatność',late='Zaległy bieg',team='Kolejka',conflict='Konflikt',locked='Utrata sesji',studio='Wejście do studia',alive='Alive VI',listen='Słuchanie',joke='Żart',typed='Tekst i odczyt',long='Dłuższa próba',stop='STOP',alarm='Ochrona po F5',clear='Po wyjaśnieniu')
items=[]
for key,title in labels.items():
 images={}
 for size in ['1366-1','360-1','1366-2','360-2']:
  p=Path(f'{size}-{key}.png')
  if key in ['alarm','clear'] and size=='360-1':p=Path(key+'.png')
  if p.exists():images[size]='data:image/png;base64,'+base64.b64encode(p.read_bytes()).decode()
 assert images
 items.append([title,images])
Path('Galeria.html').write_text('''<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>BiegaMy · Galeria Alive VI</title>
<style>
*{box-sizing:border-box}body{max-width:1450px;margin:auto;background:#111216;color:#fafafa;font:1rem/1.5 system-ui;padding:1.5rem 4%}b{color:#ff994b}
h1{font-size:clamp(1.7rem,4vw,3rem);letter-spacing:-.05em;line-height:1.08;margin:.6rem 0}label{display:block;color:#ced0d5;font-size:.95rem}p,small{color:#c4c6ce}section{display:flex;align-items:end;gap:8px;flex-wrap:wrap;margin:1rem 0}
button,select{background:#292c32;color:#fff;border:none;padding:.75rem .8rem;min-height:44px;font:inherit;max-width:100%;border-radius:14px;cursor:pointer}button:last-child{background:#ff8f3e;color:black;font-weight:700}button:focus-visible,select:focus-visible{outline:3px solid #93ddff}
img{display:block;max-width:100%;margin:auto;border-radius:20px}figure{background:#202126;border-radius:24px;padding:8px;margin:0}select,label{max-width:100%}footer{margin:2rem 0}
</style>
<b>/// BiegaMy　 /　 LAB 06</b><h1>Powrót do planu</h1>
<p>Rzeczywiste zrzuty demonstratora w Chromium. Sytuacje, osoby, słuchanie i odczyt są symulowane. Wybierz ekran i dostępny rozmiar. Pełne strony można przewijać.</p>
<section><label>Ekran<br><select id="scene"></select></label><label>Rozmiar i tekst<br><select id="size"></select></label><button id="prev">← Wstecz</button><button id="next">Dalej →</button></section>
<h2 id="caption" aria-live="polite"></h2><figure><img id="photo"></figure><footer>🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE</footer>
<script>
const items='''+json.dumps(items,ensure_ascii=False)+'''
const $=id=>document.getElementById(id)
items.forEach(([label],i)=>$('scene').add(new Option(label,i)))
function show(){
 const index=Number($('scene').value)
 const [title,images]=items[index],size=$('size'),old=size.value
 size.replaceChildren()
 Object.keys(images).forEach(id=>size.add(new Option((id.startsWith('360')?'360 × 800':'1366 × 584')+' · '+id.slice(-1)+'00%',id)))
 if(images[old])size.value=old
 $('caption').textContent=(index+1)+' / '+items.length+'　'+title
 $('photo').src=images[size.value]
 $('photo').alt=title+' '+size.selectedOptions[0].text
}
$('scene').onchange=$('size').onchange=show
for(const [id,d] of [['prev',-1],['next',1]])$(id).onclick=()=>{$('scene').selectedIndex=($('scene').selectedIndex+d+items.length)%items.length;show()}
show()
</script></html>''')
print(len(items),'scenes',sum(len(i[1]) for i in items),'screens')
