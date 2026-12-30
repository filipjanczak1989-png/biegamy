"""Sprawdza lokalne referencje. Opcjonalna budowa w osobnym katalogu laboratoryjnym."""
from pathlib import Path
import subprocess as sp,sys,json,hashlib,shutil,re
HERE=Path(__file__).resolve().parent.parent/"etap-IV"
OLD='9ed3b0cbcf952614b4c6026b0c611b89d56666ab'
BRANCH='wydanie/one-1.4.6'
def gate(sha,branch,registry):
    if not re.fullmatch('[a-f0-9]{40}',sha) or sha==OLD or sha!=branch:
        raise ValueError('brak zgodności pełnego SHA i gałęzi wydania')
    if sha!=registry.get('kandydat') or not any(
       x.get('sha')==sha and x.get('wersja')=='1.4.6' and x.get('galaz')==BRANCH and x.get('sekwencja')==23 and x.get('stan')=='kandydat' for x in registry['wydania']):
        raise ValueError('brak nominacji w rejestrze integratora')
def render(dst,sha,digest):
    dst.mkdir(mode=0o700)
    shutil.copytree(HERE/'szablony',dst/'szablony')
    for f in ['proba.mjs','smoke-arm.mjs','sprawdz.sh','rozpakuj.py','budzet.py','apk.py']:
        shutil.copyfile(HERE/f,dst/f)
    oldhash=(HERE/'ARM64.sha256').read_text().split()[0]
    for f in dst.rglob('*'):
        if f.is_file(): f.write_text(f.read_text().replace(OLD,sha).replace(oldhash,digest))
    (dst/'ARM64.sha256').write_text(digest+'  One-1.4.6-ARM64.tar.gz\n')
def main(repo,sha,out=None):
    repo=Path(repo).resolve()
    def git(*args):
        return sp.check_output(['git','-C',str(repo),*args],text=True).strip()
    registry=json.loads(git('show','refs/remotes/origin/codex/claudius-master-integration:one/koordynacja/REJESTR-WYDAN.json'))
    gate(sha,git('rev-parse','--verify','refs/remotes/origin/'+BRANCH+'^{commit}'),registry)
    for path in ['one/.node-version','one/hosting','one/instaluj.mjs','one/przygotuj.mjs','one/modele/dostawcy.mjs','one/brama-ai.mjs','one/czeslaw/pamiec.mjs']:
        known={git('rev-parse',OLD+':'+path)}
        if path=='one/hosting': known.add('5ff7c7b2d75d3b8d6a184a27f0e5cdfa310308b4')
        if git('rev-parse',sha+':'+path) not in known:
            raise ValueError('wymagany przegląd zmian '+path)
    print('SHA, sekwencja i zgodność modułów OK. Nie jest to dopuszczenie do instalacji.')
    if out is None: return
    out=Path(out).resolve()
    out.mkdir(mode=0o700)
    build=out/'zbuduj146.sh'
    build.write_text((HERE/'zbuduj.sh').read_text().replace(OLD,sha))
    artifact=out/'One-1.4.6-ARM64.tar.gz'
    sp.run(['bash',build,repo,HERE/'node-v24.12.0-linux-arm64.tar.xz',artifact],check=True)
    h=hashlib.sha256()
    with artifact.open('rb') as f:
        for b in iter(lambda:f.read(1048576),b''): h.update(b)
    render(out/'lab',sha,h.hexdigest())
    sp.run(['bash',out/'lab/sprawdz.sh',artifact],check=True)
    print('Próba lokalna zakończona. Odbiór, testy wersji i decyzja Dyrektora nadal wymagane.')
if __name__=='__main__':
    if len(sys.argv) not in (3,4):sys.exit('nominacja.py repo nominowany-SHA [nowy-katalog]')
    try: main(*sys.argv[1:])
    except Exception as e:sys.exit('NO GO '+str(e))
