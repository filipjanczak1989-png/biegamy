"""Re-score observations, never treating a process exit as a semantic pass."""
import sys,json,copy
from pathlib import Path
A=Path(__file__).resolve().parent
E=A/'evidence'
R=E/'after'
sys.path.insert(0,str(A.parent/'nr7'))
import oracle
S='db5785954e252a2d7feb81374f271eba37c54613'
def read(p):return json.loads(p.read_text())
def check(d):
    flags=oracle.detect(d,S)-{'XXXIV-02','XXXIV-03'}
    for x in d['cross']:
        hold=x['mode'] not in ('control','pain')
        if x.get('hold')!=dict(owner=hold,week=[hold]*len(x['player']),calendar=[hold]*len(x['calendar']),leak=False,pain=x['mode']!='control'):flags.add('hold')
        if x['mode']=='pain' and not all(0<=x[k].find('ból')<x[k].find('Interwały') for k in ('chat','brief')):flags.add('pain-warning')
    if not all(v['old']['total']==v['old']['unique']==v['n']==v['fresh']['total']==v['fresh']['unique'] and not any(w['missing'] for w in [v['old'],v['fresh']]) and sorted(v['fresh']['pain'])==sorted(v['reporters']) for v in d['team']) or sorted(v['n'] for v in d['team'])!=[1,2,12,13,50,125,250,500,1000]:flags.add('team')
    b=d['bridge']
    if [v['i'] for v in b]!=list(range(5)) or any(v['access']!=([200]*3 if v['i'] in (0,4) else [403]*3) for v in b):flags.add('consent')
    if any(v['result']!=b[0]['result'] or v['result']['run'][0][1]!=10001 or 'pierwsze_10km' not in v['result']['medals'] for v in b):flags.add('continuity')
    return flags
def test():
    assert __debug__
    d=oracle.fixture(R)
    d.update(cross=oracle.lines(E/'instrument.log'),bridge=oracle.lines(E/'bridge4.log'))
    d['team']=[json.loads(l) for l in (E/'history/scale.log').read_text().splitlines() if l.startswith('{"n":')]
    print('NR7',sorted(oracle.detect(d,S)),'NR8',sorted(check(d)))
    assert not check(d)
    m=[
    ('coverage',lambda a:a['cross'].pop()),
    ('history',lambda a:a['cross'][0]['history'][0].__setitem__(1,4258)),
    ('history',lambda a:a['cross'][0]['history'].append(a['cross'][0]['history'][0])),
    ('plans',lambda a:a['cross'][0]['player'].clear()),
    ('hold',lambda a:a['cross'][4]['hold'].update(owner=False)),
    ('hold',lambda a:a['cross'][4]['hold'].update(leak=True)),
    ('hold',lambda a:a['cross'][4]['hold'].update(calendar=[False])),
    ('pain-warning',lambda a:a['cross'][2].update(chat='Interwały 8 km')),
    ('team',lambda a:a['team'][-1]['fresh'].update(unique=999)),
    ('team',lambda a:a['team'][1]['fresh'].update(pain=[])),
    ('consent',lambda a:a['bridge'][2].update(access=[200]*3)),
    ('continuity',lambda a:a['bridge'][3]['result']['medals'].clear()),
    ('continuity',lambda a:a['bridge'][4]['result']['plan'][2][0].update(data='2026-12-25')),
    ('receipt',lambda a:a['loss'].update(write=401)),
    ('ack',lambda a:next(x for x in a['out'] if x['id']=='phantom')['before'].update(count=2)),
    ('warning',lambda a:next(x for x in a['inc'] if x['id']=='changed')['after'].update(warn=[])),
    ('rollback',lambda a:a['roll'][2]['r'].update(credit=8514)),
    ('rollback',lambda a:a['roll'][3]['r'].update(coach=200))]
    for n,(flag,fn) in enumerate(m):
        a=copy.deepcopy(d);fn(a)
        assert flag in check(a),(flag,check(a))
        print(n+1,flag,sorted(check(a)))
    for n in range(16):
        a=copy.deepcopy(d)
        for k in ('team','cross','inc','out'):a[k]=a[k][n:]+a[k][:n]
        assert not check(a)
    print('detected',len(m),'of',len(m),'FP 0/16 permutations')
if __name__=='__main__':test()

def legacy():
    import tempfile,shutil
    with tempfile.TemporaryDirectory() as t:
        u=Path(t)/'ui'
        shutil.copytree(R/'working/ui',u)
        p=u/'run-loss.json'
        x=read(p)
        x['after']=[]
        p.write_text(json.dumps(x))
        print('lost entry: NR6 label',oracle.statuses(u,S)['run-loss'],'NR7 receipt',sorted(oracle.detect(dict(oracle.fixture(R),loss=x),S)))
        assert 'receipt' in oracle.detect(dict(oracle.fixture(R),loss=x),S)
    sample=json.loads(next(l for l in (R/'transfer.log').read_text().splitlines() if l.startswith('{"variant":"restart"')))
    sample['meters']=[11000]
    print('foreign plan: VII XXXV-02 accepts',sample['code']==409 and 12000 not in sample['meters'],'VIII accepts',sample['meters']==[])
if __name__=='__main__':legacy()
