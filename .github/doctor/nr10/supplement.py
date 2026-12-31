"""Reviewed bindings of a legacy action to a specific synthetic assertion."""
import re
def bind(put,obs,log,bundles):
    if bundles.get('node'):
        t=log('node.log').split('ℹ tests')[0]
        for keys,start in [
            ('Z07','rower i siła z planu trenera'),('Z18','audyt K2 dwa równe treningi'),('Z30 Z34','zdjęcie w rozmowie trener–zawodnik'),('XXXIII-01','XXXIII-01: wolne od trenera'),('XXXV-01','XXXV-01: po powrocie trenera'),
            ('RC15-02','RC15-02: 5 z 8 km'),('RC15-03','RC15-03: krótszy trening'),('RC15-05','RC15-05: kalendarz grupy'),('S18','One · pojedynek wymaga dwóch zgód'),('Z06','RC2-04: bieżnia stoi osobno'),('Z08','Czas ruchu bez postoju: stoper'),('A10 V-mail','wiadomość trenera zostaje w liczniku mimo trzydziestu'),('A03','NR02-02: trening z jutra nie wchodzi'),
            ('A04','NR02-01: jeden plan tego dnia'),
            ('S28','S28 i rozliczenie: dwa biegi'),
            ('VI-M11 VI-M12','VI-M11 i VI-M12: źródło zmienia start'),
            ('Z25','korekta wpływa na raport obu ról, odznakę i cel'),
            ('Z26','144 identyfikatory, źródło decyzji i oryginalne grafiki')]:
            hits=re.findall(r'^([✔✖]) ('+re.escape(start)+r'.*) \([\d.]+ms\)$',t,re.M)
            if len(hits)==1:
                for k in keys.split():
                    if k not in obs:put(k,'PASS' if hits[0][0]=='✔' else 'FAIL','node.log',hits[0][1])
    g=log('goals.log')
    if 'ℹ tests 5\n' in g and 'ℹ pass 5\n' in g and 'targets intact, old private omitted' in g:
        for i in [2,11,12,13,14,15,16,17]:put('XIV-%02d'%i,'PASS','goals.log','Zakres serwera · istniejące dane One, cele i uprawnienia')
        put('XIV-10','FAIL','goals.log','Stare prywatne notatki wyłączone. Zachowanie notatek One nie sprawdza przeniesienia starych')
    l=log('live.log')
    if 'RC14-UI []' in l and 'ℹ pass 1' in l and 'Zgłoszenia bólu · 1' in l:
        for i in [8,9]:put('XIV-%02d'%i,'PASS','live.log','Drugie konto, po 65 sekundach automatyczny odczyt na pulpicie')

def sync(out,sha,read,rows,log,objects,put,obs,summary):
    import sys,json
    from pathlib import Path
    sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'nr7'))
    from oracle import lines,detect
    checks=[]
    for i in range(1,4):
        path=f'restart-{i}.log'
        if summary(log(path)).get('pass')!=8:return
        checks.append(detect(dict(cross=lines(out/path),out=lines(out/'three/outbound.log'),inc=lines(out/'three/inbound.log'),loss=read(out/'ui/run-loss.json'),roll=objects('inplace.log')),sha))
    flags=set.union(*checks)
    (out/'oracle.json').write_text(json.dumps([sorted(f) for f in checks]))
    for k,bad,path in [('VII-CROSS',flags&{'plans','pain','SHA','coverage','history','restart','protection','control'},'restart-1.log'),('VII-INPLACE',flags&{'roll-set','rollback'},'inplace.log'),('XXXIV-01',flags&{'coverage','SHA','XXXIV-01'},'restart-1.log')]:
        if k not in obs:put(k,'BLOCK' if bad else 'PASS',path,'nr7/oracle.py · trzy serie i oracle.json')
    first=read(out/'micro/decision.json')
    second=read(out/'three/decision.json')
    assert first['product']==second['product']==sha and first['inputs']==second['inputs']
    for i in range(1,18):
        k=f'VI-M{i:02}'
        label=rows[k][1]
        s=first['cases'].get(label,'INCOMPLETE')
        f='micro/decision.json'
        if 6<=i<=12:
            f='three/'+label.split('/')[0]+'.log'
            c=summary(log(f))
            s='INCOMPLETE' if c.get('pass')!=(5 if i<11 else 7) or c.get('fail') else 'BLOCK' if flags&({'ack','remote','out-set'} if i<11 else {'in-set','warning'}) else 'PASS'
        if k not in obs:put(k,s,f,'Pierwsza ocena '+first['cases'].get(label,'?')+' · weryfikacja treści, liczby i ostrzeżenia wg nr7/oracle.py' if 6<=i<=12 else label)
    for x in objects('recipient.log'):
        assert x['sha']==sha and x['overlay'] is False
        put('VI-'+x['case'],x['status'] if x['case']!='retro' else 'INCOMPLETE','recipient.log','Cofnięcie i odbiorca · dostęp wsteczny wymaga decyzji')

def legacy(out,sha,read,rows,log,objects,put,obs,summary):
    import ast,json
    from oracle import lines
    mobile=log('mobile133.log').splitlines()[1:]
    names='Kalendarz|Dziennik treningów|Starty|Forma i analiza|Profil sportowy|Porównywarka|Odznaki|Jedzenie|Wiadomości|Historia|Wiesław|Plan i wykonanie|Sprzęt|Dziennik żywieniowy|Cele|Wyzwania|Ból i dyskomfort|Powiadomienia|Siła|Generator planu'.split('|')
    for i,name in enumerate(names,1):
        m=[l for l in mobile if l.startswith(name+' ')]
        if len(m)==1:
            ok=re.match(re.escape(name)+r' [12] '+re.escape(name.upper())+r'( /| \|)',m[0])
            put('W%02d'%i,'PASS' if ok else 'INCOMPLETE','mobile133.log','Tylko wejście na 390 px · '+m[0])
    for i,l in enumerate(log('day133.log').splitlines()[1:9],1):
        expected=['Plan i wykonanie','Forma i analiza','Plan i wykonanie','Dziennik treningów','Miasto Dobra','Wiesław','Społeczność','Ja'][i-1]
        if ' F5 ' in l and '[' in l:
            a,b=map(ast.literal_eval,l[l.index('['):].split(' F5 '))
            put('D0'+str(i),'PASS' if a==b and a[0]==expected else 'INCOMPLETE','day133.log','Wejście i F5 w układzie dnia · '+l)
    if summary(log('transition.log')).get('pass')==11:
        for k in rows:
            if k.startswith('UP-') and '✔ '+k+' (' in log('transition.log'):put(k,'PASS','transition.log','Przejście i powrót z kopii')
        put('V-rollback','PASS','transition.log','11 wersji · powrót z kopii')
    b=lines(out/'bridge.log')
    if summary(log('bridge.log')).get('pass')==1 and len(b)==5:
        good=all(x['access']==([200]*3 if i in (0,4) else [403]*3) and x['result']==b[0]['result'] and x['result']['run'][0][1]==10001 and 'pierwsze_10km' in x['result']['medals'] for i,x in enumerate(b))
        put('VIII-BRIDGE','PASS' if good else 'BLOCK','bridge.log','1.4.5 ↔ cel · dostęp, medal, historia, preferencje, usunięcie')
    t=lines(out/'instrument.log')
    if len(t)==16 and all(x['sha']==sha for x in t):
        holds=[]
        for x in t:
            hold=x['mode'] not in ('control','pain')
            holds.append(x['hold']==dict(owner=hold,week=[hold]*len(x['player']),calendar=[hold]*len(x['calendar']),leak=False,pain=x['mode']!='control'))
        pain=[all(0<=x[k].find('ból')<x[k].find('Interwały') for k in ('chat','brief')) for x in t if x['mode']=='pain']
        for k,ok in [('XXXIV-02',all(holds)),('XXXIV-03',len(pain)==2 and all(pain))]:
            put(k,'PASS' if ok else 'BLOCK','instrument.log','NR VIII · flaga wstrzymania i kolejność ostrzeżenia')
        for k,title in [('XV-01','XV-01'),('K1-XV-05','Integrator XV-05')]:
            if '✔ '+title+' (' in log('instrument.log'):put(k,'PASS','instrument.log','Token z długością bitów listy')

def repeat(out,sha,read,rows,log,objects,put,obs,summary):
    from pathlib import Path
    import csv,json
    D=Path(__file__).resolve().parents[1]
    ref=D/'nr8/evidence'
    titles=log('node.log').split('ℹ tests')[0].splitlines()
    report={}
    for file,ids in [('history/'+k,'VIII-'+k) for k in ('memory','medals','accountPlus','pause','coach','queue','fit','limits')]+[('after/contract','VII-CONTRACT'),('after/intervals','VII-INTERVALS'),('after/working/coach','COACH-SCOPE COACH-ACCESS V-coach V-plan')]:
        before=(ref/(file+'.log')).read_text()
        names=re.findall(r'^\s*✔ (.+) \([\d.]+ms\)$',before,re.M)
        assert names and len(names)==summary(before)['tests']
        matches={name:[i for i,l in enumerate(titles,1) if l.strip().startswith('✔ '+name+' (')] for name in names}
        report[file]=matches
        (out/"matched.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
        if file=='history/memory':ids+=' MEM-RET'
        if file=='history/limits':ids+=' WIE-14 SAFE-MULTI'
        if summary(log('node.log')) and all(len(m)==1 for m in matches.values()):
            for k in ids.split():
                put(k,'PASS','matched.json','Tylko wykonanie zestawu · '+file+' · '+str(len(names))+' dokładnych tytułów w node.log')
    (out/'matched.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
    names={'undo':'S23 Z20 VI-01 VI-02','date':'D5','edit':'Z21 W5 M5','remove':'VI-04','order':'O9'}
    for tag,ids in names.items():
        key='IX-order' if tag=='order' else 'IX-MIG-'+tag
        if key in obs and obs[key][0]=='BLOCK':
            for k in ids.split():put(k,'BLOCK',obs[key][1],'Wspólny cykl rozliczenia · '+key+' · alias, nie nowy incydent')
    for k in ['sesja','wstrzymanie']:
        if re.search('^PROBA '+k+' +kod 0 · nieoczekiwane brak',log('session.log'),re.M):
            put('VIII-'+k,'PASS','session.log','Chromium · '+k)
    for p in (out/'chrome').glob('*.json'):
        x=read(p)
        assert x['sha']==sha and x['id']==p.stem and not x['overlay']
        expected={'run-loss':[[5427,2160]],'message-loss':['Próba NR5 tempo'],'pain-loss':['Próba NR5 schody'],'plan-loss':['Próba NR5 plan']}
        v=x['status']
        if x['id'] in expected and v=='PASS' and not(x['before']==x['after']==expected[x['id']] and x['write']==200):v='BLOCK'
        put('VIII-Chrome-'+p.stem,v,'chrome/'+p.name,'Chrome '+x['chromium']+' · szkic')
    if '✔ w Becie powiadomienia na telefon są nieaktywne: nic się nie zapisuje' in log('node.log'):
        put('S13','FAIL','node.log','Brak parytetu · test portu potwierdza wyłączenie push w Becie')
    if '✔ odbiór 6c · akcja zamknięta: wynik pochodzi z licznika końcowego' in log('node.log'):
        put('Z23','PASS','node.log','Tylko zamknięta akcja przy usunięciu konta')
    if log('calendar133.rc').strip()=='0' and 'Kalendarz osoby 21097 m, wykonania 1' in log('calendar133.log') and 'analiza True rekordy True' in log('calendar133.log'):
        put('A13','PASS','calendar133.log','Dziennik, tydzień, rekord, kalendarz i warsztat · półmaraton 21 097 m')
        put('Z28','PASS','calendar133.log','Kalendarz zespołu · 21 097 m w 7199 s')
    for x in objects('ix/transfer.log'):
        if 'XXXV-01' not in obs and x.get('variant')=='wolne' and all(x[t]['calendar']==x['before']['calendar'] for t in ('after','restart')):
            put('XXXV-01','PASS','ix/transfer.log','Dzień wolny po zmianie trenera i restarcie')
    if (out/'ix/watches.json').exists():
        checks=read(out/'ix/watches.json')
        separate=[x for x in checks if x['choice']=='osobny']
        if separate and separate[-1]['stage']=='withdrawn' and separate[-1]['credit']==10000 and separate[-1]['badges']==separate[0]['badges'] and any(x['choice']=='duplikat' for x in checks) and all(x['credit']==10000 for x in checks if x['choice']=='duplikat'):
            put('VII-WITHDRAW','PASS','ix/watches.json','Cofnięcie · saldo i warunki odznak')
    form={x['variant']:x for x in objects('ix/transfer.log')}
    if {'same','transfer','restart'}<=form.keys() and form['same']['code']==409 and form['same']['meters']==[9000] and all(form[k]['before']==401 for k in ('transfer','restart')):
        put('VII-OLD','PASS','ix/transfer.log','Stara sesja 401, bez zmiany autora konflikt 409')
    if summary(log('integrity.log')).get('pass')==1 and log('integrity.rc').strip()=='0':
        put('V-cold','PASS','integrity.log','COUNT-COLD · odczyt po restarcie')
    if 'before 31.12.2026\nafter 01.01.2027' in log('midnight.log') and log('midnight.rc').strip()=='0':
        put('V-refresh','PASS','midnight.log','Odświeżenie daty przy zmianie roku')
    if log('session.rc').strip()=='0' and all(t in log('session.log') for t in ('trener widzi ból nad przyciskiem „Zatwierdź”','prywatny opis bólu nie stoi przy planie')):
        put('XXXIII-02','PASS','session.log','UI · sygnał przed zatwierdzeniem bez opisu')
    if not (out/'rc/run.json').is_file():return
    rc=read(out/'rc/run.json')
    assert rc['product']==sha
    def clean(f,n):
        return rc['exit'].get(f)==0 and summary(log('rc/'+f+'.log')).get('pass')==n
    if clean('devices',2):
        for k in ('VI-RACE','VI-ACK'):
            put(k,'PASS','rc/devices.log','RC29 · dwa urządzenia i potwierdzenie')
    if clean('roles',1) and 'player view 403' in log('rc/roles.log'):
        put('XXXI-roles','PASS','rc/roles.log','Rozdzielenie ról · 403')
    if clean('cases',10) and all(read(out/'rc/cases.json')[k]['status']==[200,409] for k in ('coachOnly','athleteOnly')):
        put('VII-AUTHOR','PASS','rc/cases.json','Ten sam autor · drugi zapis 409')
    if clean('edge',3):
        put('VII-MATCH','PASS','rc/edge.log','Jeden wynik rozlicza jedną jednostkę')
    if clean('powrot',2):
        p=objects('rc/powrot.log')
        if p[1]['sesjaPoZmianie']==401 and p[2]['stary']==403 and p[2]['alarm']==p[3]['poZdaniu']=='112' and p[4]['poPotwierdzeniu']=='-':
            put('VII-TRANSFER','PASS','rc/powrot.log','Zmiana trenera i utrzymanie alarmu')
        put('VII-TTL','INCOMPLETE','rc/powrot.log','Decyzja o granicy 30 dni')
    if rc['exit'].get('offline')==0:
        put('XXX-01','INCOMPLETE','rc/offline.log','Lokalny szkic i zmiana urządzenia do oceny')
