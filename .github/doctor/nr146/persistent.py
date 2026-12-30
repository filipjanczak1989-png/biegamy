"""Additional decisions from the original observations, without rerunning the labs."""
from pathlib import Path
import hashlib,json,re,subprocess,tempfile
import rc19
A=Path(__file__).resolve().parent
SOURCE='ced69355662e1ccd8e4a5c2ca33033fd6ef6773e'
LAB='37a9e98184e3e5138235915afaaab0a5eeb0c188'
ACTIONS={'revoke','forget','stop','interrupt'}
COLD=['COLD-LIST','COLD-PAIN','COLD-SCOPE']
DETAIL={
 'TTL-900':'Granica 899/900/901 s bez wstępnego odczytu',
 'EVICT-8':'7/8/9 wyszukiwań w równoległej sesji',
 'LATE-5':'Spóźnione 5 km z 8 km w filtrze trenera',
 'LATE-12':'Spóźnione 12 km z 8 km w filtrze trenera',
 'CONSENT-403':'Po ponownym cofnięciu w obu historiach odmowa i zero w zespole',
 'HISTORY-35':'Siedem planów, pięć etapów, trzy widoki, odrzucenie starej wersji'}
TITLES=dict(zip(COLD,['Kontynuacja listy po restarcie procesu','Silny ból po restarcie na świeżej liście','Cofnięcie zgody na ból, stara sesja i ponowny restart']))
TITLES.update(DETAIL)
TITLES['XXII-01']='Warunkowo · odwołanie oczekującej tury podczas pracy drugiego czytnika'

def derive(folder,report):
    def read(name):return json.loads((folder/(name+'.json')).read_text())
    def state(ok):return 'PASS' if ok else 'BLOCK'
    result={}
    for key,prefix in [('TTL-900','kontrola'),('EVICT-8','sesje')]:
        result[key]=state(not report['failed'][prefix])
    for key,m in [('LATE-5',5000),('LATE-12',12000)]:
        now=read(f'plan-{m}-0')[0]
        late=read(f'plan-{m}-2')[1]
        result[key]=state(all(row['owner']==row['coach']==row['team']==m and row['f'] is True for row in [now,late]))
    result['CONSENT-403']=state(all(read('zgoda-'+v)[-1]=={'denied':403,'team':0} for v in ('1','3')))
    checks=[]
    for p in rc19.PLANS:
        m,d=map(int,p.split())
        rows=read('plan-'+p.replace(' ','-'))
        checks.extend(r['owner']==r['team']==r['coach']==v for r,v in zip(rows,[0 if d else m,m,8051,8051,0],strict=True))
    result['HISTORY-35']=state(len(checks)==35 and all(checks) and not report['failed']['warsztat'])
    return result

def source(name):
    return subprocess.check_output(['git','show',SOURCE+':laboratorium/wicedyrektor/rc22/'+name],cwd=A)

def evaluate(rows):
    rc19.need(len(rows)==4 and {r['action'] for r in rows}==ACTIONS,'Brak wariantu HTTP')
    states={}
    for r in rows:
        n=r['late']
        rc19.need(type(n)==int and n>=0 and len(r['calls'])==n+1 and 'jazz' in r['calls'][-1]['pytanie'],'Niespójna liczba tur')
        leaked='piorun' in json.dumps(r['calls'][-1],ensure_ascii=False).lower()
        rc19.need(leaked==r['previousTextInNext'],'Niespójny kontekst')
        answer=r['answer']
        if n or leaked or (isinstance(answer,dict) and answer.get('text')=='Opowiadaj dalej.'):
            status='BLOCK'
        elif answer is None or answer=='' or (isinstance(answer,dict) and answer.get('text')==''):
            status='PASS'
        else: status='INCOMPLETE'
        states[r['action']]=status
    return states

def lab():
    rc19.need(LAB.encode() in source('README.md'),'Inna podstawa RC XXII')
    race=json.loads(source('wyniki.json'))['race']
    rc19.need(len(race)==10,'Niepełna kontrola faz')
    return dict(source=SOURCE,lab=LAB,http=evaluate(json.loads(source('http.json'))),
                phases=[{k:r[k] for k in ('phase','action','calls','after','held')} for r in race])

def detect(root):
    # A standalone sibling wieslaw-lab is not evidence of One integration.
    pattern=re.compile(r'secondReader|drugiCzytnik|drugiCzytelnik|drugi czytnik|lets-talk/|wieslaw-lab/',re.I)
    paths=subprocess.check_output(['git','ls-files','-z','one'],cwd=root).decode().split('\0')
    return [p for p in paths if not p.startswith('one/koordynacja/sondy/') and p.endswith(('.mjs','.js','.ts','.cjs')) and pattern.search((root/p).read_text())]

def conditional(root,sha):
    hits=detect(root)
    info=dict(product=sha,source=SOURCE,hits=hits,status='NOT TESTED')
    if not hits:return info
    info['status']='INCOMPLETE'
    locations=[p for p in (root/'one/wieslaw-lab',root/'one',root/'wieslaw-lab')
               if all((p/q).is_file() for q in ['lets-talk/lab.mjs','lets-talk/server.mjs','one-button/serwer.mjs'])]
    if len(locations)!=1:return info
    target=locations[0]
    # Require a production module in One to import the actual adapter.
    if not any(re.search(r"""(?:from\s*|import\s*\(\s*)['"]([^'"]+)['"]""",line)
               and any((root/h).parent.joinpath(spec).resolve()==(target/'lets-talk/lab.mjs').resolve()
                       for spec in re.findall(r"""['"]([^'"]+\.mjs)['"]""",line))
               for h in hits if '.test.' not in h and not h.startswith('one/wieslaw-lab/')
               for line in (root/h).read_text().splitlines()):return info
    code=source('http.mjs')
    rc19.need(hashlib.sha256(code).hexdigest()=='ce2b310387d96b1bbdc426fbc7060a6c87389e2e23552eb89c387fd88ed40507','Inny tester')
    with tempfile.TemporaryDirectory() as tmp:
        base=Path(tmp)
        (base/'wieslaw-lab').symlink_to(target,target_is_directory=True)
        script=base/'laboratorium/wicedyrektor/rc22/http.mjs'
        script.parent.mkdir(parents=True)
        script.write_bytes(code)
        rows=json.loads(subprocess.check_output(['node','--no-warnings',script],cwd=base,timeout=60))
    info['http']=evaluate(rows)
    states=info['http'].values()
    info['status']='BLOCK' if 'BLOCK' in states else 'INCOMPLETE' if 'INCOMPLETE' in states else 'PASS'
    return info
