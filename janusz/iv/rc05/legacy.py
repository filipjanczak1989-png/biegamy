import sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]))
from lab import *
root=W/'A4'
s=(root/'zawodnik.html').read_text()
section=s[s.index('<div class="modal-bg" id="modal-bg"'):s.index('id="save-btn"')]
out=W/sys.argv[1];out.mkdir()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page()
 p.route('**/*',lambda r:r.abort())
 p.set_content(section)
 result=dict(sha=git(root,'rev-parse','HEAD'),component='zawodnik.html',fields=p.locator('input,textarea,select').evaluate_all("es=>es.map(e=>[e.id,e.className,e.placeholder,e.type])"),labels=p.locator('label').all_text_contents())
 p.evaluate("window.ikonyWTekscie=(e,t)=>e.textContent=t;void 0")
 for name in ['calcPaceAuto','calcTimeAuto','updateIvSummary']:
  start=s.index('function '+name+'(')
  p.add_script_tag(content=s[start:s.index('\n}',start)+2])
 result['checks']=[]
 for km,t,pace in [('5','24:59',''),('7.313','43:17',''),('5','','5:00'),('','25:00','5:00')]:
  vals=p.evaluate("""([k,t,p])=>{let [a,b,c]=['l-dist','l-time','l-pace'].map(id=>document.getElementById(id));a.value=k;b.value=t;c.value=p;if(p)calcTimeAuto();else calcPaceAuto();return [a.value,b.value,c.value]}""",[km,t,pace])
  result['checks'].append([[km,t,pace],vals])
 result['interval']=p.evaluate("""()=>{document.querySelector('.iv-dist').value='400 m';document.querySelector('.iv-time').value='1:45';updateIvSummary();return document.querySelector('#iv-summary').textContent}""")
 put(out/'legacy.json',result)
 b.close()
