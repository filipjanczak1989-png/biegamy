from pathlib import Path
import json,base64,html
d=json.loads(Path('timings.json').read_text())
s="""<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>BiegaMy · Cztery rytmy</title><style>
*{box-sizing:border-box}body{margin:0 auto;background:#0e1014;color:#fafafa;max-width:950px;padding:clamp(16px,4vw,48px);font:1rem/1.5 system-ui}header,section,summary{display:flex;align-items:center;justify-content:space-between;gap:12px}header{font-weight:bold;letter-spacing:-.04em;border-bottom:1px solid #383b42;padding-bottom:18px}b{color:#ff923f}small{font-size:.875rem;letter-spacing:.04em;color:#e0e0e1}h1{font-size:clamp(2rem,6vw,4rem);line-height:1.04;letter-spacing:-.055em;margin:36px 0 16px}blockquote{margin:24px 0;padding-left:16px;border-left:3px solid #fd822a;color:#fff;font-size:1.18rem}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:14px}article{min-width:0;background:#1a1e25;padding:18px;border:1px solid transparent;border-radius:20px}article:has(audio:focus),article.active{border-color:#ff923f}h2{font-size:1.23rem;letter-spacing:-.04em;margin:0}audio{width:100%;margin:16px 0 0;display:block}button{background:#ff923f;color:#15161a;border:0;border-radius:28px;padding:13px 22px;font:bold 1rem system-ui;cursor:pointer}p{color:#c6cbd4}button:focus-visible,audio:focus-visible{outline:3px solid white;outline-offset:3px}section{margin-top:24px;flex-wrap:wrap}strong{font-variant-numeric:tabular-nums}footer{margin-top:32px;padding-top:18px;border-top:1px solid #383b42;font-size:.95rem;color:#c6cbd4}
</style><header><span><b>///</b> Biega<b>My</b></span><small>ALIVE VIII · LAB</small></header>
<h1>Jak brzmi Wiesław?</h1><p>Posłuchaj tej samej wypowiedzi w czterech wersjach. Zwróć uwagę na pauzę po pytaniu i na ostatnie słowo. Który rytm pasuje do dłuższej rozmowy?</p>
<blockquote>„"""+html.escape(d['A']['text'])+"""”</blockquote><main>"""
for key,name in zip('ABCD',['Równy','Spokojny','Rozmowny','Energiczny']):
 x=d[key]
 s+=f"""<article><section style="margin:0"><h2><b>{key}</b> · {name}</h2><strong>{x['ms']/1000:.2f} s</strong></section><small>Tempo {x['speed']:.2f}× · wysokość {x['pitch']:.2f}×</small><audio aria-label="{key} {name}" controls preload="metadata" src="data:audio/wav;base64,""".replace('.',',')+base64.b64encode(Path(key+'.wav').read_bytes()).decode()+'"></audio></article>'
s+="""</main><section><button id="all">Posłuchaj A → D</button><span id="status" role="status">4 próbki · język polski</span></section>
<footer>Próbki wygenerowane lokalnie przez eSpeak NG na Linux. Ułatwiają porównanie rytmu. Barwę głosów Adam i Paulina sprawdzisz osobno w Windows przez Odsluch.cmd. Przeglądarka może inaczej interpretować tempo i wysokość.</footer>
<script>
const clips=Array.from(document.querySelectorAll('audio')),btn=document.querySelector('#all'),note=document.querySelector('#status')
let sequence=false
function stop(){sequence=false;btn.textContent='Posłuchaj A → D';clips.forEach(a=>a.pause());note.textContent='Odsłuch zatrzymany'}
function run(i){clips[i].currentTime=0;clips[i].play().catch(stop)}
clips.forEach((a,i)=>{
 a.onplay=()=>{clips.forEach(b=>{if(a!==b)b.pause()});a.parentNode.classList.add('active');note.textContent=a.getAttribute('aria-label')}
 a.onpause=()=>{a.parentNode.classList.remove('active');if(!clips.some(b=>!b.paused)&&!a.ended)note.textContent='Pauza'}
 a.onended=()=>{if(sequence&&i<3)run(i+1);else{stop();note.textContent='Koniec odsłuchu'}}
})
btn.onclick=()=>{if(sequence){stop();return}sequence=true;btn.textContent='Zatrzymaj';run(0)}
</script></html>"""
Path('Porownanie.html').write_text(s)
