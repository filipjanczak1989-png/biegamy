"""Fetch-free reading of pinned evidence in the shared object store."""
from micro import *
import csv,math
P='6a4315e289ae2a9e2dde44dfd549f31049bbfd1f'
BASE='9ed3b0cbcf952614b4c6026b0c611b89d56666ab'
R29='f6169230b68dfa88fa9d472a88c4fba5b3496c9f'
def sources(out):
    refs={s.split('/')[-1]:s.split()[0] for s in (A/'evidence/refs.txt').read_text().splitlines() if '/wicedyrektor/rc' in s}
    refs['rc29']=R29
    facts={}
    for name,sha in refs.items():
        path='laboratorium/wicedyrektor/'+name+'/'
        files=git('ls-tree','-r','--name-only',sha,'--',path).decode().splitlines()
        assert path+'README.md' in files
        facts[name]=dict(source=sha,folder=path,tree=git('rev-parse',sha+':'+path[:-1]).decode().strip(),files=len(files))
        if name=='rc29':
            data=list(csv.DictReader(git('show',sha+':'+path+'requests.csv').decode().splitlines()))
            for wave in ('alone','parallel','serial','revoked','stillRevoked'):
                times=sorted(int(r['ms']) for r in data if r['wave']==wave and r['status']==('403' if 'revoked' in wave.lower() else '200'))
                assert len(times)==(20 if 'revoked' in wave.lower() else 30)
                facts[name][wave]=dict(n=len(times),p95=times[math.ceil(.95*len(times))-1])
    facts['Astra-III']=dict(source=M,folder='laboratorium/mobile-reliability/v',refs=git('show',M+':laboratorium/mobile-reliability/v/refs').decode().splitlines())
    (out/'sources.json').write_text(json.dumps(facts,indent=2)+'\n')
def devices(sha,out):
    clean(sha)
    with tempfile.TemporaryDirectory() as tmp:
        base=Path(tmp)
        (base/'one').symlink_to(Path.cwd()/'one')
        folder='laboratorium/wicedyrektor/rc29'
        path=base/folder
        path.mkdir(parents=True)
        for f in ('devices.mjs','team.mjs'):(path/f).write_bytes(git('show',R29+':'+folder+'/'+f))
        with (out/'devices.log').open('wb') as log:
            sp.run(['node','--no-warnings','devices.mjs'],cwd=path,stdout=log,stderr=sp.STDOUT,check=True,timeout=60)
if __name__=='__main__':
    out=Path(sys.argv[2])
    sources(out)
    devices(sys.argv[1],out)
