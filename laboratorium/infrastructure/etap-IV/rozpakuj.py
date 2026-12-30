"""Linux. Nowy katalog wydania, bez instalowania i podmiany działających usług."""
import hashlib,sys,os,tarfile,shutil,tempfile
from pathlib import Path
SHA='9ed3b0cbcf952614b4c6026b0c611b89d56666ab'
DIGEST='bb4718f7308b15e031a202613a32978141bd4c0a7ef5dc9206610a512cbb3f14'
def prepare(archive,out):
    if out.exists() or out.is_symlink(): raise ValueError('katalog docelowy musi być nowy')
    with archive.open('rb') as f:
        h=hashlib.sha256()
        for block in iter(lambda:f.read(1024**2),b''): h.update(block)
        if h.hexdigest()!=DIGEST: raise ValueError('niezgodna suma dystrybucji ARM64')
        f.seek(0)
        temp=Path(tempfile.mkdtemp(dir=out.parent))
        try:
            target=temp/'wydania'
            target.mkdir()
            with tarfile.open(fileobj=f,mode='r:gz') as t:
                for m in t:
                    p=Path(m.name)
                    if p.parts[0]!=SHA or '..' in p.parts: raise ValueError('nieprawidłowa ścieżka')
                    if m.issym() and '/node_modules/.bin/' in m.name: continue
                    if not (m.isfile() or m.isdir()): raise ValueError('nieoczekiwany typ pliku')
                    dest=target/p
                    dest.parent.mkdir(parents=True,exist_ok=True)
                    if m.isdir(): dest.mkdir(exist_ok=True)
                    else:
                        with dest.open('xb') as d: shutil.copyfileobj(t.extractfile(m),d)
                        dest.chmod(0o555 if m.mode&0o111 else 0o444)
            with (target/SHA/'.node/bin/node').open('rb') as node:
                hdr=node.read(20)
                if hdr[:6]!=b'\x7fELF\x02\x01' or hdr[18:20]!=b'\xb7\x00': raise ValueError('wymagany ELF ARM64')
            (temp/'biezace').symlink_to('wydania/'+SHA)
            for d,_,_ in os.walk(target): Path(d).chmod(0o555)
            temp.chmod(0o755)
            if out.exists() or out.is_symlink(): raise ValueError('kolizja')
            temp.rename(out)
        finally:
            if temp.exists():
                for d,_,_ in os.walk(temp): Path(d).chmod(0o700)
                shutil.rmtree(temp)
    print('OK',SHA,'ARM64',out)
if __name__=='__main__':
    if len(sys.argv)!=3: sys.exit('rozpakuj.py archiwum nowy-katalog')
    try: prepare(Path(sys.argv[1]),Path(sys.argv[2]))
    except (ValueError,OSError,tarfile.TarError) as e: sys.exit('STOP '+str(e))
