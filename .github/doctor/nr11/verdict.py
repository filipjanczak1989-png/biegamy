"""Semantic checks beyond the process exit code. Missing observations cannot pass."""
import re,json,sys
from pathlib import Path
N=dict(zip('loop safety clock niezalezne-one kop01-kopia swiadek-planow los-medalu odznaki-okresowe heritage-akcje migracja-licznik beta-jeden-plan heritage-most ulica sprzet zasady-pomiaru korekta-importu alarm-trwaly zmiany-zrodla heritage-universe'.split(),[1,1,2,16,7,5,4,10,4,5,3,7,10,1,6,3,11,9,9],strict=True))
def semantic(k,s):
    data=[json.loads(l) for l in s.splitlines() if l.startswith('{')]
    if k=='clock':
        counts=[(r['kind'],r['counts']) for r in data if 'kind' in r]
        attempts=[(r['j'],r['status'],r['metres']) for r in data if 'j' in r]
        return (data[0]=={'warsaw':['02:10']*2} and counts==[(kind,{result:500}) for kind,result in zip('same dst shift2 shift3 edge outside phone separate'.split(),['ten sam']+['moze']*4+['inny']*3)] and attempts==[(0,200,[12000]),(1,409,[12000])]*2 and [(r['wybor'],r['afterFiveRetries']) for r in data if 'wybor' in r]==[('duplikat',[12000]),('osobny',[12000]*2)])
    if k=='loop':
        return len(data)==6 and all(r['round']==i and r['runs']==15 and r['metres']==115020 and r['badges']==data[0]['badges']>=5 and {'journal','sport','badge','badgeDrift'}<=r['issues'].keys() and not any(r['issues'].values()) and (i==0 or (r['index']==[2,1,0,1,0][i-1] and r['before']==[15,10,5,10,5][i-1] and r['refilled']==15-r['before'] and [r[q] for q in ['oldDenied','newAllowed','plans','confirmed','fitRepeat']]==[2,1,3,5,3] and r['fitHTTP']=={'200':3,'403':1,'404':1})) for i,r in enumerate(data))
    if k=='safety':return data==[dict(d=d,active=d<30,closed=False) for d in (1,10,20,29,30)]
    if k=='ui':return all(v in s for v in ['zgłoszenie wstrzymuje treningi od razu','drugi telefon może je świadomie wyjaśnić','po powrocie serwera zgłoszenie samo dociera','żaden ekran nie zapytał o Wiesława','Wszystkie próby czyste: 1']) and 'BŁĄD' not in s
    if k=='coverage':return [r['id'] for r in data]==[f'{i:02}' for i in range(1,31)] and all(r['match'] for r in data)
    if k=='journal':return all(v in s for v in ['RETURN OK','Wykorzystanie, bez płatności','2026-12-29;bieg;;5,427;36;;6:38;czas całkowity;reczny','[[5427, 2160]]'])
    if k=='paths':return len(data)==len({(r['actor'],r['target']) for r in data})==19 and {r['target'] for r in data if r['status']!='PASS'} <= {'Wykorzystanie pakietu'} and all(r['status']=='PASS' and r['prior']==r['return'] and r['new']!=r['prior'] for r in data if r['target']!='Wykorzystanie pakietu')
    return True
def evaluate(out,sha):
    m=json.loads((out/'run.json').read_text())
    assert __debug__ and sha==m['sha'] and re.fullmatch('[a-f0-9]{40}',sha)
    results={}
    for k in [*N,'ui','paths','journal','coverage','undo','edit','date','remove']:
        state='INCOMPLETE'
        try:
            s=(out/(k+'.log')).read_text()
            code=m['runs'][k]['exit']
            nums={name:int(v) for name,v in re.findall(r'^ℹ (\w+) (\d+)$',s,re.M)}
            if k in ('undo','edit','date','remove'):
                seq=[json.loads(l) for l in s.splitlines() if l.startswith('{')]
                assert seq[0]==dict(sha=sha,mode=k)
                end=seq[-1]
                by={r['stage']:r for r in seq if 'book' in r}
                expected={'undo':{'wylacz1':4257,'wylacz2':4257,'round3-1':12771,'round3-2':12771,'round1-1':4257,'round1-2':4257},'edit':{'dystans-alignment':5021,'przywroc-alignment':5021}}.get(k)
                if end.get('mode')==k and code==int(end['bad']>0):
                    if expected:
                        def equal(r,v):
                            return r['expected']==r['one']==r['action']==v and r['delta']==0 and not r['distribution']
                        state='PASS' if all(equal(by[x],v) for x,v in expected.items()) else 'BLOCK'
                        if k=='edit':
                            results['withdraw']='PASS' if equal(by['wycofaj-alignment'],0) else 'BLOCK'
                    elif len(by)>1:state='INCOMPLETE' if end['bad'] else 'PASS'
            elif nums.get('fail',0):state='FAIL'
            elif code==0 and (k not in N or (nums.get('tests',0)>=N[k] and nums.get('pass')==nums['tests'] and all(nums.get(c)==0 for c in ('skipped','fail','cancelled','todo')) and s.count('ℹ tests ')==1)):
                if k=='paths' and any(json.loads(l)['sha']!=sha for l in s.splitlines()):raise ValueError()
                state='PASS' if semantic(k,s) else ('INCOMPLETE' if k=='paths' else 'BLOCK')
        except (KeyError,IndexError,ValueError,TypeError,OSError):pass
        results[k]=state
    if results['journal']!='PASS' and results['paths']=='PASS':results['paths']='INCOMPLETE'
    results['history-after-copy']='INCOMPLETE' if results['loop']=='PASS' else results['loop']
    status='BLOCK' if {'FAIL','BLOCK'}&set(results.values()) else 'INCOMPLETE'
    doc=dict(product=sha,result=status,checks=results)
    (out/'decision.json').write_text(json.dumps(doc,indent=2))
    print(doc)
    return 1 if status=='BLOCK' else 2
if __name__=='__main__':sys.exit(evaluate(Path(sys.argv[1]),sys.argv[2]))
