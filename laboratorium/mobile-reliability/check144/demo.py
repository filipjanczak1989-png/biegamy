from pathlib import Path
import base64,wave
files=[]
for i,label in enumerate(['Koniec przerwy','Został jeden kilometr','Zwolnij','Zakończ trening']):
    f=Path('../rc16/clips')/f'{i}.wav'
    with wave.open(str(f)) as w:duration=w.getnframes()/w.getframerate()
    uri='data:audio/wav;base64,'+base64.b64encode(f.read_bytes()).decode()
    files.append(f'<button class="clip"><span>0{i+1}</span> {label} <small>{duration:.1f} s　▶</small></button><audio preload="auto" src="{uri}"></audio>')
Path('Odsłuch-PL.html').write_text('''<!doctype html>
<html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; media-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<title>BiegaMy · Odsłuch PL</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#10212c;color:#f5f6ef;font:17px/1.5 system-ui}main{padding:1.35rem;max-width:34rem;margin:5vh auto}
header,span,output{color:#ffb36b}header{font-weight:bold;letter-spacing:.1em;font-size:.8rem}h1{font-size:2.1rem;line-height:1.1;margin:.6em 0}
p,small,footer{color:#bccdd5}button{background:#1c3545;color:inherit;width:100%;text-align:left;border:1px solid #405463;border-radius:12px;padding:1rem .85rem;font:inherit;cursor:pointer;margin:.3rem 0}button:hover,button:focus-visible,button.on{border-color:#ffb36b;outline:2px solid #ffb36b}small{float:right}span{margin-right:.45em;font-size:.8rem}#stop{text-align:center;background:#ffb36b;color:#162737;font-weight:bold}output{display:block;min-height:3em;padding-top:.7rem}footer{font-size:.84rem}@media(max-width:370px){small{display:none}}
</style>
<main><header>BIEGAMY　/　LAB 1.4.4</header><h1>Komunikaty biegowe</h1>
<p>Wybierz nagranie. Odsłuch działa bez internetu i mikrofonu. Żaden przycisk nie steruje treningiem.</p>
'''+'\n'.join(files)+'''
<button id="stop">■　Przerwij odsłuch</button><output aria-live="polite">Gotowe do odsłuchu</output>
<footer>Polski głos syntetyczny · Piper Darkman<br>ASTRA CLOUD III　/　Dla Astry Lokalnej</footer></main>
<script>
const statusBox=document.querySelector('output')
let active=null
function stopClip(){
 if(!active)return
 const {a,b}=active
 active=null
 a.onended=null
 a.pause()
 a.currentTime=0
 b.classList.remove('on')
 statusBox.textContent='Przerwano odsłuch'
}
document.querySelectorAll('.clip').forEach(b=>b.onclick=async()=>{
 stopClip()
 const a=b.nextElementSibling, token=active={a,b}
 const label=b.childNodes[1].textContent.trim()
 b.classList.add('on')
 statusBox.textContent='Odtwarzanie · '+label
 a.onended=()=>{if(active===token){stopClip();statusBox.textContent='Odtworzono · '+label}}
 try{await a.play()}catch{if(active===token){stopClip();statusBox.textContent='Otwórz plik w Chrome lub Edge i ponów próbę.'}}
})
document.querySelector('#stop').onclick=stopClip
addEventListener('pagehide',stopClip)
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopClip()})
</script></html>''')
