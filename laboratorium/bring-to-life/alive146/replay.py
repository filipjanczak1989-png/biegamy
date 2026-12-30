from pathlib import Path
import base64,sys,subprocess
here=Path(__file__).resolve().parent
def read(n):return (here/n).read_text()
def module(name):
 data=subprocess.check_output(['git','-C',sys.argv[1],'show','43db1d1b955964c495945271ef8777aa05f1949a:wieslaw-lab/one-button/'+name+'.mjs'])
 if name=='proba':data=data.replace(b'./atrapy.mjs',module('atrapy').encode())
 return 'data:text/javascript;base64,'+base64.b64encode(data).decode()
js=read('view.mjs').replace('/*SAMPLE*/null',read('snapshot.json')).replace('/*FIXTURES*/[]',read('records.json'))
for name in ['sterownik','proba']:js=js.replace('./'+name+'.mjs',module(name))
for name in ['persona','memory','diagnostics']:
 js=js.replace('./'+name+'.mjs','data:text/javascript;base64,'+base64.b64encode(read(name+'.mjs').encode()).decode())
svg=read('../index.html').split('<template id="wieslaw">')[1].split('</template>')[0]
html=read('studio.html').replace('PORTRAIT',svg).replace('<link rel="stylesheet" href="/widok.css">','<style>'+read('style.css')+'</style>').replace(' src="/rozmowa.mjs">','>'+js).replace("location.protocol==='file:'","true")
out=Path(sys.argv[2])
out.write_text(html)
# Wersja Lite startuje przed pierwszym malowaniem bez animacji.
light=html.replace('<body data-stan=', '<body data-lite data-stan=')
light=light.replace('<style>', '<style>body[data-lite] *{animation:none!important;transition:none!important}')
out.with_name(out.stem+'-Lite.html').write_text(light)
