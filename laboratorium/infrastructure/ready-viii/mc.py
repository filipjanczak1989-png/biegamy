#!/usr/bin/env python3
"""Local disposable pilot only. Never binds an external interface."""
import os,sys,subprocess,shutil,signal,fcntl,platform,tarfile,re,stat,http.client,base64,hmac,struct
from vault import Vault,put,require,tree,Path,json,time,sha,tempfile
os.umask(0o077)
home=Path(__file__).resolve().parent
arch={'x86_64':'x64','aarch64':'arm64'}[platform.machine()]
root=Path.cwd()/'one-ready-test'
require(os.getuid()!=0 and sys.platform=='linux' and not root.is_symlink())
marker='ONE-DISPOSABLE-8:'+str(os.getuid())
cmd,*args=sys.argv[1:]
def label(path):
 return path.is_dir() and path.stat().st_uid==os.getuid() and stat.S_IMODE(path.stat().st_mode)==0o700 and (path/'.lab').read_text()==marker
def meta(name):return json.loads((root/name).read_bytes())
def store(name,obj):put(root/name,json.dumps(obj).encode())
def bundle(ver):
 require(re.fullmatch('[a-f0-9]{40}',ver))
 return root/'apps'/ver
def check(ver):
 p=bundle(ver)
 require((p/'RELEASE').read_text().strip()==ver)
 require(sha((p/'CONTENT.sha256').read_bytes())==meta('pins')[ver])
 subprocess.run(['sha256sum','-c','--quiet','CONTENT.sha256'],cwd=p,check=True)
 subprocess.run([p/('node-'+arch),'one/przygotuj.mjs'],cwd=p,check=True,stdout=subprocess.DEVNULL,env={'PATH':'/usr/bin:/bin'})
 require(shutil.disk_usage(root).free>512*2**20,'disk')
 subprocess.run(['python3','-I','-c','import PIL.Image'],check=True)
 return p
def install(ver):
 p=bundle(ver)
 if not p.exists():
  archive=home/'releases'/(ver+'.tgz')
  require(sha(archive.read_bytes())==json.loads((home/'catalog.json').read_text())[ver],'digest')
  stage=Path(tempfile.mkdtemp(dir=root))
  with tarfile.open(archive) as f:
   require(all(m.isfile() or m.isdir() for m in f))
   f.extractall(stage,filter='data')
  pins=meta('pins');pins[ver]=sha((stage/'CONTENT.sha256').read_bytes());store('pins',pins)
  p.parent.mkdir(exist_ok=True)
  stage.rename(p)
 return check(ver)
def alive(pid,d):
 try:
  parts=Path(f'/proc/{pid}/cmdline').read_bytes().split(b'\0')
  return parts[1:4]==[b'--no-warnings',b'run.mjs',os.fsencode(d)] and Path(f'/proc/{pid}').stat().st_uid==os.getuid()
 except (OSError,ValueError):return False
def process(d):
 return int((d/'pid').read_text()) if (d/'pid').exists() else 0
def stop(d):
 pid=process(d)
 if alive(pid,d):
  fd=os.pidfd_open(pid)
  try:
   require(alive(pid,d))
   signal.pidfd_send_signal(fd,signal.SIGTERM)
  finally:os.close(fd)
  for _ in range(150):
   if not alive(pid,d):break
   time.sleep(.1)
 require(not alive(pid,d) and (d/'clean').exists(),'HOLD crash')
def health(d):
 r=json.loads((d/'ready').read_bytes())
 require(alive(r['pid'],d))
 h=http.client.HTTPConnection('127.0.0.1',int(r['health']),timeout=4)
 try:
  h.request('GET','/szczegoly');res=h.getresponse();detail=json.loads(res.read())
  return {**r,'health':detail['stan'],'deletions':detail.get('zalegleUsuniecia'),'native':detail.get('kopia'),'http':res.status}
 finally:h.close()
def start(d,ver,ttl):
 p=check(ver)
 require(not alive(process(d),d) and 10<=ttl<=3600)
 for f in ['ready','clean']:(d/f).unlink(missing_ok=True)
 with open(root/'last.log','wb') as log:
  proc=subprocess.Popen([p/('node-'+arch),'--no-warnings','run.mjs',d,str(ttl)],cwd=p,env={'PATH':'/usr/bin:/bin','HOME':str(root)},start_new_session=True,stdin=subprocess.DEVNULL,stdout=log,stderr=log)
 put(d/'pid',str(proc.pid).encode())
 for _ in range(300):
  if proc.poll()!=None:raise RuntimeError('HOLD last.log')
  if (d/'ready').exists():
   r=health(d);require(r['sha']==ver and r['accounts']==2 and not r['ai'])
   return r
  time.sleep(.2)
 raise RuntimeError('HOLD timeout')
def cold():
 require(not alive(process(data),data) and (data/'clean').exists(),'STOP first or HOLD')
def backup():
 cold()
 if (root/'control/head').exists() and not v.head()['pending']:require(v.matches(data),'HOLD drift')
 v.save(data,state['sha'],'db')
 print('sealed',v.head()['generation'])
def launch(ttl):
 cold()
 require(not v.head()['pending'] and v.head()['release']==state['sha'],'HOLD')
 require(v.matches(data),'HOLD drift')
 v.pending()
 print(json.dumps(start(data,state['sha'],ttl)))
def status():
 active=alive(process(data),data)
 h=v.head()
 info={'observed':int(time.time()),'active':active,'sha':state['sha'],'bytes':sum(f.stat().st_size for f in data.rglob('*') if f.is_file()),'backup':h['time'],'pending':h['pending'],'generation':h['generation'],'test':meta('verified') if (root/'verified').exists() else None,'ai':False,'sync':'OFF','backlog':None,'cost':0}
 if active:
  try:info.update(health(data))
  except Exception:info.update(health='ERROR')
 elif not (data/'clean').exists():info['crash']=True
 print(json.dumps(info))
 html=(home/'panel.html').read_text().replace('/*TELEMETRY*/null',json.dumps(info).replace('<','\\u003c'))
 put(root/'panel.html',html.encode())
if cmd=='preflight':
 require(shutil.disk_usage(Path.cwd()).free>2*2**30,'need 2 GiB')
 require(hasattr(os,'pidfd_open') and hasattr(signal,'pidfd_send_signal') and hasattr(tarfile,'data_filter'))
 for ver in args:
  require(re.fullmatch('[a-f0-9]{40}',ver))
  f=home/'releases'/(ver+'.tgz')
  require(sha(f.read_bytes())==json.loads((home/'catalog.json').read_text())[ver])
  with tempfile.TemporaryDirectory() as tmp:
   with tarfile.open(f) as tar:
    require(all(i.isfile() or i.isdir() for i in tar))
    tar.extractall(tmp,filter='data')
   require((Path(tmp)/'RELEASE').read_text().strip()==ver)
   subprocess.run(['sha256sum','-c','--quiet','CONTENT.sha256'],cwd=tmp,check=True)
   subprocess.run([Path(tmp)/('node-'+arch),'one/przygotuj.mjs'],cwd=tmp,check=True,env={'PATH':'/usr/bin:/bin'})
 subprocess.run(['python3','-I','-c','import PIL.Image'],check=True)
 require(args)
 print('preflight OK',arch)
 sys.exit()
if cmd=='init':
 root.mkdir(mode=0o700)
 put(root/'.lab',marker.encode());store('pins',{})
require(label(root))
lock=open(root/'.lock','a')
fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
if cmd=='init':
 ver=args[0];install(ver)
 v=Vault(root/'objects',root/'control',True)
 data=Path(tempfile.mkdtemp(dir=root,prefix='data-'))
 state={'sha':ver,'data':data.name}
 start(data,ver,90);stop(data);backup();store('state',state)
 print('init OK');sys.exit()
if cmd=='purge':
 require(args==['DELETE-TEST'] and label(root))
 for d in root.iterdir():
  if d.is_dir():require(not alive(process(d),d))
 require(not any(p.is_symlink() or os.path.ismount(p) for p in root.rglob('*')))
 require(not os.path.ismount(root))
 shutil.rmtree(root);sys.exit()
state=meta('state');data=root/state['data']
require(data.parent==root and data.name.startswith('data-') and not data.is_symlink())
v=Vault(root/'objects',root/'control')
if cmd=='check':
 check(state['sha']);print('OK',arch,state['sha'])
elif cmd=='status':status()
elif cmd=='login':
 require(sys.stdout.isatty() and alive(process(data),data))
 for a in json.loads((data/'accounts').read_bytes()):
  print(a['email'],a['haslo'])
  if 'totp' in a:
   b=hmac.digest(base64.b32decode(a['totp']),struct.pack('>Q',int(time.time())//30),'sha1')
   i=b[-1]&15;print('%06d'%((int.from_bytes(b[i:i+4],'big')&0x7fffffff)%1000000))
elif cmd in ('stop','restart','start','backup'):
 if cmd in ('stop','restart'):stop(data);backup()
 if cmd=='backup':backup()
 if cmd in ('start','restart'):launch(int(args[0]) if args else 900)
elif cmd in ('update','rollback'):
 cold();require(not v.head()['pending'] and v.matches(data) and v.head()['release']==state['sha'])
 ver=args[0] if cmd=='update' else state['previous']
 require(ver!=state['sha']);install(ver)
 new=Path(tempfile.mkdtemp(dir=root,prefix='data-'))
 shutil.copytree(data,new,dirs_exist_ok=True)
 start(new,ver,120);stop(new)
 v.pending()
 v.save(new,ver,'db')
 store('state',{'data':new.name,'sha':ver,'previous':state['sha']})
 print('switch OK',ver)
elif cmd=='restore':
 require(not alive(process(data),data))
 dest=v.restore(root,review=True)
 if not v.head()['pending'] and data.exists():require(tree(data)==tree(dest),'source drift')
 store('verified',{'time':int(time.time()),'generation':v.head()['generation']})
 print('QUARANTINE ONLY',dest.name)
else:raise ValueError('unknown command')
