from pathlib import Path
import os,subprocess,hashlib,sys
def tree(sha,root,sources):
 root.mkdir()
 cache={}
 for src in sources:
  if src.exists():cache[str(src)]=src
 files=subprocess.check_output(['git','ls-tree','-rz','--full-tree',sha])
 p=subprocess.Popen(['git','cat-file','--batch'],stdin=subprocess.PIPE,stdout=subprocess.PIPE)
 for item in files.split(b'\0'):
  if not item:continue
  info,f=item.decode().split('\t',1)
  if '/' in f and not f.startswith(('one/','js/','supabase/','css/')):continue
  if info.split()[1]!='blob':continue
  key=info.split()[2];out=root/f
  assert out.resolve().is_relative_to(root)
  out.parent.mkdir(exist_ok=True,parents=True)
  for src in cache.values():
   s=src/f
   if s.is_file() and not s.is_symlink() and hashlib.sha1(f'blob {s.stat().st_size}\0'.encode()+s.read_bytes()).hexdigest()==key:
    os.link(s,out);break
  else:
   p.stdin.write((key+'\n').encode());p.stdin.flush()
   size=int(p.stdout.readline().split()[2]);out.write_bytes(p.stdout.read(size));assert p.stdout.read(1)==b'\n'
 p.stdin.close();assert p.wait()==0
 (root/'BASE').write_text(sha+'\n')
d=Path(os.environ['d'])
tree(sys.argv[1],d/sys.argv[2],[d/'qa',Path('/tmp/nr11/qa'),Path('/tmp/nr8/qa')])
