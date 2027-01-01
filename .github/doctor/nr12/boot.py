import os,subprocess as sp,re,json,tempfile,urllib.request,hashlib
from pathlib import Path
def git(*a):return sp.check_output(['git',*a]).decode().strip()
s='4a26efa24c374c6832dfd71c248f0777e93240ae'
assert git('rev-parse','HEAD')==s and not git('status','--porcelain')
m=json.loads(git('show','9ff22dfc:native-run/zgodnosc/one.json'))
assert m['sha']==s and all(hashlib.sha256(Path(p).read_bytes()).hexdigest()==v for p,v in m['pliki'].items())
print('Native Run',len(m['pliki']),s)
with tempfile.TemporaryDirectory() as d:
 f=Path(d)/"wydanie.json";f.write_text(json.dumps({**json.loads(Path("one/alpha/mobile/wydanie.json").read_text()),"sha":s}));os.environ["BM_ONE_ALPHA"]=str(f)
 for n in range(2):
  p=sp.Popen(['node','one/product-first/director.mjs'],stdin=sp.PIPE,stdout=sp.PIPE,text=True,env=dict(os.environ,BM_DIRECTOR_HOME=d))
  try:
   for line in p.stdout:
    if 'składniki' in line or 'licznik ulicy' in line:print(line.strip())
    a=re.search(r'http://127.0.0.1:\d+',line)
    if a:break
   assert a
   url=a[0]
   data=json.load(urllib.request.urlopen(url+'/alpha/release'))
   print('start',n, {k:data.get(k) for k in ['sha','version','sequence','wersja','sekwencja']})
   assert data['sha']==s
   sp.run(['node','--input-type=module','-e',"""
import {info,sprawdzBiezace} from './one/delivery/rejestr.mjs'
import assert from 'node:assert/strict'
const m=JSON.parse(process.argv[1])
console.log('Centrum',info.rev,info.kandydat)
assert.equal(info.kandydat,m.sha)
assert.equal(sprawdzBiezace(m,true),true)
assert.throws(()=>sprawdzBiezace(m,false))
assert.throws(()=>sprawdzBiezace({...m,sha:'a'.repeat(40)},true))
console.log('OK kandydat, odmowa jako domyślne i odmowa złego SHA')
""",json.dumps(data)],cwd=os.environ['CENTER'],check=True)
  finally:p.stdin.close();p.wait(timeout=30)
assert git('rev-parse','HEAD')==s and not git('status','--porcelain')
