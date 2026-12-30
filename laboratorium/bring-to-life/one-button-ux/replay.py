from pathlib import Path
import base64,sys,subprocess
here=Path(__file__).resolve().parent
def read(n):return (here/n).read_text()
def module(name):
 data=subprocess.check_output(['git','-C',sys.argv[1],'show','6603b77af9847d690dcd091b422006a4a10bb36d:wieslaw-lab/one-button/'+name+'.mjs'])
 if name=='proba':data=data.replace(b'./atrapy.mjs',module('atrapy').encode())
 return 'data:text/javascript;base64,'+base64.b64encode(data).decode()
js=read('view.mjs').replace('/*FIXTURES*/[]',read('records.json'))
for name in ['sterownik','proba']:js=js.replace('./'+name+'.mjs',module(name))
svg=read('../index.html').split('<template id="wieslaw">')[1].split('</template>')[0]
html=read('studio.html').replace('PORTRAIT',svg).replace('<link rel="stylesheet" href="/widok.css">','<style>'+read('style.css')+'</style>').replace(' src="/rozmowa.mjs">','>'+js).replace("location.protocol==='file:'","true")
Path(sys.argv[2]).write_text(html)
