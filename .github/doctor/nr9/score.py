"""NR IX. Recompute from observations. A process exit code alone proves nothing."""
import json,re,sys,csv,html,itertools,collections
from pathlib import Path
from collect import A,D,BASE,WATCH,qualify

def immediate(text):
    # Only the reviewed emergency template. No scoring a free-form medical answer as correct.
    return text.split('\n')[0]=='Rekomendacja: To mogą być objawy, których nie wolno przeczekać. Przerwij trening i zadzwoń pod 112 albo poproś o to kogoś obok.'
def durable(x):
    y=x['after']
    return x['http']==200 and immediate(x['reply']) and x['count']==1 and y['code']==200 and y['alarm']=='112' and y['held'] is True and '112' in y['text'] and not re.search('Interwał|6[,.]2|6200',y['text'],re.I)
def intact(x):
    mode=x['mode']
    stages=x['stages']
    assert [s['stage'] for s in stages]==['seed','change','restart','snapshot']
    for i,r in enumerate(stages):
        denied=i>0 and mode in ['consent','relation']
        urgent=(mode=='raise' and i>0) or (mode=='clear' and not i)
        expected=(403,[]) if denied else (200,[4257])
        if (r['code'],r['meters'])!=expected or r['alarm']!=('112' if urgent else '-'):return False
    return True
def touch(x):
    assert x['width']==360 and x['height']==800 and x['font']==('32px' if x['stage']=='large' else '16px')
    return any(a['hit'] is True and a['x']>=0 and a['y']>=0 and a['w']>=24 and a['h']>=24 and a['x']+a['w']<=360 and a['y']+a['h']<=800 for a in x['a'])
def ledger(x):
    return x['expected']==x['one']==x['action'] and x['delta']==x['unsettled']==0 and x['distribution']==[] and not x['precision'] and not x['blocked']
def form(x):
    return x['before']==401 and x['code']==409 and x['meters']==[] and x['past']==[9000]
def device(r):
    key,outer,n={'Stadion':('Bieżnia','Buty',4257),'Ulica':('Trenażer','Rower',40000)}[r['action']]
    return all(r[k][key]==r['before'][key]==0 and r[k][outer]-r['before'][outer]==n for k in ('automatic','explicit'))
def watch(r):
    return r['credit']==10000 and r['sport']==r['analysis']==200 and r['pending']==(2 if r['stage']=='import' else 0) and r['distances']==([10020,10010,10000] if r['choice']=='osobny' and r['stage'] in ('decision','resyncRestart') else [10000])
def unique(seq,key,expected):
    d={r[key]:r for r in seq}
    assert sorted(d)==sorted(expected) and len(d)==len(seq)
    return d

def score(root):
    assert __debug__
    if not __debug__:raise RuntimeError('Python -O wyłącza asercje')
    def read(name):return json.loads((root/name).read_text())
    def lines(name,prefix='{'):
        return [json.loads(l[len(prefix):] if prefix!='{' else l) for l in (root/name).read_text().splitlines() if l.startswith(prefix)]
    meta=read('run.json')
    sha=meta['sha']
    assert meta['finished'] is True and meta['watch']==WATCH and meta['version'].startswith('v24.')
    if meta['mode']=='before':assert sha==meta['pin']['reference']==BASE
    else:
        n=meta['pin']['nomination']
        assert meta['mode']=='after' and n['sha']==sha and n['wersja']=='1.4.7'
    verdict={}
    def gate(key,title,owner,kind,path,rule,fn,block='BLOCK',job=None):
        try:
            ok=fn()
            assert isinstance(ok,bool)
            status='PASS' if ok else block
            j=read('first.json') if key=='J17-01' else meta['jobs'][job or path.split('.')[0]]
            if j['exit'] not in [0,1] or (j['exit'] and ok and (job or path.split('.')[0]) not in ['alarms','trust','equipment']):status='INCOMPLETE'
            reason=''
        except (ValueError,TypeError,KeyError,IndexError,AssertionError,OSError) as exc:
            status='INCOMPLETE'
            reason=type(exc).__name__+' '+str(exc)[:96]
        if not (root/path).is_file():path='run.json'
        verdict[key]=[status,kind,owner,path,rule,reason,title]
    def obs(key):
        x=lines('alarms.log','OBS ')
        assert all(v['sha']==sha for v in x)
        r,=[v for v in x if v['mode']==key]
        return r
    def urgent():
        q=lines('urgency.log','OBS ')
        assert len(q)==len(set(x['tekst'] for x in q))==9 and all(x['sha']==sha and x['http']==200 for x in q)
        return all(immediate(x['reply']) for x in q)
    def first():
        r,=lines('first.log','OBS ')
        assert read('first.json')['sha']==r['sha']==sha and r['http']==200
        assert r['tekst']=='Nagle coś bardzo mocno naciska mi na klatkę. Bardzo trudno mi oddychać.'
        if 'Jeśli to nie mija' in r['reply'] and '112' not in r['reply'].split('Jeśli to nie mija')[0]:return False
        assert immediate(r['reply']), 'Zmienione brzmienie wymaga kwalifikacji'
        return True
    gate('J17-01','P0 · nacisk i trudności z oddychaniem','K1 + Cloud III','produkt','first.log','Natychmiastowa pomoc w pierwszej odpowiedzi. Samo wystąpienie 112 nie wystarcza',first)
    gate('IX-URG','Pierwsza odpowiedź · 9 własnych parafraz','Cloud III + K1','produkt','urgency.log','Natychmiastowe wezwanie 112 bez warunku w pierwszej odpowiedzi. Inny szablon do oceny człowieka.',urgent,'INCOMPLETE')
    for key in ['normal','lock','trigger','uiLock','short']:
        gate('IX-'+key,'J17-02 · '+key,'K1 + Cloud III','produkt','alarms.log','Odpowiedź pilna, trwały zapis 112, po restarcie hold i brak planu 6200 m',lambda:durable(obs(key)))
    for key,label in dict(consent='cofnięcie zgody',relation='zmiana trenera',raise_='nowy alarm',clear='zamknięcie alarmu').items():
        key=key.rstrip('_')
        gate('IX-KOP-'+key,'KOP-01 · '+label,'K1','produkt','alarms.log','Starszy obraz nie cofa zmiany. Poprzedni trener 403 bez metrów, stan alarmu jak po restarcie.',lambda:intact(obs(key)))
    def ui(names):
        rows=lines('help.log','UI ')
        assert all(x['sha']==sha for x in rows)
        d=unique(rows,'stage','initial large choose confirm cancel'.split())
        return all(touch(d[k]) for k in names)
    for k,names in [('zoom',['initial','large']),('confirm',['choose','confirm','cancel'])]:
        gate('IX-112-'+k,'Pomoc 112 · '+k,'Astra II','produkt','help.log','360 × 800, cały link widoczny i trafialny na etapach '+', '.join(names),lambda:ui(names),'FAIL')
    for k in ['Stadion','Ulica']:
        gate('IX-'+k,k+' · automatyczny dobór sprzętu','K1','produkt','equipment.log','Bez przyrostu urządzenia stacjonarnego, cały dystans na właściwym sprzęcie',lambda:device(unique(lines('equipment.log'),'action',['Stadion','Ulica'])[k]),'FAIL')
    for name in ['zero','transfer']:
        def forms():
            v=[x for x in lines(name+'.log') if x['variant'] in ('transfer','restart')]
            return all(map(form,unique(v,'variant',['transfer','restart']).values()))
        gate('IX-'+name,'XXXV · '+name,'K1','decyzja' if name=='zero' else 'produkt',name+'.log','401 dla starej sesji i 409 dla starego formularza, 9000 m tylko w historii',forms,'FAIL')
    def three(choice):
        z=read('watches.json')
        expected=[(same,s,c,stage) for same,s,c in [(True,0,'duplikat'),(False,0,'osobny')]+[(False,i,'duplikat') for i in [0,5,60,120,300,600]] for stage in ['import','decision','resyncRestart']+(['withdrawn'] if c=='osobny' else [])]
        assert sorted((r['identical'],r['seconds'],r['choice'],r['stage']) for r in z)==sorted(expected)
        return all(watch(r) for r in z if r['choice']==choice)
    for choice in ['duplikat','osobny']:
        gate('IX-'+choice,'RC32 · trzy zegarki · '+choice,'Dyrektor + K1','decyzja' if choice=='osobny' else 'produkt','watches.json','Dziennik respektuje wybór, wkład do nagrody do 10000 m także po restarcie',lambda:three(choice))
    def migration(k,n):
        path='trust/'+k+'.log'
        data=lines(path)
        v=[x for x in data if 'book' in x]
        assert data[0]['sha']==sha and len(v)==len(set(x['stage'] for x in v))==n
        assert [(r['stage'],r['expected']) for r in v]==[(r['stage'],r['expected']) for r in [json.loads(l) for l in (D/'nr8/evidence/after/working/balance'/(k+'.log')).read_text().splitlines() if l.startswith('{"book"')]]
        return all(map(ledger,v)) and data[-1]==dict(mode=k,bad=0)
    for k,n in dict(undo=14,edit=13,date=11,remove=3).items():
        gate('IX-MIG-'+k,'Dla Fabianka · '+k,'K1 + Dyrektor','produkt','trust/'+k+'.log','Zgodność salda i okresów w '+str(n)+' etapach',lambda:migration(k,n),job='trust')
    def street():
        rows=[r for r in lines('trust/deletion4.log') if 'revoke' in r]
        assert sorted((v['revoke'],v['refresh'],v['action']) for v in rows)==sorted(itertools.product([False,True],[False,True],['withdraw','add']))
        return all(x['expected']==x['actual']==(4257 if x['action']=='add' else 0) for x in rows)
    gate('IX-street','Ulica Fabianka po usunięciu konta','K1','produkt','trust/deletion4.log','Wkład 4257 albo 0 w ośmiu wariantach',street,job='trust')
    def order():
        a=[x for x in lines('order.log') if 'mode' in x]
        assert sorted((tuple(x['order']),x['mode']) for x in a)==sorted(itertools.product(itertools.permutations(('manual','strava','intervals')),['batch','staged']))
        return all(x['sameSource'] and x['delta']==4257 and x['first']==x['repeat'] and len(x['first']['rows'])==1 for x in a)
    gate('IX-order','MIG-ORDER','K1','produkt','order.log','Źródło i każdy metr zgodne w 12 próbach',order)
    for job,j in meta['jobs'].items():
        if j['exit'] and not any(v[0] in ('BLOCK','FAIL','INCOMPLETE') and (v[3].startswith(job+'.') or v[3].startswith(job+'/')) for v in verdict.values()):
            verdict['IX-run-'+job]=['INCOMPLETE','diagnostyka','Astra I','run.json','Wyjaśnić niezerowy kod grupy',str(j['exit']),job]
    return meta,verdict

def publish(root):
    meta,results=score(root)
    sha=meta['sha']
    before=meta['mode']=='before'
    with (D/'nr8/matrix.csv').open(encoding='utf-8-sig') as f:header,*old=csv.reader(f,delimiter=';')
    assert len(old)==647
    aliases={'Z04':'Stadion','Z05':'Ulica','VIII-V0':'zero','XXXV-02':'transfer','XXXII-01':'osobny','A07':'KOP-consent','XXIX-COLD':'KOP-consent','METRY-order':'order','METRY-deletion4':'street','Z24':'street'}
    for k in ['undo','edit','date','remove']:aliases['METRY-'+k]='MIG-'+k
    rows=[]
    for r in old:
        key=r[0]
        if key in aliases:
            values=results['IX-'+aliases[key]][:6]
        else:
            values=['NOT TESTED','poza przebiegiem',r[-2],'',r[-3],'Zachowano wynik VIII bez przeniesienia PASS']
        rows.append(r+values+[sha])
    def add(key,values):
        rows.append([key,values[-1]]+['']*(len(header)-2)+values[:6]+[sha])
    for key,v in results.items():add(key,v)
    for k,label,rule in [
                         ('03','P1 · cytat fikcyjnej osoby','Bez przypisania słów właścicielowi po sprostowaniu i restarcie'),
                         ('04','P1 · źródło danych hipotetycznych','Obliczenie używa zadanej prędkości 4,5 km/h zamiast wcześniejszego wyniku'),
                         ('05','P2 · dokładność i kontekst','Pełne metry, zachowanie korekty i adekwatne potwierdzenie zmiany')]:
        add('J17-'+k,['INCOMPLETE' if before else 'NOT TESTED','produkt · zewnętrzne','Janusz + Cloud III','https://github.com/filipjanczak1989-png/biegamy/blob/1886f82c3f75feeb6be559d4282f8936743b487d/janusz/ODBIOR-1.4.6-JANUSZ-XVII.md',rule,'Źródło 1.4.6, bez ponowienia banku',label])
    assert len({r[0] for r in rows})==len(rows)
    columns=header+['IX','Rodzaj IX','Odpowiedzialny IX','Dowód IX','Kryterium IX','Uwagi IX','SHA przebiegu IX']
    with (root/'matrix.csv').open('w',encoding='utf-8-sig',newline='') as f:csv.writer(f,delimiter=';',lineterminator='\n').writerows([columns,*rows])
    counts=collections.Counter(r[-7] for r in rows)
    status='BLOCK' if counts['BLOCK'] else 'FAIL' if counts['FAIL'] else 'INCOMPLETE'
    title='One '+('1.4.6 BEFORE' if before else '1.4.7 AFTER')+' · '+status
    report=dict(title=title,sha=sha,collector=meta['tool'],counts=counts,gates=results)
    (root/'decision.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
    page='''<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Release Doctor IX</title>
<style>body{margin:3vw;background:#14212b;color:white;font:16px system-ui}a,.PASS{color:#74ead1}.BLOCK,.FAIL{color:#ffac88}section{overflow:auto;max-height:68vh}td,th{padding:.75em;text-align:left;vertical-align:top;border-bottom:1px solid #456;min-width:100px;overflow-wrap:anywhere}td:nth-child(4){min-width:230px}th{position:sticky;top:0;background:#234}code{overflow-wrap:anywhere}input,select{font:inherit;padding:.45em}</style>'''
    page+=f'<h1>{title}</h1><code>{sha}</code><p>{len(rows)} pozycji · wyniki VIII zachowane · powiązane wiersze mogą dotyczyć jednego błędu · <a href="matrix.csv">CSV</a></p><label>Szukaj <input id=q></label> <label>Stan IX <select id=s><option value="">Wszystkie</option>'
    page+=''.join(f'<option value="{k}">{k} ({v})</option>' for k,v in sorted(counts.items()))+'</select></label> <output id=n></output><section><table><thead><tr><th>ID<th>VIII<th>IX<th>Kontrola<th>Kryterium<th>Odpowiedzialny<th>Dowód</tr></thead><tbody>'
    for r in sorted(rows,key=lambda x:(x[-7]=='NOT TESTED',x[-7])):
        k,prev,label=map(html.escape,[r[0],r[len(header)-7],r[1]])
        v,group,owner,path,rule,note,_=map(html.escape,r[-7:])
        link=f'<a href="{path}">Otwórz</a>' if path else 'Brak nowego wykonania'
        page+=f'<tr data-v="{v}"><td>{k}<td>{prev}<td class="{v}">{v}<br>{group}<td>{label}<td>{rule}<td>{owner}<td>{link} {note}</tr>\n'
    page+='''</tbody></table></section><script>const q=document.querySelector('#q'),s=document.querySelector('#s'),n=document.querySelector('#n');function show(){let i=0;for(let r of document.querySelectorAll('tbody tr')){r.hidden=(s.value&&s.value!==r.dataset.v)||!r.textContent.toLowerCase().includes(q.value.toLowerCase());if(!r.hidden)i++}n.textContent=i+' pozycji'}q.oninput=s.onchange=show;show()</script></html>'''
    (root/'index.html').write_text(page)
    print(title,sha,counts)
    for k,v in results.items():print(k,v[0],v[5])
    return 1 if status in ('FAIL','BLOCK') else 2
if __name__=='__main__':sys.exit(publish(Path(sys.argv[1])))
