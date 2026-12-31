from pathlib import Path
from playwright.sync_api import sync_playwright
d=Path('wydanie/Wieslaw')
core=list(f for f in (d/'core').rglob('*') if f.is_file())
assert all(f.read_bytes()==(Path('../VoiceIV')/f.relative_to(d/'core')).read_bytes() for f in core)
print(len(core),'unchanged core files')
assert (d/'portrait.svg').read_bytes()==Path('../RealV/Final/portrait.svg').read_bytes()
print('Portrait O unchanged')
s=(d/'understands/one.html').read_text().replace('PORTRAIT',(d/'portrait.svg').read_text()).replace('<link rel="stylesheet" href="one.css">','<style>'+(d/'understands/one.css').read_text()+'</style>').replace('<script type="module" src="one.mjs"></script>','<script type="module">'+(d/'understands/one.mjs').read_text().replace('<a class="primary" href="rozmowa.html">Otwórz symulator →</a>','<p>Pełny symulator jest w pakiecie Windows. Uruchom Start.cmd i wybierz Alive VI.</p>')+'</script>')
Path('Scenariusze.html').write_text(s)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page(viewport=dict(width=360,height=800))
 p.set_content(Path('Galeria.html').read_text())
 p.set_default_timeout(4000)
 print(p.evaluate("""async()=>{let n=0;for(let i=0;i<items.length;i++){
 document.querySelector('#next').click()
 const id=document.getElementById('size')
 for(const v of Object.keys(items[document.querySelector('#scene').selectedIndex][1])){
 id.value=v;id.onchange()
 await document.querySelector('#photo').decode();n++
 if(document.documentElement.scrollWidth>innerWidth)throw Error('overflow')
 }}return n}"""),'images decoded')
 p=b.new_page(viewport=dict(width=360,height=800))
 p.set_content(s)
 p.wait_for_selector('h1')
 p.click('[href="#team"]');p.select_option('#size','500')
 assert p.inner_text('#count').startswith('500')
 p.click('#lead a');p.wait_for_selector('#open');print('standalone OK')
