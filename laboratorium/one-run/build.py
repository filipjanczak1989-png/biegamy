from pathlib import Path
import base64,subprocess,os
root=Path(__file__).parent.resolve()
os.chdir(root.parents[1])
def uri(name,mime):
 return 'data:'+mime+';base64,'+base64.b64encode(Path('one/design3/media/'+name).read_bytes()).decode()
css="@font-face{font-family:Stride;src:url("+uri('stride.ttf','font/ttf')+")}"+Path('one/mapy/mapa.css').read_text()+Path('one/jeden.css').read_text().replace('./design3/media/ruch.webp',uri('ruch.webp','image/webp'))
js=subprocess.check_output([os.getenv('ESBUILD','esbuild'),str(root/'demo.mjs'),'--bundle','--minify','--platform=browser'],text=True)
(root/'Trening.html').write_text((root/'demo.html').read_text().replace('STYLES',css).replace('SCRIPT',js))
