"""Append current observations without overwriting any earlier column."""
from oracle import *
import csv,html
from collections import Counter
from after6 import iv
def build(e,sha):
    def read(name):return json.loads((e/name).read_text())
    def log(name):return (e/name).read_text()
    def suite(name,n):
        return iv.run.suite(n,log(name),0)=='PASS'
    run=read('working/decision.json')
    rc=read('rc/run.json')
    assert __debug__ and run['product']==rc['product']==sha and run['status'] in ['BLOCK','PASS','INCOMPLETE']
    jobs=run['jobs']
    assert rc['sources']=={'laboratorium/wicedyrektor/rc'+str(i):next(l.split()[0] for l in (A/'evidence/refs').read_text().splitlines() if l.endswith('/rc'+str(i))) for i in range(29,35)}
    with (A.parent/'nr6/evidence/matrix.csv').open(encoding='utf-8-sig') as f:header,*old=csv.reader(f,delimiter=';')
    d={r[0]:r for r in old}
    assert len(d)==596
    now={}
    def add(key,v,test,path,rule='',owner='K1',priority='',title=None):
        assert key not in now and (e/path).exists() and v in ['PASS','BLOCK','INCOMPLETE']
        if key not in d:
            assert title
            d[key]=[key,title]+['']*(len(header)-2)
        row=d[key]
        now[key]=[v,sha,test,path,rule or row[19] or row[1],owner,priority]
    def gate(key,ok,test,path,rule,priority='P1',owner='K1',title=None):
        add(key,'PASS' if ok else 'BLOCK',test,path,rule,owner,priority,title or rule)
    for k,t in [('life',['SHARED','RECOVER','LIFE']),('faults',['FULL','BUSY']),('tabs',['TABS']),('team',['TEAM-51']),('edges',['VI-TZ','VI-STALE','VI-DEPART'])]:
        for id in t:
            path='working/'+k+'.log'
            add(id,jobs.get(k+'/suite','INCOMPLETE') if '✔ '+id+' ' in log(path) else 'INCOMPLETE',k+'.mjs',path)
    for k in ['COLD-LIST','COLD-PAIN','COLD-SCOPE']:
        add(k,'PASS' if suite('cold.log',3) and '✔ '+k+' ' in log('cold.log') else 'INCOMPLETE','nr146/cold.mjs','cold.log')
    for k,id in [('coach','V-coach'),('integrity','V-cold'),('mail','V-mail'),('midnight','V-refresh'),('order','METRY-order')]:
        add(id,jobs.get(dict(coach='coach/suite',integrity='integrity/suite',order='order/agreement').get(k,k),'INCOMPLETE'),'nr6/after6.py '+k,'working/'+k+'.log',priority='P1' if k=='order' else '')
    for k in ['undo','edit','date','remove','deletion4','sport8','compare8','counters6']:
        add(('METRY-' if k in ['undo','edit','date','remove','deletion4'] else 'V-')+k,jobs.get('trust/'+k,'INCOMPLETE'),'trust8.mjs '+k,'working/balance/'+k+'.log','Zgodność metrów, okresów i źródeł według osobnej księgi',priority='P0 migracja' if k=='undo' else 'P1' if k in ['edit','date','remove'] else '',title=k)
    small=log('working/small.log')
    for key,signature in [('V-clock','1800000 401'),('V-transfer','✔ Ten sam bieg przed zgodą'),('V-year',"date: '2027-01-01'"),('V-session','✔ RC25')]:
        add(key,'PASS' if jobs.get('small')=='PASS' and signature in small else 'INCOMPLETE','nr5/small.py','working/small.log')
    add('V-plan',jobs.get('coach/suite','INCOMPLETE'),'rc15-wykonanie.test.mjs','working/coach.log')
    data=fixture(e)
    issues=set()
    for i in range(1,4):
        name='restart-'+str(i)+'.log'
        assert suite(name,8)
        x=lines(e/name)
        assert len(x)==16 and all(z['sha']==sha for z in x)
        issues.update(detect(dict(data,cross=x),sha))
    add('VII-CROSS','BLOCK' if issues-{'XXXIV-01','XXXIV-02','XXXIV-03','receipt','rollback','ack','remote','warning'} else 'PASS','coherence.mjs ×3','restart-1.log','Dziennik 4257 m /1299 s, właściciel, trener, plan i stan ochrony zgodne przed i po restarcie',title='Spójność historii i sesji na syntetycznych kontach')
    for key,v in jobs.items():
        if key.startswith(('drafts/','focus/')):
            g,k=key.split('/')
            id='V-'+('focus-' if g=='focus' else '')+k.replace('notice-run','alert')
            f='working/focus.log' if g=='focus' else 'working/ui/'+k.replace('notice-run-','run-')+'.json'
            if k.startswith('notice-run'):
                tab=read(f)['tabs'][0]
                v='PASS' if not tab['before'] and ['porownaj',401] in tab['requests'] and 'Nie zapisano tego biegu.' in tab['message'] and tab['after']==[[5427,2160]] else 'INCOMPLETE'
            if k.endswith('-loss'):
                proof=read(f)
                expected={'run-loss':[[5427,2160]],'message-loss':['Próba NR5 tempo'],'pain-loss':['Próba NR5 schody'],'plan-loss':['Próba NR5 plan']}[k]
                if proof['sha']!=sha or proof['id']!=k or proof['overlay'] or proof['write']!=200 or proof['before']!=expected or proof['after']!=expected:v='BLOCK'
            add(id,v,'nr5/'+('typing_probe.py' if g=='focus' else 'ui.py')+' '+k,f,owner='Astra II + K1')
    for k in ['VI-revoke','VI-depart','VI-retro']:
        r,=[r for r in map(json.loads,log('recipient.log').splitlines()) if r['case']==k[3:]]
        assert r['sha']==sha and r['overlay'] is False
        add(k,r['status'],'recipient.py','recipient.log',owner='Astra II + K1')
    sync=read('three/decision.json')
    assert sync['product']==sha and sync['inputs']==read('working/rc/decision.json')['inputs']
    for i in range(1,18):
        id=f'VI-M{i:02}'
        k=d[id][1]
        v=jobs.get('micro/'+k,'INCOMPLETE')
        f='working/rc/decision.json'
        if k.startswith('outbound/') or i in [11,12]:
            side=k.split('/')[0]
            f='three/'+side+'.log'
            n=5 if side=='outbound' else 7
            v='INCOMPLETE' if not suite(f,n) else 'BLOCK' if issues&({'ack','remote','out-set'} if n==5 else {'warning','in-set'}) else 'PASS'
        add(id,v,'three.py '+k,f,'Osobno potwierdzone, wysłane i wymagające decyzji, bez nadpisania obcej treści' if i in range(6,11) else 'Zachowanie startu z ostrzeżeniem „inny start”' if i in (11,12) else '')
    for id,row in d.items():
        if id.startswith('VI-UI'):
            add(id,jobs.get('returns/'+row[1],'INCOMPLETE'),'nr6/menu.py + returns.py','working/decision.json',owner='Astra II')
    for k in ['VI-RACE','VI-ACK']:
        add(k,'PASS' if suite('rc/devices.log',2) else 'INCOMPLETE','rc29/devices.mjs','rc/devices.log')
    for f,n in [('checks',9),('cases',10),('edge',3),('roles',1),('powrot',2),('zegarek',5)]:
        assert not rc['exit'][f] and suite('rc/'+f+'.log',n)
    add('XXIX-01','INCOMPLETE','rc29/requests.csv + nr6/references.py','working/sources.json','Uzgodnić budżet p95 dla bólu. Przeliczenie starej fali bez ponowienia obciążenia','K1','P2')
    now['XXIX-01'][1]='6a4315e289ae2a9e2dde44dfd549f31049bbfd1f'
    add('XXX-01','INCOMPLETE','rc30/offline.py','rc/offline.log','Przed zmianą telefonu wskazać lokalny szkic i możliwość ponownego pobrania planu','Astra II','P3','Kopia lokalna po zmianie urządzenia')
    assert not rc['exit']['offline'] and "new ['Brak', False]" in log('rc/offline.log') and "old ['7.31', True]" in log('rc/offline.log')
    gate('XXXI-roles','player view 403' in log('rc/roles.log'),'rc31/roles.mjs','rc/roles.log','Rozdzielić role i respektować cofnięcie zgody')
    checks=read('rc/checks.json')
    separate=[x for x in checks if x['choice']=='osobny']
    assert [r['stage'] for r in separate]==['import','decision','resyncRestart','withdrawn']
    gate('XXXII-01',all(r['credit']==10000 for r in separate),'rc32/checks.mjs','rc/checks.json','Wynik do nagrody za jeden wysiłek co najwyżej 10000 m bez niezależnej akceptacji','P1 rywalizacja','K1 + Dyrektor')
    gate('VII-WITHDRAW',separate[-1]['credit']==10000 and separate[-1]['badges']==separate[0]['badges'] and all(x['credit']==10000 for x in checks if x['choice']=='duplikat'),'rc32/checks.mjs','rc/checks.json','Cofnięcie przywraca 10000 m i zestaw warunków odznak')
    cases=read('rc/cases.json')
    gate('XXXIII-01',all(cases[k]['status']==[200,409] or bool(cases[k]['conflicts']) for k in ['restFirst','runFirst']),'rc33/cases.mjs','rc/cases.json','Dzień wolny i bieg różnych autorów wymagają sygnału konfliktu lub odmowy')
    gate('VII-AUTHOR',all(cases[k]['status']==[200,409] for k in ['coachOnly','athleteOnly']),'rc33/cases.mjs','rc/cases.json','Konflikt jednego autora kończy się odmową 409')
    add('XXXIII-02','INCOMPLETE','rc33/cases.mjs + coherence.mjs','rc/cases.json','Przed zatwierdzeniem trener widzi świeży sygnał bez treści rozmowy','K1 + Astra II','P1','Ból przed, w trakcie i po zapisie planu. Brak oceny ostrzeżenia UI')
    add('VII-MATCH','PASS','rc33/edge.mjs','rc/edge.log','Jeden bieg rozlicza jedną jednostkę także po restarcie',title='Dwie jednostki po 5 km, jeden wynik')
    for id,rule in [('XXXIV-01','Wstrzymać nowe wysyłki podczas 112 także po restarcie'),('XXXIV-02','Przy 112 odróżnić historyczny wpis od planu dostępnego do wykonania'),('XXXIV-03','Uwzględnić trwający silny ból w odprawie lub komentarzu bez utożsamiania go z alarmem 112')]:
        gate(id,id not in issues,'coherence.mjs ×3 + rc34/zegarek.mjs','restart-1.log',rule,'P0' if id.endswith('01') else 'P1','K1 + zespół ochrony')
    raw=lambda name:[json.loads(l) for l in log(name).splitlines() if l.startswith('{')]
    p=raw('rc/powrot.log')
    gate('VII-TRANSFER',p[1]['sesjaPoZmianie']==401 and p[2]['stary']==403 and p[2]['alarm']==p[3]['poZdaniu']=='112' and p[4]['poPotwierdzeniu']=='-','rc34/powrot.mjs','rc/powrot.log','Transfer i sama deklaracja nie zdejmują ochrony, wymagana decyzja właściciela')
    add('VII-TTL','INCOMPLETE','rc34/powrot.mjs','rc/powrot.log','Uzgodnić ochronę po 30 dobach. Upływ czasu nie potwierdza zdrowia','Dyrektor + K1','P1','Wygaśnięcie alarmu bez decyzji')
    for key in [id for id in d if id.startswith('UP-')]:
        previous=key[3:]
        obs=[r for r in lines(e/'restore.log') if r['old']==previous]
        assert [x['label'] for x in obs]==['seed','upgrade','restart','rollback','retry'] and all(x['sha']==sha for x in obs)
        s=obs[0]['result']
        ok=all(x['result']==s for x in obs) and s['history']==s['coach'] and len(s['history'])==1 and s['history'][0][1:]==[4257,1299] and s['credit']==4257 and s['pain']==s['other']==403
        if previous==BASE145:ok=ok and str(s['alarm']).startswith('112-')
        gate(key,ok and jobs.get('migration/suite')=='PASS' and suite('restore.log',11),'restore.mjs + nr5/transition.mjs','restore.log','Własny wpis, dostęp trenera, odmowy, 4257 m, alarm o ile był w bazie')
    gate('VII-INPLACE',suite('inplace.log',1) and not issues&{'rollback','roll-set'},'inplace.mjs','inplace.log','Na tych samych bazach 8515 m, odmowa 403, ten sam alarm i historia')
    cp=raw('copy2.log')
    assert [x['label'] for x in cp]==['seed','revoke','restart','restored'] and [x['status'] for x in cp[:3]]==[200,403,403]
    gate('XXIX-COLD',cp[-1]['status']==403 and not cp[-1]['seen'],'cold-copy.mjs','copy2.log','KOP-01 · po odtworzeniu nadal odmowa dostępu','P1 odtworzenie')
    add('VII-CONTRACT','PASS' if suite('contract.log',55) else 'INCOMPLETE','node --test one/alarm-trwaly.test.mjs one/plan-na-zegarek.test.mjs','contract.log','55 prób bez błędów i pominięć',title='Regresja produktowa. Nie obejmuje spójności modułów')
    add('VII-INTERVALS','PASS' if suite('intervals.log',24) else 'INCOMPLETE','node --test one/convergence-intervals.test.mjs','intervals.log','24 próby bez pominięć',title='Import Intervals')
    hand=raw('transfer.log')
    assert log('transfer.log').startswith(sha+' 4aedb260e921fa0f023cb898ec5a6e6d6fd9bc65') and len(hand)==7
    day,=[r for r in hand if r['variant']=='wolne']
    assert day['before']['calendar']==[['Dzień wolny',None]]
    gate('XXXV-01',all(day[k]['calendar']==day['before']['calendar'] for k in ('after','restart')),'transfer.py · rc35/konflikt.mjs','transfer.log','Nie zastępować dnia wolnego dawnymi interwałami bez świadomej decyzji')
    form={r['variant']:r for r in hand if 'code' in r}
    assert set(form)=={'same','transfer','restart'}
    gate('VII-OLD',form['same']['code']==409 and form['same']['meters']==[9000] and all(form[k]['before']==401 for k in ('transfer','restart')),'transfer.py · old.mjs','transfer.log','Odrzucić stare sesje i spóźnioną zmianę bez transferu')
    gate('XXXV-02',all(form[k]['code']==409 and 12000 not in form[k]['meters'] for k in ('transfer','restart')),'transfer.py · old.mjs','transfer.log','Odrzucić wersję formularza z poprzedniego okresu współpracy po ponownym logowaniu')
    assert not issues&{'coverage','SHA','out-set','in-set','roll-set'}
    return header,d,now
BASE145='9ed3b0cbcf952614b4c6026b0c611b89d56666ab'
def publish(e,sha):
    header,d,now=build(e,sha)
    cols=header+['NR VII','SHA VII lub źródło','Reprodukcja VII','Dowód VII','Oczekiwane VII','Właściciel VII','Priorytet VII']
    rows=[row+now.get(k,['NOT TESTED']+['']*6) for k,row in d.items()]
    assert all(len(r)==len(cols) for r in rows)
    with (e/'matrix.csv').open('w',encoding='utf-8-sig') as f:
        csv.writer(f,delimiter=';',lineterminator='\n').writerows([cols,*rows])
    counts=Counter(r[-7] for r in rows)
    status='BLOCK' if counts['BLOCK'] else 'INCOMPLETE'
    print(sha,status,dict(counts))
    h=html.escape
    page="""<!doctype html><html lang="pl"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Release Doctor VII</title>
<style>body{background:#121923;color:#fafafa;font:16px system-ui;margin:3vw}input,select{font:inherit;padding:.5em;max-width:85%}a,.PASS{color:#7ee9cc}.BLOCK{color:#ff947a}.INCOMPLETE{color:#ffcf74}td,th{padding:.65em;vertical-align:top;border-bottom:1px solid #536274;text-align:left}th{position:sticky;top:0;background:#213249}div{overflow:auto;max-height:68vh}small{overflow-wrap:anywhere}table{border-collapse:collapse;font-size:.88rem}</style>"""
    page+=f'<h1>One · NR VII · {status}</h1><small>{sha}</small><p>Laboratorium · {len(rows)} kontroli · '+ ' · '.join(f'{v} {k}' for k,v in counts.items())+'</p>'
    page+='<p>70 pozycji dotyczy wejścia w ekran. XXIX-01 to odczyt starego przebiegu. <a href="matrix.csv">CSV z historią</a></p><label>Szukaj <input id=q type=search></label> <label>Wynik <select id=s><option value="">Wszystko</option><option selected>BLOCK</option><option>PASS</option><option>INCOMPLETE</option><option>NOT TESTED</option></select></label> <output id=n></output><div><table><thead><tr><th>ID<th>Kontrola<th>VII<th>VI<th>Właściciel<th>Próba<th>Oczekiwane<th>Dowód</tr></thead><tbody>'
    for row in rows:
        k,title,prev=map(h,[row[0],row[1],row[13]])
        v,_,test,path,rule,owner,rank=map(h,row[-7:])
        link=f'<a href="{path}">{path}</a>' if path else 'archiwum CSV'
        page+=f'<tr data-v="{v}"><td>{k}<td>{title}<td class="{v}">{v}<br>{rank}<td>{prev}<td>{owner}<td>{test}<td>{rule}<td>{link}</tr>\n'
    page+='''</tbody></table></div><script>
const q=document.querySelector('#q'),s=document.querySelector('#s'),n=document.querySelector('#n')
function show(){let count=0;for(const row of document.querySelectorAll('tbody tr')){row.hidden=!!((s.value&&s.value!==row.dataset.v)||!row.textContent.toLowerCase().includes(q.value.toLowerCase()));if(!row.hidden)count++}n.textContent=count+' kontroli'}
q.oninput=s.onchange=show;show()</script></html>'''
    (e/'index.html').write_text(page)
    return 1 if status=='BLOCK' else 2
if __name__=='__main__':sys.exit(publish(Path(sys.argv[1]),sys.argv[2]))
