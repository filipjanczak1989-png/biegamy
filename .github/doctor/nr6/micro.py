"""Small pinned RC27, RC28 and mobile V tests. Only local mock HTTP servers."""
from pathlib import Path
import tempfile,subprocess as sp,sys,json,hashlib,re
A=Path(__file__).resolve().parent
R27='cbe269a58183bbee7bd00356e479ce0f1d20a9a4'
R28='dfaf0bca84640d0834f5feacd42ba5579897f815'
M='72b24873f2f7586197be94e9df54e886839aca4e'
def git(*a):return sp.check_output(['git',*a])
def clean(sha):
    if git('rev-parse','HEAD').decode().strip()!=sha or git('status','--porcelain') or not __debug__:raise ValueError('SHA/status')
def main(sha,out):
    clean(sha)
    out.mkdir()
    d=dict(product=sha,inputs={},cases={},status='INCOMPLETE')
    def save():(out/'decision.json').write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
    save()
    def read(rev,name):
        data=git('show',rev+':laboratorium/'+name)
        d['inputs'][rev+'/'+name]=hashlib.sha256(data).hexdigest()
        return data
    with tempfile.TemporaryDirectory() as tmp:
        base=Path(tmp)
        (base/'one').symlink_to(Path.cwd()/'one')
        def run(script,names):
            clean(sha)
            name=script.stem
            pattern='^('+'|'.join(names)+')$'
            r=sp.run(['node','--no-warnings','--test','--test-reporter=spec','--test-name-pattern='+pattern,script.name],cwd=script.parent,stdout=sp.PIPE,stderr=sp.STDOUT,timeout=90)
            (out/(name+'.log')).write_bytes(r.stdout)
            log=r.stdout.decode()
            states={k:'INCOMPLETE' for k in names}
            cases=re.findall(r'^([✔✖]) (.+?) \(',log.split('ℹ tests')[0],re.M)
            nfail=sum(a=='✖' for a,_ in cases)
            if sorted(k for _,k in cases)==sorted(names) and r.returncode==int(nfail>0) and all(f'ℹ {k} {v}\n' in log for k,v in [('tests',len(names)),('pass',len(names)-nfail),('fail',nfail),('skipped',0),('cancelled',0),('todo',0)]):
                for a,k in cases:states[k]='PASS' if a=='✔' else 'BLOCK' if log.count('AssertionError [ERR_ASSERTION]')==nfail else 'INCOMPLETE'
            obs={o['id']:o for o in (json.loads(l[4:]) for l in log.splitlines() if l.startswith('OBS '))}
            for k,v in states.items():
                key=name+'/'+k
                if name in ['outbound','inbound']:
                    if k not in obs:v='INCOMPLETE'
                    else:
                        b,a=obs[k]['before'],obs[k]['after']
                        if k=='changed' and (not b['rows'] or not a['rows'] or a['rows'][0][3]!=2530):v='INCOMPLETE'
                        elif k in ['changed','zoneShift'] and v=='PASS':
                            mismatch=a['rows'][0][4]!=b['rows'][0][4]+120000 if k=='changed' else a['rows'][0][5]!='America/New_York'
                            if mismatch:v='INCOMPLETE' if a['warn'] else 'BLOCK'
                        if k=='phantom' and (b['count']!=0 or not b['error'] or b['rows']):v='BLOCK'
                d['cases'][key]=v
            save()
        for rev,num,files in [(R27,27,['order.mjs','team.mjs','field.mjs',*[f'gps{i}.json' for i in range(4)]]),(R28,28,['poczta.mjs','sesja.mjs'])]:
            path=f'wicedyrektor/rc{num}'
            root=base/'laboratorium'/path
            root.mkdir(parents=True)
            for f in files:(root/f).write_bytes(read(rev,path+'/'+f))
            for f in (['order'] if num==27 else ['poczta','sesja']):
                script=root/(f+'.mjs')
                run(script,[re.search("test\\('([^']+)'",script.read_text())[1]])
            if num==27 and (root/'order.json').exists():
                result=(root/'order.json').read_bytes()
                (out/'marathon.json').write_bytes(result)
                rows=json.loads(result)
                assert [z['first'] for z in rows]==['watch','phone']
                d['cases']['marathon-balance']='PASS' if all(z['coach']==z['metry']==m and bool(z['http'])==(m==42195) for z,m in zip(rows,[42195,42192])) else 'BLOCK'
                d['cases']['marathon-choice']='INCOMPLETE'
        path='mobile-reliability'
        root=base/'laboratorium'/path/'v'
        root.mkdir(parents=True)
        setup=read(M,path+'/check145/sync.test.mjs').decode().split('for(const [id,mode')[0]
        setup=re.sub('const today=.*',"const today='2026-01-03'",setup)
        for f,names in [('outbound','phantom partial lost edit conflict'),('inbound','changed zoneShift year edit dualCorrect separate midnight')]:
            script=root/(f+'.mjs')
            script.write_text(setup+read(M,path+'/v/'+script.name).decode())
            run(script,names.split())
    clean(sha)
    if len(d['cases'])==17:d['status']=max(d['cases'].values(),key=['PASS','INCOMPLETE','BLOCK'].index)
    save()
    print(d['cases'])
    return {'PASS':0,'BLOCK':1,'INCOMPLETE':2}[d['status']]
if __name__=='__main__':sys.exit(main(sys.argv[1],Path(sys.argv[2]).resolve()))
