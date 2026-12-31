"""Recompute X. Never use an inherited colour as an observation."""
import sys,json,re,ast,collections,html,hashlib
from inventory import *
A=Path(__file__).resolve().parent
D=A.parent
sys.path.insert(0,str(D/'nr6'))
from navigation import navigation
def read(p):return json.loads(p.read_text())
def csvin(p):
    with p.open(encoding='utf-8-sig') as f:return list(csv.reader(f,delimiter=';'))
def summary(t):
    nums={k:int(n) for k,n in re.findall(r'^ℹ (\w+) (\d+)$',t,re.M)}
    return nums if nums.get('tests') and all(k in nums for k in ('pass','fail','cancelled','skipped','todo')) else {}
def status(t,title):
    matches=re.findall(r'^\s*([✔✖]) '+re.escape(title)+r' \([\d.]+ms\)$',t.split('ℹ tests')[0],re.M)
    return {'✔':'PASS','✖':'FAIL'}.get(''.join(matches),'INCOMPLETE')
def build(out):
    meta=read(out/'run.json')
    sha=meta['product']
    assert __debug__ and sha==git('rev-parse','HEAD') and not git('status','--porcelain') and meta["finished"]
    assert sha==meta['pin']['nomination']['sha']
    def log(path):return (out/path).read_text() if (out/path).is_file() else ''
    def objects(path):return [json.loads(l) for l in log(path).splitlines() if l.startswith('{"')]
    h,*old=csvin(D/'nr9/before/matrix.csv')
    rows={r[0]:r for r in old}
    assert len(rows)==len(old)==675 and sum(r[36]=='NOT TESTED' for r in old)==633
    obs={}
    def put(k,s,path,scope):
        assert k in rows and k not in obs and s in ['PASS','FAIL','INCOMPLETE','BLOCK','NOT TESTED','NOT APPLICABLE']
        assert (out/path).is_file()
        obs[k]=(s,path,scope)
    ix=out/'ix'
    if (ix/'decision.json').exists():
        assert read(ix/'decision.json')['sha']==read(ix/'run.json')['sha']==sha and read(ix/'run.json')['finished']
        for r in csvin(ix/'matrix.csv')[1:]:
            if r[36]!='NOT TESTED' and r[39] and not r[39].startswith('https:'):
                assert r[42]==sha
                put(r[0],r[36],'ix/'+r[39],r[37]+' · '+r[40])
    bundles={}
    for file in ('node','sub','alarm','sport','privacy','life','tabs','faults','edges','cold','scale'):
        t=log(file+'.log')
        bundles[file]=summary(t)
        if not bundles[file]:continue
        for k,r in rows.items():
            label=r[1] if file=='node' and k.split('-')[0] in ('RESTORE','MORE','ACCOUNT','MIGRATION') else 'KEEP' if k=='WIE-11' and file=='alarm' else k
            if k not in obs and ('✔ '+label+' (' in t or '✖ '+label+' (' in t):
                put(k,status(t,label),file+'.log','Test automatyczny · '+label)
    if (out/'team/report.json').exists():
        a=read(out/'team/report.json')
        if a['product']==sha and not any(a['failed'].values()):
            for line in log('team.log').splitlines():
                for k,v in ast.literal_eval(line).items():
                    if k in rows and k not in obs and not k.startswith('RC15'):put(k,v,'team/report.json','Syntetyczny zespół RC XIX')
    if '✔' in log('small.log') and meta['targeted'].get('small')==0:
        for k,sig in [('V-clock','1800000 401'),('V-transfer','✔ Ten sam bieg przed zgodą'),('V-year',"date: '2027-01-01'"),('V-session','✔ RC25')]:
            if sig in log('small.log'):put(k,'PASS','small.log',sig)
    for r in objects('typing_probe.log'):
        assert r['sha']==sha and not r['overlay']
        put('V-focus-'+r['kind'],r['status'],'typing_probe.log','Tekst podczas cofnięcia uprawnień')
    for p in (out/'ui').glob('*.json'):
        r=read(p)
        assert r['sha']==sha and not r['overlay'] and p.stem==r['id']
        put('V-'+p.stem,r['status'],'ui/'+p.name,'Chromium · próba szkicu')
        if p.stem in ('run-expire','run-revoke') and r['tabs']:
            tab=r['tabs'][0]
            ok=tab.get('before')==[] and ['porownaj',401] in tab['requests'] and 'Nie zapisano tego biegu.' in tab['message'] and tab['after']==[[5427,2160]]
            put('V-alert-'+p.stem[4:],'PASS' if ok else 'INCOMPLETE','ui/'+p.name,'401 i komunikat odmowy, jeden bieg po odzyskaniu')
    nav={}
    try:nav=navigation(sha,out/'navigation',out/'returns.log')
    except (ValueError,AssertionError,KeyError,OSError) as exc:print('Brak pełnego dowodu menu',repr(exc))
    for k,r in rows.items():
        if k.startswith('VI-UI') and r[1] in nav:
            user,title=r[1].split(' · ',1)
            path='navigation/'+user+'.json'
            data=read(out/path)
            step=data['paths'][title]
            s=nav[r[1]]
            if step.get('page')==data['h'] and title not in ('Tydzień','Pulpit','Konto ania','Konto ela','Wykorzystanie pakietu'):s='INCOMPLETE'
            put(k,s,path,'Tylko wejście lub powrót 1.4.5 → cel · '+' / '.join(step.get('page',[])[:2]))
    extras=read(out/'extra/results.json')
    assert extras['product']==sha
    def check(file,ids,predicate,scope):
        path='extra/'+file+'.log'
        for k in ids.split():
            if k not in obs:put(k,'PASS' if extras['exit'][file]==0 and predicate else 'INCOMPLETE',path,scope)
    scan=log('extra/scan6.log')
    check('scan6','Z12 Z13 R01',all(t in scan for t in ['PNG → OCR → anulowanie','Heritage po OCR, odcinkach i TCX','Blokady zewnętrzne 0']),'Chromium · lokalny OCR, anulowanie, TCX')
    check('calc133','R03 R04',all(t in log('extra/calc133.log') for t in ['4:60','5:00','22 30']),'Chromium · dwa formularze, tempo i czas')
    check('journey7','Z01 Z02 Z03 Z32','sprzęt zachowany' in log('extra/journey7.log'),'Chromium · archiwum, powrót i F5')
    check('history9','VIII-history9',objects('extra/history9.log')[-1:]==[{'bad':0}],'Cztery historie, powtórzenie i rollback')
    turns=objects('extra/years6.log')
    check('years6','Z15',len(turns)==3 and turns[0]['sha']==sha and all(t['ok'] and t['ledger']==1800 for t in turns[1:]),'1800 wpisów dwukrotnie')
    check('people7','Z16 A20',len(objects('extra/people7.log'))==4,'Rozkład per osoba, mutacje')
    check('race7','Z35','✔ Z35' in log('extra/race7.log'),'Korekta wyniku, DNF i powrót')
    if 'D09 brak otwartego formularza' in log('extra/return7.log'):put('D09','FAIL','extra/return7.log','F5 zamyka formularz. Nie dowodzi utraty treści')
    elif extras['exit']['return7']==0:put('D09','PASS','extra/return7.log','F5 po otwarciu formularza')
    for x in objects('extra/coverage6.log'):
        if x['match'] and x['reason']:put('H'+x['id'],'FAIL','extra/coverage6.log','Wyłączenie migracji · '+x['field']+' · '+x['reason'])
    if 'EAN → food-search-off → 44 kcal' in log('food9.log') and 'EAN w bibliotece: W tym zbiorze nic nie pasuje' in log('food9.log'):
        put('N02','FAIL','food9.log','EAN na kontrolowanym dostawcy i ten sam kod w bibliotece One · po nazwie produkt dostępny')
    from supplement import bind,sync,legacy,repeat
    sync(out,sha,read,rows,log,objects,put,obs,summary)
    legacy(out,sha,read,rows,log,objects,put,obs,summary)
    bind(put,obs,log,bundles)
    repeat(out,sha,read,rows,log,objects,put,obs,summary)
    browser={}
    t=log('chromium.log')
    for key in BROWSER:
        b=re.findall('^PROBA '+re.escape(key)+r' +(.+)$',t,re.M)
        browser[key]='PASS' if len(b)==1 and b[0].startswith('kod 0 · nieoczekiwane brak') else 'INCOMPLETE' if not b or 'ECONNRESET' in t and key=='atleta-wiadomosci' or 'Brak programu caddy' in t and key=='offline' or 'PRZERWANA' in str(b) else 'FAIL'
    for key in ['--podcast','silownia','lustro','beta-foto']:
        records=re.findall('^PROBA '+key+r' +(.+)$',log('modules.log'),re.M)
        browser[key]='PASS' if len(records)==1 and records[0].startswith('kod 0 · nieoczekiwane brak') else 'INCOMPLETE'
    if 'PROBA zegarek ' in t:put('VIII-zegarek',browser['zegarek'],'chromium.log','Chromium · Intervals na atrapie')
    modules,spec=inventory(out,sha,obs,browser)
    changes(out,sha,modules)
    return finish(out,meta,rows,h,obs,bundles,browser,modules,spec)

def finish(out,meta,rows,h,obs,bundles,browser,modules,spec):
    sha=meta['product']
    assert read(out/'targeted.json')['product']==sha
    if (out/'ix/trust/summary.json').exists():
        data=read(out/'ix/trust/summary.json')
        assert data['sha']==sha and not data['toolDirty']
        for t in data['steps']:
            key={'sport8':'V-sport8','compare8':'V-compare8','counters6':'V-counters6'}.get(t['name'],'METRY-'+t['name'])
            if key in rows and key not in obs:obs[key]=(t['status'],'ix/trust/'+t['name']+'.log','Księga '+t['name'])
    historic={r[0]:r for r in csvin(D/'nlb142/funkcje.csv')[1:]}
    links=collections.defaultdict(list)
    for path,section,title,state,description in spec:
        if 'PODSTAWY' not in path and 'SPIS' not in path:continue
        for key in re.findall(r'(?<![\w-])[A-Z]+[0-9]*(?:-\w+)+|\b[RTSNU]\d\d\b',title.replace('N01 do N03','N01 N02 N03')):
            links[key].append((path,state,description))
    related=reconcile(out,rows,obs)
    data=[]
    for k,r in rows.items():
        v,path,scope=obs.get(k,('NOT TESTED','','Brak nowego wykonania'))
        old=historic.get(k,['']*10)
        tags=[]
        if k.startswith(('W4-','LAB21-')):tags.append('demonstrator')
        if k.startswith(('U01','U02','U03','U04','U05')):tags.append('atrapa dostawcy')
        if k in 'U01 U02 U03 U04 U05 U08 A01 A02 A04 Z33 F15 F16 F20'.split():tags.append('urządzenie')
        if k in 'R01 Z12 Z13 W11 VI-UI01 VI-UI06 VI-UI32 VI-UI33'.split() or k.startswith('J17'):tags.append('laboratorium')
        if k in 'S19 S20 S21'.split():tags.append('pozostało w pierwszym BiegaMy')
        if k in 'VI-retro RC15-04 S19 S20'.split() or any('Dyrektor' in c for a,b,c in links[k]):tags.append('decyzja')
        if any(s=='BRAK' for _,s,_ in links[k]):tags.append('brak wg specyfikacji')
        if k.startswith('H') and k[1:].isdigit() and v=='FAIL':tags.append('wyłączenie migracji')
        if v=='PASS':tags.append('tylko wejście' if k.startswith('VI-UI') or path in ('mobile133.log','day133.log') else 'laboratoryjny dowód czynności' if path.startswith(('ui/','navigation/','chrome/')) or path in ('chromium.log','session.log','extra/scan6.log','extra/journey7.log','extra/calc133.log','typing_probe.log') else 'test bez odbioru użytkownika')
        if not tags:tags.append('wymaga sprawdzenia' if v=='NOT TESTED' else 'regresja lub niepełny dowód')
        detail=' / '.join(a+' · '+b+' · '+c for a,b,c in links[k])
        if k in related:
            tags.append('ryzyko historii')
            detail+=related[k]
        if k.startswith('VI-UI') and v=='INCOMPLETE':scope+=' · osobne pomiary settle.log i ready.log'
        if k in ['VI-M03','IX-osobny','XXXII-01']:tags.append('decyzja')
        data.append(r+[v,sha,path,scope,' · '.join(tags),detail,old[3],old[4],r[38] or old[6] or 'K1 · triage'])
    csvout(out/'matrix.csv',h+['X','Produkt X','Dowód X','Zakres X','Kwalifikacja','Specyfikacja i ryzyka','Ocena 1.4.2 (archiwum)','Zakres 1.4.2','Opiekun'],data)
    counts=lambda a:dict(collections.Counter(r[43] for r in a))
    gaps=[r for r in data if r[36]=='NOT TESTED']
    verdict='BLOCK' if any(r[43] in ('FAIL','BLOCK') for r in data) or 'FAIL' in browser.values() else 'INCOMPLETE'
    doc=dict(titles=test_index(out,sha),routes=routes(out),product=sha,tool=meta['tool'],status=verdict,total=counts(data),debt633=counts(gaps),node=bundles,browser=browser,modules=len(modules),spec=len(spec))
    (out/'decision.json').write_text(json.dumps(doc,ensure_ascii=False,indent=2))
    print(doc)
    header=['ID','Kontrola','X','Kwalifikacja','Opiekun','Zakres X','Dowód','VIII','IX','Kryterium IX','Specyfikacja','1.4.2 (archiwum)','Zakres 1.4.2']
    matrix=[header]+[[r[i] for i in [0,1,43,47,51,46,45,29,36,40,48,49,50]] for r in data]
    payload=json.dumps([doc,matrix,csvin(out/'modules.csv'),csvin(out/'spec.csv')],ensure_ascii=False).replace('<','\\u003c')
    (out/'index.html').write_text((A/'panel.html').read_text().replace('/*DATA*/',payload))
    return 1 if verdict=='BLOCK' else 2
if __name__=='__main__':
    if not __debug__:raise SystemExit('bez -O')
    sys.exit(build(Path(sys.argv[1]).resolve()))
