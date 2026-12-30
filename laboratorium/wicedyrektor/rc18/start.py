from pathlib import Path
import tempfile,sys,subprocess as sp,json,re,hashlib,collections,datetime,os
root=Path(__file__).resolve().parent
url='https://github.com/filipjanczak1989-png/biegamy.git'
branch='wydanie/one-1.4.5'
master='codex/claudius-master-integration'
def gate(sha,reg):
    if reg.get('schema')!=1 or sum(w.get('stan')=='kandydat' for w in reg['wydania'])!=1 or not re.fullmatch('[a-f0-9]{40}',sha) or reg.get('kandydat')!=sha:return False
    matches=[w for w in reg['wydania'] if w['sha']==sha]
    return len(matches)==1 and all(matches[0].get(k)==v for k,v in dict(wersja='1.4.5',stan='kandydat',sekwencja=22).items())
def main():
    demo=len(sys.argv)==3 and sys.argv[1]=='--proba'
    if not demo and len(sys.argv)!=1:sys.exit('python3 start.py [--proba katalog]')
    with tempfile.TemporaryDirectory() as d:
        src=Path(d)
        def git(*args):
            return sp.check_output(['git',*args],cwd=src,text=True,timeout=240,env=dict(os.environ,GIT_TERMINAL_PROMPT='0')).strip()
        def refs():
            return {r.split('refs/heads/')[1]:r.split()[0] for r in git('ls-remote','--heads',url,branch,master).splitlines()}
        if demo:
            src=Path(sys.argv[2]).resolve()
            sha='PROBA';nom=None
        else:
            now=refs()
            if branch not in now:sys.exit('NOT TESTED — brak gałęzi wydania')
            sha,nom=now[branch],now[master]
            git('init','-q')
            git('fetch','-q','--no-tags','--depth=1',url,nom)
            reg=json.loads(git('show',nom+':one/koordynacja/REJESTR-WYDAN.json'))
            if not gate(sha,reg):sys.exit('NOT TESTED — brak zgodnej nominacji 1.4.5 / 22')
            git('fetch','-q','--depth=1','--no-tags',url,sha)
            git('checkout','-q','--detach',sha)
            if git('rev-parse','HEAD')!=sha or refs()!=now:sys.exit('INCOMPLETE — zmiana referencji')
        out=root/(sha+'-'+datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%S%fZ'))
        out.mkdir()
        data=dict(tryb='KALIBRACJA' if demo else 'RC XVIII',produkt=sha,rejestr=nom,node=sp.check_output(['node','-v'],text=True).strip(),tester={f:hashlib.sha256((root/f).read_bytes()).hexdigest() for f in ['proby.mjs','start.py']},status='INCOMPLETE')
        def save():
            (out/'status.json').write_text(json.dumps(data,indent=2))
        save()
        path=out/'slad.jsonl'
        with (out/'node.log').open('w') as log:
            proc=sp.run(['node',root/'proby.mjs',src,path],cwd=src,stdout=log,stderr=sp.STDOUT,timeout=180)
        rows=[json.loads(r) for r in path.read_text().splitlines()]
        counts=collections.Counter(r['result'] for r in rows)
        data['wyniki']=counts
        if not demo and (refs()!=now or git('status','--porcelain','--untracked-files=no')):sys.exit('INCOMPLETE — zmiana źródła')
        if len(rows)==len(set(r['id'] for r in rows))==23:
            if counts['BLOCK']:data['status']='BLOCK'
            elif counts['PASS']==23 and proc.returncode==0:data['status']='PASS'
        save()
        print(out,data['tryb'],data['status'],counts)
        if data['status']!='PASS':sys.exit(1)
if __name__=='__main__':main()
