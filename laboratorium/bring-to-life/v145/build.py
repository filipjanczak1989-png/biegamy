from pathlib import Path
from base64 import b64encode
import sys
here=Path(__file__).parent
out=Path(sys.argv[1])
out.mkdir(exist_ok=True,parents=True)
base=here.parent
media=base/'../../one/design3/media'
portrait=(base/'index.html').read_text().split('<template id="wieslaw">')[1].split('</template>')[0]
for lite in (False,True):
 css=(base/'safe.css').read_text()+(here/'view.css').read_text()
 if lite:
  css=css.split('\n',1)[1].split('/* motion */')[0]
  css+=' .brand,h1,h2,.name strong{font-family:system-ui;font-weight:850;letter-spacing:-.04em} .portrait{display:none}.identity{background:none}.name{border-radius:16px}'
 else:
  css=css.replace('../../one/design3/media/stride.ttf','data:font/ttf;base64,'+b64encode((media/'stride.ttf').read_bytes()).decode())
 html=(here/'shell.html').read_text().replace('/*STYLE*/',css).replace('<!--PORTRAIT-->','' if lite else portrait).replace('/*FLOW*/',(here/'flow.js').read_text()).replace('<!--CLASS-->','lite' if lite else 'full').replace('<!--MODE-->',' · Lite' if lite else '')
 if not lite:html+='<!--'+(media/'OFL.txt').read_text()+'-->'
 (out/('Wieslaw-Lite.html' if lite else 'Wieslaw.html')).write_text(html)
