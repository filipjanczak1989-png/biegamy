"""Pakiet dwukliku. Wymaga esbuild 0.25.12 tylko podczas budowy."""
from start import includes,here,one
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
import hashlib,subprocess,base64,os,sys
def run(*a,**kw):
 return subprocess.check_output([os.getenv('ESBUILD','esbuild'),*a],text=True,cwd=here,**kw)
assert __debug__ and run('--version').strip()=='0.25.12'
code=run('--bundle','--format=iife','--platform=browser','--target=chrome100','--charset=utf8','--legal-comments=inline','--loader=js','--log-level=error',input="import '../../polskie-pola.mjs';import './lab.mjs'")
assert '</script' not in code.lower()
digest=base64.b64encode(hashlib.sha256(code.encode()).digest()).decode()
csp=f"""<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-{digest}'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">"""
html=(here/'index.html').read_text()
html=html.replace('<title>',csp+'\n<title>')
for f in ['../mapa.css','widok.css']:
 html=html.replace(f'<link rel="stylesheet" href="{f}">','<style>'+(here/f).read_text()+'</style>')
html=html[:html.index('<script')]+'<script>'+code+'</script></html>'
(here/'Powtorka.html').write_bytes(html.encode())
pliki={'Powtorka.html':html.encode(),'CZYTAJ.txt':'Otwórz Powtorka.html w Chrome. Wybierz Pokaż ten fragment, potem Odtwórz fragment. Wyłącznie lokalne ćwiczenie z danymi syntetycznymi. Alternatywnie uruchom one/mapy/opowiesc/Start.cmd z Pythonem 3.\n'.encode()}
for name in includes+['mapy/opowiesc/start.py','mapy/opowiesc/Start.cmd']:pliki['one/'+name]=(one/name).read_bytes()
pliki['SHA256SUMS']=''.join(hashlib.sha256(v).hexdigest()+'  '+k+'\n' for k,v in pliki.items()).encode()
with ZipFile(here/'Powtorka.zip','w') as f:
 for k,v in pliki.items():f.writestr(ZipInfo(k),v,compress_type=ZIP_DEFLATED)
print('SHA256',hashlib.sha256((here/'Powtorka.zip').read_bytes()).hexdigest())
