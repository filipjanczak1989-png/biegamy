"""Generate Polish offline packet from pinned evidence, never refresh a historical verdict."""
from pathlib import Path
import csv,json,sys,re,subprocess as sp,collections
A=Path(__file__).resolve().parent
X=A.parent/'nr10/evidence'
def csvread(p):return list(csv.reader(p.open(encoding='utf-8-sig'),delimiter=';'))
def read(p):return json.loads(p.read_text())
def git(*a):return sp.check_output(['git',*a],text=True).strip()
def lines(p):return [json.loads(l) for l in p.read_text().splitlines() if l.startswith('{')]
def build(E,out):
    d=read(E/'decision.json')
    sha=d['product']
    m=read(E/'run.json')
    assert __debug__ and sha==git('rev-parse','HEAD')==m['sha'] and not git('status','--porcelain')
    base=read(X/'decision.json')['product']
    old=git('rev-parse','51cdcf41^{commit}')
    data={}
    def table(name,head,rows):
        v=[head.split('|'),*rows]
        assert all(len(r)==len(v[0]) for r in v)
        data[name]=v
        with (out/(name+'.csv')).open('w',encoding='utf-8-sig',newline='') as f:csv.writer(f,delimiter=';',lineterminator='\n').writerows(v)
    def proof(k):
        q={'withdraw':'edit','history-after-copy':'loop'}.get(k,k)
        f=m['runs'].get(q,{}).get('path',q+'.log')
        return str((E/f).relative_to(out)) if (E/f).is_file() else 'brak'
    gates=[]
    for l in (A/'gates.txt').read_text().splitlines():
        k,rc,owner,ui,goal,write,restart=l.split('|')
        gates.append([k,d['checks'][k],rc,owner,ui,goal,write,restart,proof(k),sha])
    assert set(d['checks'])=={r[0] for r in gates}
    table('bramki','ID|XI|Zakres|Opiekun|Wejście|Oczekiwanie lub granica|Zapis badany|Trwałość badana|Dowód|SHA',gates)
    hist=csvread(X/'matrix.csv')
    spec=csvread(X/'spec.csv')
    mods=csvread(X/'modules.csv')
    assert (len(hist),len(spec),len(mods))==(676,207,52)
    catalog=json.loads(sp.check_output(['node','--input-type=module','-e',"import {MODULY} from './one/moduly.mjs';console.log(JSON.stringify(MODULY))"]))
    by={r['id']:r for r in catalog}
    mm=[]
    for r in mods[1:]+[[x['nazwa'],x['wlasciciel'],x['id'],'nowy wpis','one/moduly.mjs','','','',x['commit'],sha] for x in catalog if x['id'] not in {r[2] for r in mods[1:]}]+[['Native Run','Astra III + Cloud II','native','osobna gałąź','one/koordynacja/MIEJSCA-INTEGRACJI.md','','Android, uprawnienie GPS, chroniony zapis, synchronizacja','','0be0bd7a34913ba983884926fdb7792cb758d357',sha]]:
        x=by.get(r[2],{})
        last=git('log','-1','--format=%H',sha,'--',r[4])
        mm.append([r[0],x.get('wlasciciel',r[1]),r[3],x.get('stan','poza manifestem' if r[2]=='native' else 'do oceny w bramkach'),r[4],last,x.get('czyta',r[6]),x.get('zapisuje','brak deklaracji'),r[7],x.get('commit',r[8]),sha])
    table('obszary','Moduł|Właściciel lub propozycja|Stan X|Manifest XI|Źródło|SHA ścieżki|Zależność|Zapis deklarowany|Dowód X historyczny|Dostawa|Produkt',mm)
    pathrows=lines(E/m['runs']['paths'].get('path','paths.log'))
    table('powroty','Rola|Menu|Status nawigacji|Powrót|Opcje kontekstowe|Dowód|SHA',[[r['actor'],r['target'],r['status'],r['via'],' · '.join(r.get('details',[])),proof('paths'),sha] for r in pathrows])
    pol={'Z':'po zgodzie','A':'automatycznie','R':'archiwum tylko do odczytu','D':'decyzja Dyrektora','P':'celowe pominięcie','S':'stara aplikacja'}
    hrows=[]
    for x,l in zip(lines(E/m['runs']['coverage'].get('path','coverage.log')),(A/'policy.txt').read_text().splitlines(),strict=True):
        k,msg=l.split('|')
        hrows.append(['H'+x['id'],x['field'],x['loc'],x['reason'],pol[k],msg,'K1 + Dyrektor' if k=='D' else 'K1 + prywatność',proof('coverage'),sha])
    assert len(hrows)==30
    table('migracja','ID|Pole|Dawny ślad|Zakres XI|Zalecenie|Warunek|Opiekun|Dowód|SHA',hrows)
    # Attach a review location, never infer functional success from a lexical match.
    rules='''Native Run|native.run|gps w tle
Kopie i odtworzenie|odtworz|rollback|zapasow|kopi[aęiy] baz|przywrócenie kopii
Migracja|migrac|przejście|przenies
Prywatność i eksport|prywat|eksport danych|usunięcie konta|retencj
Ulica Miasta Dobra|ulic[aęy] fabi|miast[ao] dobra
Historyczne akcje|fabiank|akcj|charytat|cegieł|organizator
Studio OS|studio|rezerwac|karnet|recepcj
World|world|wirtualn
Arena|arena
OCR|ocr|skan.*trening
Zdjęcia|zdję|fotogr|załącz
Wiadomości|wiadomo|komunikac|głosów|rozmow[yę] z trener
Powiadomienia|powiadom|push
Odznaki|medal|odznak|trofe
Forma|regenerac|samopocz|obciąż|wellness
Posiłki i przepisy|żywien|jedzeni|nutrition|posił|przepis|ean
Sprzęt|sprzęt|buty|trenaż|bieżn
Starty|zawod[yóa]|start[yóu]|races
Cele|cel[eów ]|tygodniowy cel
Zgłoszenia bólu|ból|bólu|dyskomfort|uraz
Konto i zgody|zgod|relacj|dostęp|konto
Wiesław|wies|czes|alarm|112
Warsztat trenera|trener|zespół|warsztat|zawodnik[aó] |notatki
Plan na zegarek|wysyłk.*zeg|eksport planu
Intervals.icu|intervals|zegark
Powtórki|duplik|powtór|trzy źród
FIT|fit|tcx|gpx
Kalendarz|kalendar|kalendarz.html
Plan zawodnika|plan|interwa
Analiza i rekordy|analiz|rekord|progno|statyst|porówn
Pojedynki i wyzwania|pojedyn|wyzwa
Społeczność|znajom|społeczn|profil znaj|tablic
Profil|profil|ustawieni
PWA|pwa|offline|bez sieci
Panel operatora|operator|administr
Dziennik|dziennik|trening|bieg|wpis|aktywno'''
    idx={r[0]:r for r in mm}
    rules=[s.split('|',1) for s in rules.splitlines()]
    h={r[0]:r for r in hrows}
    detail=[]
    def add(id,title,was,then,target,owner,ref,clue,group):
        from hints import area as suggest,places
        selected=next((k for k,rx in rules if re.search(rx,title.lower())),None)
        selected=suggest(id,title,selected)
        area=idx.get(selected)
        section=selected or 'do przypisania'
        ui=next((r['target'] for r in pathrows if r['target']==section),{'Dziennik':'Dziennik treningów','Plan zawodnika':'Plan i wykonanie','Warsztat trenera':'Planowanie','Zgłoszenia bólu':'Ból i dyskomfort','Analiza i rekordy':'Forma i analiza','Posiłki i przepisy':'Jedzenie','Ulica Miasta Dobra':'Miasto Dobra'}.get(section,'nieustalone'))
        if ui=='nieustalone':ui=places.get(section,ui)
        if id.startswith('VI-UI'):ui=title
        status='NOT TESTED'
        evidence=''
        writing=restart='nie sprawdzono'
        limit=clue
        if id in h:
            section='Migracja'
            area=idx[section]
            ui='stare → '+h[id][2]
            status='wyłączenie potwierdzone' if d['checks']['coverage']=='PASS' else 'do sprawdzenia'
            target=' · '.join(h[id][4:6])
            writing='poza transferem'
            evidence=proof('coverage')
        if id.startswith('VI-UI'):
            for r in pathrows:
                if r['target'] in title and r['actor'] in title and r['sha']==sha:
                    ui=r['actor']+' → '+r['target']
                    evidence=proof('paths')
                    status='tylko wejście i powrót' if r['status']=='PASS' else 'INCOMPLETE'
        detail.append([id,title,was,then,status,ui,writing,restart,target or title,owner or (area[1] if area else 'K1 · triage'),section,area[6] if area else 'nieustalone',limit,ref,evidence,sha,group])
    baseline={r[0]:r for r in csvread(A.parent/'nlb142/funkcje.csv')[1:]}
    for r in hist[1:]:
        b=baseline.get(r[0])
        add(r[0],r[1],(b[2]+' · '+b[1] if b else 'brak odrębnego pomiaru'),r[43]+' · '+r[46],r[40] or r[33] or r[26] or r[19],r[51],r[45],r[47]+' '+r[48],'675')
    for i,r in enumerate(spec[1:],1):
        add('SPEC-'+str(i),r[2],r[4].split(' · ')[0] if r[0].startswith('one/PARYTET') else 'nieustalone',r[3],r[2],'',r[0],r[4],'206')
    for g in gates:
        detail.append(['XI-'+g[0],g[5],'patrz historyczne funkcje i RC',g[2],g[1],g[4],g[6],g[7],g[5],g[3],g[2],'kontrolowany profil laboratoryjny','tylko zakres bramki','',g[8],sha,'XI'])
    table('mapa','ID|Czynność|Pierwsze BiegaMy|1.4.6 lub odniesienie|XI · stan czynności|Miejsce sprawdzenia|Zapis|Restart|Cel|Właściciel|Obszar sugerowany|Zależności obszaru|Granica dowodu|Ślad historyczny|Dowód XI|Produkt XI|Źródło',detail)
    table('historia','|'.join(hist[0]),hist[1:])
    for name in ['routes','spec']:
        src=csvread(X/(name+'.csv'))
        table(name,'|'.join(src[0]),src[1:])
    sections=[]
    for file in ('SPIS-1.4.7','MAPA-1.4.7'):
        sect=''
        for i,s in enumerate(Path('one/koordynacja/'+file+'.md').read_text().splitlines(),1):
            if s.startswith('#'):sect=s.strip('# ')
            if s.startswith('|') and not re.match(r'^\|[ -]*-',s):sections.append([file,str(i),sect,s,sha])
    table('integrator','Dokument|Wiersz|Sekcja|Deklaracja bez podnoszenia oceny|SHA',sections)
    for name in ['dostawy','kontekst','dyrektor']:
        src=[s.split('|') for s in (A/(name+'.txt')).read_text().splitlines()]
        table(name,'|'.join(src[0]),src[1:])
    from buttons import controls
    table('elementy','Ślad stary|Typ|Etykieta|Kod One|Możliwe wystąpienie|Działanie|Pierwsze|Produkt',list(controls(sha,old)))
    obj=dict(product=sha,legacy=old,baseline=base,decision=d,data=data)
    raw=json.dumps(obj,ensure_ascii=False)
    (out/'pakiet.json').write_text(raw)
    (out/'index.html').write_text((A/'panel.html').read_text().replace('/*DATA*/',raw.replace('<','\\u003c')))
    print({k:len(v)-1 for k,v in data.items()})
if __name__=='__main__':build(*(Path(f).resolve() for f in sys.argv[1:]))
