from pathlib import Path
import base64,html
views=[
('Kontakt','voice-listen','Słucham','Oczy i brwi reagują na stan rozmowy.'),
('Kontakt','voice-joke','Żart','Uśmiech pochodzi z intencji wskazanej przez sterownik.'),
('Kontakt','voice-break','Po przerwaniu','Wiesław przestaje mówić i wraca do słuchania.'),
('Kontakt','voice-stop','STOP','Ruch ust i oczu ustaje. Brak sygnału urządzenia pozostaje widoczny.'),
('Tryby','iv-1366','Pełna mimika','1366 × 584 · portret O.'),
('Tryby','iv-360','Lite','360 × 800 · oszczędne mruganie i ruch ust.'),
('Tryby','360-2-start','Bez ruchu','Tekst 200% · systemowe ograniczenie animacji ma pierwszeństwo.'),
('Tryby','sound-360','Głos i tempo','Próba wyboru Pauliny i regulacji odczytu.'),
('Tryby','iv-320','Mały telefon','320 × 568 · tekst 200%.'),
('Portret','portrait-O','O · obecny','Domyślny portret Wiesława.'),
('Portret','portrait-A','A · Poranek','To samo ustawienie rozmowy i bliższy kadr.')]
def render(x):
 group,path,title,desc=x
 image=base64.b64encode(Path(path+'.png').read_bytes()).decode()
 return f'<figure data-group="{group}"><img alt="{title}" src="data:image/png;base64,{image}"><figcaption><strong>{title}</strong>{desc}</figcaption></figure>'
Path('Galeria.html').write_text("""<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>BiegaMy · Wiesław Alive IV</title>
<style>*{box-sizing:border-box}body{margin:0 auto;padding:4vw;max-width:1450px;background:#101114;color:white;font:16px/1.5 system-ui}small,b{font-weight:800;color:#ff974b}h1{font-size:clamp(2rem,4vw,4rem);line-height:1.04;letter-spacing:-.05em;margin:.55em 0}button{background:#282a31;color:white;font:inherit;font-weight:700;border:0;border-radius:28px;padding:12px 20px;margin:6px 6px 6px 0;cursor:pointer}button[aria-pressed=true]{color:#111;background:#ff923b}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,480px),1fr));gap:22px;margin-top:24px}figure{padding:10px;margin:0;background:#1c1e23;border-radius:20px}img{width:100%;display:block;max-height:660px;object-fit:contain;border-radius:13px}figcaption{padding:14px;color:#c9cdd5}strong{display:block;color:white;font-size:1.25rem}nav{margin-top:24px}p{max-width:64ch}</style>
<small>/// BIEGAMY &nbsp; / &nbsp; ALIVE IV</small><h1>Wiesław w rozmowie</h1><p>Zrzuty z Chromium. Zdarzenia mikrofonu i lektora w tej galerii są symulowane. Ruch zobaczysz w demonstratorze uruchamianym przez <b>Start.cmd</b>.</p>
<nav><button>Kontakt</button><button>Tryby</button><button>Portret</button></nav><main>"""+''.join(map(render,views))+"""</main><script>for(const b of document.querySelectorAll('button'))b.onclick=()=>{for(const t of document.querySelectorAll('button'))t.setAttribute('aria-pressed',String(t===b));for(const f of document.querySelectorAll('figure'))f.hidden=f.dataset.group!==b.textContent};document.querySelector('button').click()</script></html>""")
