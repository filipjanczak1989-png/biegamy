from pathlib import Path
import tempfile,subprocess,shutil,os,json
src=Path(os.environ['ONE'])
out=Path(os.environ['OUT'])/'mutations'
out.mkdir()
faults={'tempo':('lapy','1000*sekundy/metry','999*sekundy/metry'),'form':('alpha/mobile/szkic','return pola\n',"return pola.map((v,i)=>i===2?'':v)\n"),'view':('widok-kalendarza-zespolu',"'Wykonano · '+miary(wynik)","'Wykonano · '+miary(j)"),'update':('alpha/mobile/kontrakt','store.setItem(key,JSON.stringify({sequence:m.sequence,build:m.build}))','if(m.sequence<12)store.setItem(key,JSON.stringify({sequence:m.sequence,build:m.build}))'),'save':('serwer','wynik=uslugi.importy.reczny(p,sesja,q)','wynik=uslugi.importy.reczny(p,sesja,{...q,metry:q.metry-1})')}
for key in ['clean',*faults]:
 with tempfile.TemporaryDirectory() as h:
  dst=Path(h)/'one'
  shutil.copytree(src/'one',dst,symlinks=True)
  if key!='clean':
   name,a,b=faults[key];p=dst/(name+'.mjs');s=p.read_text();assert s.count(a)==1
   p.write_text(s.replace(a,b))
  file=out/(key+'.jsonl')
  with (out/(key+'.log')).open('w') as f:subprocess.run(['node','controls.mjs',h,file],stdout=f,stderr=f)
  print(key,[(r['id'],r['result']) for r in map(json.loads,file.read_text().splitlines())],flush=True)
