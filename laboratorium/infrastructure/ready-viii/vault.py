"""Laboratory cold checkpoint. Key directory must be protected separately."""
from pathlib import Path
import os,json,sqlite3,hashlib,time,secrets,tempfile
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
DB=('klub','genesis','proba','heritage','serie')
def require(x,msg='HOLD'):
 if not x:raise ValueError(msg)
def sync(p):
 f=os.open(p,os.O_RDONLY)
 try:os.fsync(f)
 finally:os.close(f)
def put(p,b):
 p.parent.mkdir(parents=True,exist_ok=True,mode=0o700)
 tmp=p.with_name('.'+secrets.token_hex(16))
 with tmp.open('xb') as f:
  f.write(b);f.flush();os.fsync(f.fileno())
 os.replace(tmp,p);sync(p.parent)
def sha(b):return hashlib.sha256(b).hexdigest()
def check(root,db):
 for n in DB:
  p=root/db/(n+'.sqlite')
  require(p.is_file(),n)
  d=sqlite3.connect(p.as_uri()+'?mode=ro&immutable=1',uri=True)
  try:require(d.execute('pragma integrity_check').fetchall()==[('ok',)],'integrity')
  finally:d.close()
def files(root):
 for f in sorted(root.rglob('*')):
  require(not f.is_symlink(),'link')
  if f.is_dir():continue
  require(f.is_file() and not f.name.endswith(('-journal','-wal','-shm')),'not cold')
  yield f
class Vault:
 def __init__(self,store,control,create=False):
  self.store,self.ctrl=store,control
  if create:
   control.mkdir(mode=0o700)
   store.mkdir(mode=0o700)
   put(control/'key',AESGCM.generate_key(256))
  self.aes=AESGCM((control/'key').read_bytes())
 def enc(self,b,tag):
  n=secrets.token_bytes(12)
  return n+self.aes.encrypt(n,b,tag)
 def dec(self,b,tag):return self.aes.decrypt(b[:12],b[12:],tag)
 def head(self):
  return json.loads(self.dec((self.ctrl/'head').read_bytes(),b'head'))
 def writehead(self,obj):put(self.ctrl/'head',self.enc(json.dumps(obj).encode(),b'head'))
 def pending(self):
  h=self.head();require(not h['pending']);self.writehead(dict(h,pending=True))
 def read(self,id):
  b=self.dec((self.store/id).read_bytes(),id.encode())
  require(sha(b)==id)
  return b
 def save(self,root,release,db='live',fault=lambda step:None):
  check(root,db)
  old=self.head() if (self.ctrl/'head').exists() else {}
  added=0
  def block(b):
   nonlocal added
   id=sha(b);p=self.store/id
   if p.exists():self.read(id)
   else:
    put(p,self.enc(b,id.encode()));added+=p.stat().st_size
    fault('chunk')
   return id
  m={}
  for f in files(root):
   with f.open('rb') as fp:m[str(f.relative_to(root))]=[block(b) for b in iter(lambda:fp.read(65536),b'')]
  record={'files':m,'db':db,'release':release,'generation':old.get('generation',0)+1,'time':int(time.time())}
  id=block(json.dumps(record,sort_keys=True).encode())
  fault('before-commit')
  self.writehead({**{k:v for k,v in record.items() if k!='files'},'id':id,'pending':False})
  return added
 def matches(self,root):
  h=self.head()
  m=json.loads(self.read(h['id']))
  actual={}
  for f in files(root):
   with f.open('rb') as fp:actual[str(f.relative_to(root))]=[sha(b) for b in iter(lambda:fp.read(65536),b'')]
  return actual==m['files'] and h==self.head()
 def restore(self,parent,review=False):
  h=self.head()
  require(review or not h['pending'],'HOLD pending')
  m=json.loads(self.read(h['id']))
  require(all(m[k]==h[k] for k in ('generation','release','db','time')))
  target=Path(tempfile.mkdtemp(dir=parent,prefix='quarantine-'))
  for rel,chunks in m['files'].items():
   path=target/rel
   require(path.resolve().is_relative_to(target))
   path.parent.mkdir(parents=True,exist_ok=True)
   with path.open('xb') as f:
    for id in chunks:f.write(self.read(id))
    f.flush();os.fsync(f.fileno())
   sync(path.parent)
  check(target,m['db'])
  require(self.head()==h,'HOLD changed')
  return target
def tree(p):return {str(f.relative_to(p)):sha(f.read_bytes()) for f in files(p)}
