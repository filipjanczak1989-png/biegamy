"""Consume only the synthetic HTTP evidence. Do not start a conversation or a real provider."""
from suites import A,git,require,Path,sp,json,hashlib
import re,tempfile
SOURCE='6dda969453583d4c2ee7ee95a03767faffa5f889'
LAB='5a907db40aaf6aa55e4ce9df214033a46cc40292'
KEYS=['XXIII-01','XXIII-02']
def source(name):
    return sp.check_output(['git','show',SOURCE+':laboratorium/wicedyrektor/rc23/'+name],cwd=A)
def evaluate(rows):
    by={r['mode']:r for r in rows}
    require(len(rows)==len(by)==8,'Niepełny zestaw HTTP')
    answers={}
    for mode in ('plain','command','laterContext','noContext','positive'):
        r=by[mode]
        require(r['note']['consent'] is (mode=='positive') and r['messages'] and r['question']['consent'] is True,'Warunki zgody')
        found='rubin' in json.dumps(r['messages'],ensure_ascii=False).lower()
        require(found==r['inAdapter'],'Niespójna obecność wpisu')
        answers[mode]=found
    bad=any(answers[k] or by[k]['initial']!=0 or by[k].get('localOnly') is False for k in ('plain','command','laterContext','noContext'))
    good=answers['positive'] and all(by[k].get('localOnly') is True for k in ('plain','command','laterContext','noContext'))
    memory='BLOCK' if bad else 'PASS' if good else 'INCOMPLETE'
    for mode in ('sportOff','sportRevoked','sportOn'):
        r=by[mode]
        require(r['settings']['sport'] is (mode=='sportOn') and r['messages'] and r['plan'].strip(),'Granica sport')
        text=json.dumps(r['messages'],ensure_ascii=False).lower()
        answers[mode]=bool(r['plan'].lower() in text or re.search(r'\b9\s*km\b|\b9000\s*m\b|bieg spokojny',text))
    sport='BLOCK' if answers['sportOff'] or answers['sportRevoked'] else 'PASS' if answers['sportOn'] else 'INCOMPLETE'
    return dict(checks=dict(zip(KEYS,[memory,sport])),signals=answers)
def lab():
    require(LAB.encode() in source('README.md'),'Raport RC23')
    return dict(source=SOURCE,lab=LAB,**evaluate(json.loads(source('http.json'))))
def conditional(root,sha):
    require(git('rev-parse','HEAD',root=root)==sha and not git('status','--porcelain',root=root),'Niezgodny produkt')
    refs=[]
    targets=set()
    for path in git('ls-files','one',root=root).splitlines():
        if not path.endswith(('.mjs','.js','.ts','.cjs')) or path.startswith('one/koordynacja/sondy/'):continue
        text=(root/path).read_text()
        if re.search('pamiecHttp|one-button-3|dusza/umysl|dusza\\.przed|lets-talk/lab',text):
            refs.append(path)
            if '.test.' not in path and not path.startswith('one/wieslaw-lab/'):
                for spec in re.findall(r"""(?:from\s*|import\s*\(\s*)['"]([^'"]*lets-talk/lab.mjs)['"]""",text):
                    targets.add((root/path).parent.joinpath(spec).resolve().parent.parent)
    info=dict(product=sha,source=SOURCE,hits=refs,checks=dict.fromkeys(KEYS,'INCOMPLETE' if refs else 'NOT TESTED'))
    if len(targets)!=1:return info
    target=targets.pop()
    if not target.is_relative_to(root) or not all((target/p).is_file() for p in ['one-button-3/serwer.mjs','dusza/umysl.mjs','lets-talk/lab.mjs','lets-talk/server.mjs']):return info
    script=source('http.mjs')
    require(hashlib.sha256(script).hexdigest()=='e5167785894df4140e10fd10fd6c0021b4c3caa5add5fe8052ab90e3e22385ed','Zmieniony tester')
    with tempfile.TemporaryDirectory() as tmp:
        base=Path(tmp)
        (base/'wieslaw-lab').symlink_to(target,target_is_directory=True)
        (base/'http.mjs').write_bytes(script)
        info.update(evaluate(json.loads(sp.check_output(['node','--no-warnings','http.mjs'],cwd=base,timeout=60))))
    return info
