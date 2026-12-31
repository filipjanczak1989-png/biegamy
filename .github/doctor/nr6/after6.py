"""One shot, no shared checkout, no load wave. Fail closed."""
import json,sys,os,subprocess as sp
from navigation import navigation
from pathlib import Path
from micro import clean
from references import BASE
A=Path(__file__).resolve().parent
V=A.parent/'nr5'
sys.path.insert(0,str(V))
from after import iv,notice,need,git
def qualify(sha):
    clean(sha)
    return iv.run.check('after',sha)
def statuses(folder,sha):
    d={}
    expected={f'{k}-{t}' for k in ('run','pain','message','plan') for t in ('revoke','expire','loss')}|{'message-tabs','run-switch','message-switch','pain-switch'}
    for k in sorted(expected):
        r=json.loads((folder/(k+'.json')).read_text())
        need(r['sha']==sha and r['id']==k and r['overlay'] is False,'UI mix')
        need(r['status'] in {'PASS','BLOCK','INCOMPLETE'},'state')
        d[k]=r['status']
        if k in ['run-expire','run-revoke']:d['notice-'+k]=notice(r)
    return d
def main(sha,out,versions):
    proof=qualify(sha)
    need(not os.getenv('NR5_OVERLAY'),'Overlay')
    need([git('rev-parse','HEAD',cwd=v) for v in versions]==iv.PREV+iv.OLD+['6dc69308bc083f9a7c6237d6fa47b196776a35fe','435b9ed0ec85294e34c8fb07e8a5224a76eb23fc','50cdf1ccb0f2f9414a4f47531252896050dcc9ca',BASE],'Bazy')
    for root in [A,'.',*versions]:
        need(not out.is_relative_to(Path(git('rev-parse','--show-toplevel',cwd=root))) and not git('status','--porcelain',cwd=root),'Katalog')
    out.mkdir()
    tool=git('rev-parse','HEAD',cwd=A)
    os.environ.update(BM_FILM='0',NO_COLOR='1',NR5_DETAILS='1',TZ='Europe/Warsaw',PYTHONDONTWRITEBYTECODE='1')
    state=dict(product=sha,tool=tool,proof=proof,status='INCOMPLETE',jobs={})
    jobs=state['jobs']
    def write():(out/'decision.json').write_text(json.dumps(state,ensure_ascii=False,indent=2)+'\n')
    write()
    def run(name,cmd,parse=None,limit=600):
        clean(sha)
        need(git('rev-parse','HEAD',cwd=A)==tool and not git('status','--porcelain',cwd=A),'Zmiana narzędzi')
        log=out/(name+'.log')
        jobs[name]='INCOMPLETE'
        write()
        try:
            with log.open('wb') as f:code=sp.run(cmd,stdout=f,stderr=sp.STDOUT,timeout=limit).returncode
            if parse:
                results=parse(code,log)
                need(bool(results),'Pusty wynik')
                del jobs[name]
                jobs.update({name+'/'+k:v for k,v in results.items()})
            elif code==0:jobs[name]='PASS'
        except Exception as e:state.setdefault('errors',{})[name]=str(e)[:250]
        write()
    def matrix(code,log):
        need(code in (0,1,2),'micro')
        m=json.loads((out/'rc/decision.json').read_text())
        need(m['product']==sha and len(m['cases'])==17 and m['status']==['PASS','BLOCK','INCOMPLETE'][code],'micro')
        return m['cases']
    def rows(key,expected):
        def read(code,log):
            r=[json.loads(l) for l in log.read_text().splitlines()]
            need(code==0 and len(r)==len(expected) and {x[key] for x in r}==set(expected) and all(x['sha']==sha and not x['overlay'] for x in r),'UI')
            return {x[key]:x['status'] for x in r}
        return read
    def tests(n):
        def parse(code,log):return {'suite':iv.run.suite(n,log.read_text(),code)}
        return parse
    def trust(code,log):
        x=json.loads((out/'balance/summary.json').read_text())
        need(x['sha']==sha and x['tool']==tool and not x['toolDirty'] and len(x['steps'])==8 and code in (0,1,2),'bilans')
        return {r['name']:r['status'] for r in x['steps']}
    def order(code,log):
        rows=[json.loads(l) for l in log.read_text().splitlines() if l.startswith('{') and '"mode"' in l]
        need(len(rows)==12 and len({(tuple(r['order']),r['mode']) for r in rows})==12 and code in (0,1),'kolejność')
        return {'agreement':'PASS' if code==0 and all(r['ok'] and r['sameSource'] for r in rows) else 'BLOCK'}
    py=[sys.executable,'-B']
    node=['node','--no-warnings']
    run('modules',node+['one/moduly.mjs'],lambda c,l:{'lock':'BLOCK' if 'Pliki modułu' in l.read_text() else 'PASS' if c==0 and l.read_bytes()==(A/'evidence/readymodules').read_bytes() else 'INCOMPLETE'})
    run('micro',py+[A/'micro.py',sha,out/'rc'],matrix)
    run('sources',py+[A/'references.py',sha,out],lambda c,l:{'devices':iv.run.suite(2,(out/'devices.log').read_text(),c)})
    run('edges',node+[A/'edges.mjs',sha],tests(3))
    run('small',py+[V/'small.py',out/'small'])
    run('integrity',node+[V/'integrity.mjs',sha],tests(1))
    run('mutations',py+[V/'mutations.py',out/'integrity.log'])
    run('sentinel',py+[A/'validate.py',out/'rc',sha])
    run('sessions',py+[A/'active.py',sha],rows('case',['retro','depart','revoke']))
    run('drafts',py+[V/'ui.py',sha,out/'ui'],lambda c,l:statuses(out/'ui',sha) if not c else {})
    run('focus',py+[V/'typing_probe.py',sha],rows('kind',['plan','message','run','pain']))
    for name in ('midnight','mail'):run(name,py+[V/(name+'.py'),sha])
    run('migration',node+[V/'transition.mjs',sha,*versions],tests(11))
    run('trust',node+[A.parent/'trust8.mjs',sha,out/'balance'],trust)
    run('order',node+[A.parent/'order4.mjs',sha],order)
    for name,n in [('life',3),('tabs',1),('faults',2)]:run(name,node+[A.parent/'nr4'/(name+'.mjs'),sha],tests(n))
    run('team',node+[A.parent/'nr4/scale.mjs',sha,'51'],tests(1))
    run('coach',node+['--test','one/rc14-trener.test.mjs','one/rc15-trener.test.mjs','one/rc15-wykonanie.test.mjs'],tests(24))
    run('inventory',py+[A/'compare.py',versions[-1],sha,out],lambda c,l:{'pairs':('INCOMPLETE' if c else 'BLOCK' if 'brak pary' in l.read_text() else 'PASS' if 'fn identyczny' in l.read_text() else 'INCOMPLETE')})
    run('menu',py+[A/'menu.py',sha,out/'navigation',A/'paths.json','new'])
    run('returns',py+[A/'returns.py',sha],lambda c,l:navigation(sha,out/'navigation',l) if not c and jobs['menu']=='PASS' else {})
    if jobs['menu']=='PASS':del jobs['menu']
    jobs['manual-review/navigation-and-code']='INCOMPLETE'
    need(qualify(sha)==proof and git('rev-parse','HEAD',cwd=A)==tool and not git('status','--porcelain',cwd=A),'SHA/rejestr')
    state['status']=max(jobs.values(),key=['PASS','INCOMPLETE','BLOCK'].index)
    write()
    print(state['status'])
    return {'PASS':0,'BLOCK':1,'INCOMPLETE':2}[state['status']]
if __name__=='__main__':sys.exit(main(sys.argv[1],Path(sys.argv[2]).resolve(),sys.argv[3:]))
