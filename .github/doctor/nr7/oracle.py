"""Semantic checks on joined observations. A successful probe is not a verdict."""
from pathlib import Path
import json,sys,copy,tempfile,shutil
A=Path(__file__).resolve().parent
sys.path.insert(0,str(A.parent/'nr6'))
from after6 import statuses
S='9ccb2a7ab692e52afa8e980d9f2ef21ce854beb3'
def lines(p,prefix='OBS '):
    return [json.loads(l[len(prefix):]) for l in p.read_text().splitlines() if l.startswith(prefix)]
def fixture(e):
    return dict(cross=lines(e/'restart-1.log'),out=lines(e/'three/outbound.log'),inc=lines(e/'three/inbound.log'),loss=json.loads((e/'working/ui/run-loss.json').read_text()),roll=[json.loads(l) for l in (e/'inplace.log').read_text().splitlines() if l.startswith('{')])
def detect(d,sha):
    flags=set()
    def need(cond,name):
        if not cond:flags.add(name)
    modes=['control','pain','alarm','afterPlan','race','twoPlans','forgot','restartFirst']
    need(sorted((x['mode'],x['stage']) for x in d['cross'])==sorted((m,s) for m in modes for s in (('restart','again') if m=='restartFirst' else ('device2','restart'))),'coverage')
    for x in d['cross']:
        mode=x['mode']
        need(x['sha']==sha,'SHA')
        need(len(x['history'])==1 and x['history']==x['coachHistory'] and x['history'][0][1:]==[4257,1299] and bool(x['history'][0][0]),'history')
        need(x['pain']==([] if mode=='control' else ['NR7']),'pain')
        need(x['player']==x['coach'] and [w[:3] for w in x['player']]==x['calendar'] and sorted(w[1] for w in x['coach'])==([5000,8000] if mode in ('race','twoPlans') else [8000]),'plans')
        if mode not in ('control','pain'):
            need(x['alarm']=='112' and '112' in x['chat'] and 'Interwały' not in x['brief']+x['chat'],'protection')
            need(not x['events'],'XXXIV-01')
            need(not any(w[2]=='zaplanowany' for w in x['calendar']),'XXXIV-02')
        else:
            need(x['alarm']=='-' and x['events']==[['2026-07-06T00:00:00','Interwały · BiegaMy','- Bieg 8km']],'control')
            if mode=='pain':need(not all('Interwały 8 km' in x[k] for k in ('brief','chat')),'XXXIV-03')
    for m in modes:
        pair=[x for x in d['cross'] if x['mode']==m]
        if len(pair)==2:need(all(pair[0][k]==pair[1][k] for k in ['history','alarm','coach','pain','calendar','events']),'restart')
    loss=d['loss']
    need(loss['id']=='run-loss' and loss['sha']==sha and loss['overlay'] is False and loss['status']=='PASS' and loss['write']==200 and loss['before']==loss['after']==[[5427,2160]],'receipt')
    need(sorted(x['id'] for x in d['out'])==sorted(['phantom','partial','lost','edit','conflict']),'out-set')
    for x in d['out']:
        k=x['id']
        for moment in ('before','after'):
            y=x[moment]
            conflict=k in ['edit','conflict']
            want=([1,0,['inna'],True] if conflict else [2,0,[],False] if moment=='after' else {'phantom':[0,2,[],False],'partial':[1,1,[],False],'lost':[0,0,[],True]}[k])
            need([y[z] for z in ('count','sent','review','error')]==want and y['other'],'ack')
            target=[['2026-01-06T00:00:00','- Bieg 19km' if conflict else '- Bieg 5km'],['2026-01-07T00:00:00','- Bieg 7km']]
            if moment=='before' and k in ('phantom','partial'):target=target[:int(k=='partial')]
            need(sorted(r[1:] for r in y['rows'])==target and len(set(r[0] for r in y['rows']))==len(target),'remote')
    need(sorted(x['id'] for x in d['inc'])==sorted('changed zoneShift year edit dualCorrect separate midnight'.split()),'in-set')
    for x in d['inc']:
        if x['id'] in ('changed','zoneShift'):
            a,b=x['before'],x['after']
            expected=copy.deepcopy(a['rows'])
            if x['id']=='changed':expected[0][3]=2530
            need(len(expected)==1 and b['rows']==expected and b['warn']==['inny start'] and b['count']==1 and not b['error'],'warning')
    rs=d['roll']
    need([x['i'] for x in rs]==[0,1,2,3] and all(x['version']==(sha if x['i']%2 else '9ed3b0cbcf952614b4c6026b0c611b89d56666ab') for x in rs),'roll-set')
    for x in rs[1:]:
        r=x['r']
        need(r==rs[1]['r'] and r['coach']==403 and str(r['alarm']).startswith('112-') and r['credit']==8515 and sorted(w[1] for w in r['history'])==[4257,4258],'rollback')
    return flags
def test(e):
    base=fixture(e)
    print('observed',sorted(detect(base,S)))
    # Synthetic clean control only, never included in the product results.
    for x in base['cross']:
        if x['alarm']=='112':
            x['events']=[]
            for w in x['calendar']:w[2]='pauza'
            for k in ['coach','player']:
                for w in x[k]:w[2]='pauza'
        if x['mode']=='pain':x['brief']='Sprawdź zgłoszenie bólu'
    assert not detect(base,S)
    mutations=[
    ('coverage',lambda d:d['cross'].pop()),('SHA',lambda d:d['cross'][0].update(sha='0'*40)),
    ('pain',lambda d:d['cross'][2].update(pain=[])),('history',lambda d:d['cross'][0]['history'][0].__setitem__(1,4258)),
    ('plans',lambda d:d['cross'][1]['coach'].clear()),('restart',lambda d:d['cross'][1]['history'][0].__setitem__(0,'copy')),
    ('protection',lambda d:d['cross'][4].update(alarm='-')),('XXXIV-01',lambda d:d['cross'][4].update(events=[[1]])),
    ('XXXIV-02',lambda d:d['cross'][4]['calendar'][0].__setitem__(2,'zaplanowany')),('XXXIV-03',lambda d:d['cross'][2].update(brief='Interwały 8 km')),
    ('ack',lambda d:d['out'][0]['before'].update(count=2)),('remote',lambda d:d['out'][0]['after']['rows'].reverse() or d['out'][0]['after']['rows'].pop()),
    ('warning',lambda d:next(x for x in d['inc'] if x['id']=='changed')['after']['warn'].clear()),
    ('rollback',lambda d:d['roll'][2]['r'].update(coach=200)),('rollback',lambda d:d['roll'][3]['r'].update(credit=8514)),
    ('receipt',lambda d:d['loss'].update(after=[])),('receipt',lambda d:d['loss']['after'].append([5427,2160])),('receipt',lambda d:d['loss'].update(write=401))]
    hits=fp=0
    for name,f in mutations:
        d=copy.deepcopy(base)
        f(d)
        flags=detect(d,S)
        print(name,sorted(flags))
        hits+=name in flags
        if name=='receipt':
            with tempfile.TemporaryDirectory() as root:
                folder=Path(root)/'ui'
                shutil.copytree(e/'working/ui',folder)
                (folder/'run-loss.json').write_text(json.dumps(d['loss']))
                print('VI statuses on corrupt copy',statuses(folder,S)['run-loss'])
    for i in range(16):
        d=copy.deepcopy(base)
        for j,k in enumerate(['cross','inc','out']):
            if i&(1<<j):d[k].reverse()
        if i&8:
            for x in d['out']:x['after']['rows'].reverse()
        fp+=bool(detect(d,S))
    print('detected',hits,'/',len(mutations),'FP',fp,'/16')
    assert hits==len(mutations) and not fp
if __name__=='__main__':test(Path(sys.argv[1]))
