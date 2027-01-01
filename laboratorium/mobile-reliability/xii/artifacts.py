import os,json,hashlib,zipfile,io,subprocess,re,tempfile
from pathlib import Path
d=Path(os.environ['d']);q=d/'qa'
sha=lambda b:hashlib.sha256(b).hexdigest()
for m,name in zip(json.load(open('artifacts.json')),['a','walk','old']):
 data=(d/(name+'.zip')).read_bytes()
 assert 'sha256:'+sha(data)==m['digest']
 with zipfile.ZipFile(io.BytesIO(data)) as archive:
  assert archive.testzip() is None
  def read(n):return json.loads(archive.read(n))
  if name=='a':
   key='biegamy-bieg-0.3-lab-niepodpisany'
   meta=read(key+'.json');apk=archive.read(key+'.apk')
   assert meta['sha256']==sha(apk) and meta['one']['sha']==os.environ['rev'] and meta['sha']==os.environ['nr']==m['sha']
   print('APK',json.dumps(meta))
   with zipfile.ZipFile(io.BytesIO(apk)) as app,tempfile.TemporaryDirectory() as tmp:
    assert app.testzip() is None
    target=Path(tmp)/'ui'
    subprocess.run(['node',q/'native-run/aplikacja/zloz.mjs',target],check=True,stdout=subprocess.DEVNULL)
    assets={f for f in app.namelist() if f.startswith('assets/')}
    assert assets=={'assets/'+f.name for f in target.iterdir()}
    for n in sorted(assets):assert app.read(n)==(target/Path(n).name).read_bytes()
    print('ASSETS',len(assets))
    perms=sorted(set(re.findall(r'android\.permission\.[A-Z_]+',app.read('AndroidManifest.xml').decode('utf-16le',errors='ignore'))))
    assert set(perms)==set(re.findall(r'android\.permission\.[A-Z_]+',(q/'native-run/android/app/src/main/AndroidManifest.xml').read_text()))
    print('PERMISSIONS',perms)
  else:
   r=read('proba.json');s=read('stan.json')['stan']
   print('EMULATOR',json.dumps(dict(run=m['run'],passCount=sum(x['ok'] for x in r),total=len(r),measure=s['metryZmierzone'],active=s['czasAktywnyMs'],gap=s['przerwy'],screenHash=sha(archive.read('3-trwa.png')),tests=r),ensure_ascii=False))
def contents(b):
 with zipfile.ZipFile(io.BytesIO(b)) as z:return {k:sha(z.read(k)) for k in z.namelist() if not k.startswith('META-INF/')}
checks=[]
for m,f in zip(json.load(open('builds.json')),['old-apk','emu','emu-old']):
 data=(d/(f+'.zip')).read_bytes()
 assert 'sha256:'+sha(data)==m['digest']
 with zipfile.ZipFile(io.BytesIO(data)) as archive:
  binary=archive.read(key+'.apk' if f=='old-apk' else 'podglad.apk')
  if f=='old-apk':
   assert binary==apk
   assert json.loads(archive.read(key+'.json'))['sha']==m['sha']
  else:checks.append(contents(binary))
  print(f,sha(binary))
print('Emulator delta excluding META-INF',sorted(k for k in checks[0].keys()|checks[1].keys() if checks[0].get(k)!=checks[1].get(k)))
