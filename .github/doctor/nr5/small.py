from pathlib import Path
import tempfile,subprocess as sp,hashlib,sys,csv,json,collections
A=Path(__file__).resolve().parent
def git(*a):return sp.check_output(['git',*a])
reports=['fd156d1e8af5c7bfa033e5c88ab416d3d50b4c64','a35aba880b3e503a27187dbd4568d3a10ff92d05','567ec030d1c8d6cbd2d81593241dbcc6b559ab21']
def main(out):
 out.mkdir()
 for i,sha in enumerate(reports,24):
    with tempfile.TemporaryDirectory() as tmp:
        base=Path(tmp)
        (base/'one').symlink_to(Path.cwd()/'one')
        folder=f'laboratorium/wicedyrektor/rc{i}'
        cwd=base/folder
        cwd.mkdir(parents=True)
        def read(name):return git('show',sha+':'+folder+'/'+name)
        print(i,sha)
        hashes=dict()
        for row in read('SHA256SUMS').decode().splitlines():
            h,name=row.split(maxsplit=1)
            assert hashlib.sha256(read(name)).hexdigest()==h,name
            hashes[name]=h
        print(len(hashes),'checksums')
        if i==25:
            data=list(csv.DictReader(read('baseline/requests.csv').decode().splitlines()))
            print(collections.Counter((r['wave'],r['status']) for r in data))
            print([(r['wave'],r['account']) for r in data if r['wave'] in ['retryLost','crash'] and r['status']=='401'])
        entry={24:'transfer',25:'session',26:'clock'}[i]+'.mjs'
        for name in [entry]+(['team.mjs'] if i!=24 else []):
            (cwd/name).write_bytes(read(name))
        sp.run(['node','--no-warnings',entry],cwd=cwd,check=True)
        if i==24:
            rows=json.loads((cwd/'transfer.json').read_text())
            print(rows)
            (out/'transfer.json').write_bytes((cwd/'transfer.json').read_bytes())
            assert [r['mode'] for r in rows]==['pierwsza','ponowna','transfer']
            assert all(r['meters']==4444 and r['flag'] and r['seen']==[4444] for r in rows)
 sp.run(['node',A/'year.mjs'],check=True)
if __name__=='__main__':main(Path(sys.argv[1]))
