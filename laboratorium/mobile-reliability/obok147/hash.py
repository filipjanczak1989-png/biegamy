import os,hashlib,subprocess,pathlib
root=pathlib.Path(os.environ['ONE_147'])
rev='4a26efa24c374c6832dfd71c248f0777e93240ae'
n=0
for row in subprocess.check_output(['git','ls-tree','-rz','--full-tree',rev]).split(b'\0'):
 if not row:continue
 meta,path=row.split(b'\t',1)
 if not path.startswith(b'one/'):continue
 data=(root/path.decode()).read_bytes()
 assert hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()==meta.split()[2].decode(),path
 n+=1
print(rev,n,'plików śledzonych w one/ zgodnych')
