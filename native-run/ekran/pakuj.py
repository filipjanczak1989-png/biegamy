"""Jednoplikowy prototyp bez żądań sieciowych."""
from pathlib import Path
import base64,sys
def read(name):return Path(name).read_text()
html=read('index.html')
css=read('run.css')
for name,mime in [('stride.ttf','font/ttf'),('tor.webp','image/webp')]:
    path='../../one/design3/media/'+name
    css=css.replace(path,'data:'+mime+';base64,'+base64.b64encode(Path(path).read_bytes()).decode())
html=html.replace('<link rel="stylesheet" href="run.css">','<style>'+css+'</style>')
for f in ['most-lab.js','run.js']:
    html=html.replace('<script src="'+f+'"></script>','<script>'+read(f)+'</script>')
Path(sys.argv[1]).write_text(html+'\n<!--\n'+read('../../one/design3/media/OFL.txt')+'\n-->')
