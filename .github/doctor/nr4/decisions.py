"""Integrity checks and the evidence ledger. Raw results never inherit a PASS."""
import csv,collections,html,re,sys
from suites import *
import consent,balances
from doctor import read
OLD=['ea8fa7f424daedb1ae213eaa5b138ef66a346fa4','dacf4d5c570be938074902d90e1e5195750438e3']
VERSIONS=['1.3.4','1.3.5','1.3.6','1.3.7','1.4.0','1.3.0','1.2.4']
SPECIAL={'life':['SHARED','RECOVER','LIFE'],'tabs':['TABS'],'faults':['FULL','BUSY'],'scale':['TEAM-'+n for n in SIZES],
         'upgrade':['UP-'+v for v in PREV],'older':['UP-'+v for v in OLD]}
LABELS={'SHARED':'P0 · HTTP 409 a dwie relacje i odmowa startu','RECOVER':'Odłączenie drugiego trenera przed restartem','LIFE':'Rejestracja, zaproszenie, dwie role, zawieszenie, powrót, ponowne połączenie, eksport, skasowanie i nowe konto','FULL':'SQLITE_FULL · przyczyna, ponowienie i księga','BUSY':'Konkurencyjny zapis i ponowienie importu','TABS':'Chromium · trzy karty, osiem wyszukiwań, silny ból','XXIII-01':'Lokalne wspomnienie bez zgody na model','XXIII-02':'Zgoda sportowa i kopia planu w historii'}
def sha(file):return hashlib.sha256(file.read_bytes()).hexdigest()
def named(log,code,names):
    head=log.split('✖ failing tests:')[0]
    found=re.findall(r'^([✔✖]) (.+?) \([\d.]+ms\)$',head,re.M)
    require(collections.Counter(v for _,v in found)==collections.Counter(names),'Zmiana nazw testów lub niepełny przebieg')
    n=len(names)
    bad=sum(m=='✖' for m,v in found)
    for k,v in [('tests',n),('fail',bad),('pass',n-bad),('cancelled',0),('skipped',0),('todo',0)]:
        require(re.findall('^ℹ '+k+' (\\d+)$',log,re.M)==[str(v)],'Niekompletny zestaw '+k)
    require(code==int(bool(bad)),'Kod procesu')
    return {v:('PASS' if mark=='✔' else 'BLOCK' if re.search('^✖ '+re.escape(v)+r' \([^\n]*\)\n  AssertionError',log,re.M) else 'INCOMPLETE') for mark,v in found}
def source_rows():
    with (A.parent/'nr146/persistent/macierz.csv').open(encoding='utf-8-sig') as f:h,*orig=csv.reader(f,delimiter=';')
    require(len(orig)==len({r[0] for r in orig})==332 and all(r[-5]==run.BASE for r in orig),'Macierz')
    return orig
def seal(root):
    write(root/'sha256.json',{str(p.relative_to(root)):sha(p) for p in sorted(root.rglob('*')) if p.is_file() and p.relative_to(root).as_posix() not in ('sha256.json','index.html','matrix.csv','decision.json','verification.txt')})
def bind(root,product):
    base=read(root/'base/results.json')
    suites=read(root/'extra/suites.json')
    require(base['product']==product==suites['product'] and base['mode']==suites['mode'],'Mieszane SHA')
    require(suites['complete'] and suites['previous']==PREV,'Brak zakończenia prób')
    require(base['mode']=='before' and product==run.BASE or base['mode']=='after' and base['nomination']==suites['nomination'] and base['registry']==suites['registry'] and base['nomination']['sha']==product!=run.BASE,'Nominacja')
    require(read(root/'base/rc19/report.json')['product']==read(root/'base/trust/summary.json')['sha']==product,'Inna księga')
    require(read(root/'scope23.json')['product']==product,'Port innego wydania')
    require(sha(root/'older.txt')==read(root/'older.json')['sha256'],'Starsze bazy')
    for key,job in suites['jobs'].items():require(sha(root/'extra'/(key+'.txt'))==job['sha256'],'Podmiana '+key)
    require((root/'sha256.json').exists(),'Brak manifestu')
    require(read(root/'base/rc14/results.json')['product']==product and read(root/'base/scope.json')['product']==product,'Inna podstawa kontroli')
    if (root/'sha256.json').exists():
        for filename,digest in read(root/'sha256.json').items():
            require(sha(root/filename)==digest,'Zmieniony dowód '+filename)
    return base,suites
def decisions(root,product):
    base,suites=bind(root,product)
    after=base['mode']=='after'
    orig=source_rows()
    with (root/'base/macierz.csv').open(encoding='utf-8-sig') as f:header,*fresh=csv.reader(f,delimiter=';')
    require([r[:17] for r in orig]==[r[:17] for r in fresh],'Dryf pierwotnych kontroli')
    out=[]
    def add(id,title,state,kind,log,tool,group='',history=''):
        require(state in ('PASS','BLOCK','NOT TESTED','INCOMPLETE'),'Status')
        require(not log or (root/log).is_file(),'Dowód '+log)
        require(state=='NOT TESTED' or log,'Brak logu')
        out.append([id,title,state,kind,group,history,product,tool,log])
    direct=set(run.core.ALARM+run.sport+run.persistent.COLD+run.jobs['team'][0]+run.jobs['privacy'][0])
    for old,row in zip(orig,fresh):
        key=old[-6]
        state=base['checks'].get(key,'NOT TESTED')
        require(row[-2 if after else -4]==state,'Rozbieżność '+row[0])
        kind='historyczna' if not key else 'warunkowa' if key=='XXII-01' else 'bezpośrednia' if key in direct else 'obserwacja' if key in run.rc19.KEYS+list(run.persistent.DETAIL) else 'grupowa'
        if kind=='grupowa' and state in ('PASS','BLOCK'):state='INCOMPLETE'
        if kind=='bezpośrednia':
            text=(root/'base'/row[-1]).read_text()
            if state=='PASS' and not re.search('^✔ '+re.escape(key)+r' \(',text,re.M):state='INCOMPLETE'
        add(row[0],row[1],state,kind,'base/'+row[-1] if row[-1] else '',base['tool'],key+' '+base['checks'].get(key,'') if key else '',old[-4])
    for key,title,state,path in balances.balances(root/'base'):
        if state=='PASS' and base['checks'][key]!='PASS':state='INCOMPLETE'
        add('METRY-'+key,title,state,'obserwacja','base/'+path,base['tool'],key)
    for key,names in SPECIAL.items():
        path='extra/'+key+'.txt' if key!='older' else 'older.txt'
        log=(root/path).read_text()
        require(log.startswith('product '+product+' '),key)
        code=suites['jobs'][key]['exit'] if key!='older' else read(root/'older.json')['exit']
        try:states=named(log,code,names)
        except ValueError:states=dict.fromkeys(names,'INCOMPLETE')
        for k,state in states.items():
            label=LABELS.get(k,'Zespół · '+k[5:]+' osób')
            if k.startswith('UP-'):label='Aktualizacja i powrót z kopii · '+VERSIONS[(PREV+OLD).index(k[3:])]
            add(k,label,state,'bezpośrednia',path,suites['tool'] if key!='older' else read(root/'older.json')['tool'])
    expected=read(A/'names.json')
    for k,(_,n) in GROUPS.items():
        path='extra/'+k+'.txt'
        require(len(expected[k])==n,'Zmiana kryteriów')
        try:states=named((root/path).read_text(),suites['jobs'][k]['exit'],expected[k])
        except ValueError:states=dict.fromkeys(expected[k],'INCOMPLETE')
        for i,name in enumerate(expected[k]):add(k.upper()+'-'+str(i+1),name,states[name],'test One',path,suites['tool'])
    for k,v in read(root/'scope23.json')['checks'].items():add(k,LABELS[k],v,'warunkowa','scope23.json',read(root/'scope23.json')['tool'])
    require(len({x[0] for x in out})==len(out),'Powtórzony ID')
    return out

def panel(root,product):
    rows=decisions(root,product)
    headers=['ID','Kontrola','Stan IV','Dowód','Grupa i jej wynik','Stan NR III','SHA produktu','SHA narzędzia','Ścieżka']
    with (root/'matrix.csv').open('w',encoding='utf-8-sig',newline='') as f:
        writer=csv.writer(f,delimiter=';',lineterminator='\n')
        writer.writerows([headers,*rows])
    rows.sort(key=lambda r:(r[0]!='SHARED',['BLOCK','INCOMPLETE','PASS','NOT TESTED'].index(r[2])))
    states=collections.Counter(r[2] for r in rows)
    gates=read(root/'base/results.json')
    verdict='BLOCK' if states['BLOCK'] or 'BLOCK' in gates['checks'].values() else 'INCOMPLETE' if states['INCOMPLETE'] or states['NOT TESTED'] else 'PASS'
    write(root/'decision.json',dict(product=product,status=verdict,rows=states,groups=collections.Counter(gates['checks'].values())))
    markup=(A/'panel.html').read_text()
    esc=html.escape
    def tr(r):
        cells=[*r[:6],('<a href="'+esc(r[8])+'">Log</a>' if r[8] else '—')+'<br><small>'+esc(r[7])+'</small>']
        return '<tr class="'+r[2].split()[0]+'">'+''.join('<td>'+esc(s)+'</td>' for s in cells[:-1])+'<td>'+cells[-1]+'</td></tr>'
    for a,b in [('SHA',product),('MODE',gates['mode'].upper()),('VERDICT',verdict),('ROWS',''.join(tr(r) for r in rows)),('BUTTONS',''.join('<button>'+s+' · '+str(n)+'</button>' for s,n in [('Wszystkie',len(rows)),*states.items()]))]:
        markup=markup.replace('@'+a+'@',b)
    (root/'index.html').write_text(markup)
    return verdict
