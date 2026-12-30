"""Adapter wyników Wicedyrektora. Bez własnego klienta HTTP i bez kopii testera."""
import hashlib, json, re, subprocess, tempfile, zipfile
from pathlib import Path

ZIP='98b07a3dc4c82c95b33e08610e6c1dffd15adf2eb86199e35c7a660f9873d219'
BASE='9ed3b0cbcf952614b4c6026b0c611b89d56666ab'
KEYS=['XIX-01','XIX-02','RC15-02','RC15-03','RC15-04','RC15-05']
PAGES={'lista':[0,899,900,901,1200],'kontrola':[899,900,901],'szukanie':[7,8,9],'sesje':[7,8,9]}
PLANS=['5000 0','5000 2','12000 0','12000 2','8000 0','5601 0','10399 0']
NAMES={k:['strony '+str(v) for v in vs] for k,vs in PAGES.items()}
NAMES['warsztat']=['plan '+p for p in PLANS]+['zgoda 1','zgoda 3','przerwa']
NAMES['progi']=['próg '+str(v) for v in [5600,5603,5604,10395,10396,10400]]

def need(ok,why):
    if not ok: raise ValueError(why)

SOURCE='44d447bdda93343768cb38cae52966bdd995e560'
def package():
    import io
    data=subprocess.check_output(['git','show',SOURCE+':laboratorium/wicedyrektor/rc19/RC19-145.zip'],cwd=Path(__file__).parent)
    need(hashlib.sha256(data).hexdigest()==ZIP,'Niezgodny ZIP RC19')
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        files={f.filename[5:]:z.read(f) for f in z.infolist() if not f.is_dir()}
    hashes={line[66:]:line[:64] for line in files['SHA256SUMS'].decode().splitlines()}
    need(files['SHA'].decode().split()[0]==BASE and len(hashes)==39,'Metryka RC19')
    need(hashes=={k:hashlib.sha256(v).hexdigest() for k,v in files.items() if k!='SHA256SUMS'},'Manifest RC19')
    return files

def parse(name,log,code):
    head=log.split('ℹ tests')[0]
    cases=re.findall(r'^([✔✖]) (.+?) \(',head,re.M)
    need(sorted(n for _,n in cases)==sorted(NAMES[name]),name+' niepełne przypadki')
    failed=[n for mark,n in cases if mark=='✖']
    n=len(cases)
    for k,v in dict(tests=n,fail=len(failed),**{'pass':n-len(failed)},cancelled=0,skipped=0,todo=0).items():
        need(re.findall('^ℹ '+k+' (\\d+)$',log,re.M)==[str(v)],name+' '+k)
    need(code==int(bool(failed)) and log.count('AssertionError [ERR_ASSERTION]')==len(failed),name+' błąd wykonania')
    return failed

def assess(folder,codes,sha):
    def read(name): return json.loads((folder/(name+'.json')).read_text())
    bad={k:parse(k,(folder/(k+'.log')).read_text(),codes[k]) for k in NAMES}
    gaps={}
    for k,values in PAGES.items():
        for v in values:
            data=read(f'{k}-{v}')
            complete=(data['total']==data['unique']==50 and not data['missing'] and not data['duplicate'] and data['last']==data['fresh'])
            need(complete==('strony '+str(v) not in bad[k]),k+' rozbieżność z logiem')
            if not complete:gaps[f'{k}-{v}']={x:data[x] for x in ('total','unique','missing','duplicate','fresh')}
    states={'XIX-01':'BLOCK' if gaps else 'PASS','XIX-02':'INCOMPLETE' if bad['progi'] else 'PASS'}
    # Test warsztat sprawdza głównie sumy. Zmiana kontraktu wymaga przeglądu.
    need(not bad['warsztat'],'Sprawdź asercje warsztat.log')
    for p in PLANS:
        need([r['label'] for r in read('plan-'+p.replace(' ','-'))]==['D1','D2','korekta','restart','wycofanie'],'Etapy planu')
    r=read('plan-5000-0')[0]
    partial=[r['partial'],r['proc']['metry'],r['score'],r['brief']]
    states['RC15-02']='BLOCK' if partial[:3]==[True,62.5,100] and 'wczoraj wykonane 1 z 1' in r['brief'] else 'INCOMPLETE'
    filters=[[read(f'plan-{m}-0')[0]['f'],read(f'plan-{m}-2')[1]['f']] for m in (5000,12000)]
    states['RC15-03']='PASS' if all(x is True for pair in filters for x in pair) else 'BLOCK'
    consent=[read('zgoda-'+v) for v in ('1','3')]
    denied=all(row[-1]=={'denied':403,'team':0} for row in consent)
    consistent=all([r['owner'] for r in row[:-1]]==[8034,8134,8134] and all(r['team']==r['coach'] for r in row[:-1]) for row in consent)
    states['RC15-04']='BLOCK' if not (denied and consistent) else 'INCOMPLETE'
    pause=read('przerwa')
    reference=json.loads((Path(__file__).parent/'xix/first/przerwa.json').read_text())
    states['RC15-05']='BLOCK' if pause==reference else 'INCOMPLETE'
    return dict(product=sha,source=SOURCE,archive=ZIP,failed=bad,gaps=gaps,partial=partial,filters=filters,
                coach=[[r['coach'] for r in row[:-1]] for row in consent],revoked=denied,checks=states)

def execute(out,sha,git):
    files=package()
    out.mkdir()
    codes={}
    with tempfile.TemporaryDirectory() as temp:
        t=Path(temp)
        (t/'RC19-src').symlink_to(Path.cwd(),target_is_directory=True)
        scripts=t/'RC19'
        scripts.mkdir()
        for name in NAMES:
            need(git('rev-parse','HEAD')==sha and not git('status','--porcelain'),'Kopia produktu')
            script=scripts/(name+'.mjs')
            script.write_bytes(files[script.name])
            with (out/(name+'.log')).open('wb') as log:
                codes[name]=subprocess.run(['node','--no-warnings',script],cwd=out,stdout=log,stderr=subprocess.STDOUT,timeout=120).returncode
    result=assess(out,codes,sha)
    (out/'report.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    return result['checks']
