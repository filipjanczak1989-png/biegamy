from pathlib import Path
from base64 import b64encode
import sys
html=Path('index.html').read_text()
css=Path('studio.css').read_text()
for f,mime in [('stride.ttf','font/ttf'),('tor.webp','image/webp')]:
 p='../../one/design3/media/'+f
 css=css.replace(p,'data:'+mime+';base64,'+b64encode(Path(p).read_bytes()).decode())
html=html.replace('<link rel="stylesheet" href="studio.css">','<style>'+css+'</style>').replace('<script src="studio.js"></script>','<script>'+Path('studio.js').read_text()+'</script>')
Path(sys.argv[1]).write_text(html+'<!--'+Path('../../one/design3/media/OFL.txt').read_text()+'-->')
