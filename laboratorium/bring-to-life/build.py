from pathlib import Path
import base64,sys
out=Path(sys.argv[1])
out.mkdir(exist_ok=True)
media=Path('../../one/design3/media')
css=Path('life.css').read_text().replace('../../one/design3/media/stride.ttf','data:font/ttf;base64,'+base64.b64encode((media/'stride.ttf').read_bytes()).decode())
html=Path('index.html').read_text().replace('<link rel="stylesheet" href="life.css">','<style>'+css+'</style>')
for lite in (False,True):
 js=Path('life.js').read_text()
 name='Studio-World'
 if lite:
  name+='-Lite'
  js='window.LEKKI=true;\n'+js
  js=js[:js.index('const landscape=')]+"""const landscape=()=>''\n"""+js[js.index('const figures='):]
  js=js.replace('light=!light;stage()','light=true;stage()')
  js=js.replace("mount('studio')","mount('studio');$('[data-a=light]').disabled=true")
 data=html.replace('<script src="train.js"></script>','<script>'+Path('train.js').read_text()+'</script>').replace('<script src="life.js"></script>','<script>'+js+'</script>')
 (out/(name+'.html')).write_text(data+'<!--'+(media/'OFL.txt').read_text()+'-->')
# Opcjonalnie osadź lekki podgląd w lokalnej kopii Coach.
if (out/'Coach.html').exists():
 import html as markup
 coach=(out/'Coach.html').read_text().split('<template id="studioDemo">')[0]
 lite=(out/'Studio-World-Lite.html').read_text().replace("location.hash==='#library'","true")
 (out/'Coach.html').write_text(coach+'<template id="studioDemo">'+markup.escape(lite)+'</template>')
