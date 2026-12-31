"""Static evidence only. A module manifest is not a functional verdict."""
from pathlib import Path
import subprocess as sp,re,json,csv,collections
P=Path('one')
def git(*a):return sp.check_output(['git',*a],text=True).strip()
def csvout(path,h,rows):
    with path.open('w',encoding='utf-8-sig',newline='') as f:csv.writer(f,delimiter=';').writerows([h,*rows])
def specs(out):
    rows=[]
    for file in ('PARYTET.md','koordynacja/PODSTAWY.md','koordynacja/SPIS-1.4.6.md'):
        section=''
        for i,line in enumerate((P/file).read_text().splitlines(),1):
            if line.startswith('#'):section=line.lstrip('# ')
            if not line.startswith('| ') or file=='PARYTET.md' and not section.startswith('3.'):continue
            t=[a.strip() for a in line.strip('|').split('|')]
            if t[0] in ('Nr','Funkcja','Obszar','Grupa','Kto'):continue
            rows.append(['one/'+file+'#L'+str(i),section,*t[:2],' · '.join(t[2:])])
    csvout(out/'spec.csv',['Źródło','Sekcja','Zakres','Stan lub waga wg autora','Treść źródłowa, bez ponowienia'],rows)
    return rows
# domain | owner proposal | representative code | upstream | evidence keys
DOM="""Widoki i nawigacja|Astra II|panel.mjs|Sesja i role|VI-UI01 VI-UI42 VI-UI48
Genesis i role|K1|genesis/genesis.mjs|SQLite, tożsamość|ACCOUNT- RESTORE-
Konto i zgody|K1|platforma.mjs|Genesis|ACCOUNT- MORE- IX-KOP
Prywatność i eksport|K1|eksport.mjs|Genesis, historia|ALARM-DATA MEM-DELETE
Kopie i odtworzenie|K1|archiwum.mjs|SQLite, rejestr usunięć|RESTORE- IX-KOP
Migracja|K1|migracja.mjs|Mapa źródeł i decyzje|MIGRATION- Z15 H01
Dziennik|K1|dziennik.mjs|Zatwierdzone aktywności|Z01 Z02 Z03 D09
Powtórki|K1|ten-sam-bieg.mjs|Dziennik|IX-duplikat IX-osobny
Odcinki i ręczny zapis|Astra III|odcinki.mjs|Dziennik|R05 R03 R04
OCR|Astra III|skan|PNG, OCR lokalny|R01
Cele|K1|cele.mjs|Kalendarz i wyniki|XIV-12
Plan zawodnika|K1|plan-zawodnika.mjs|Kalendarz|V-plan-
Warsztat trenera|K1|warsztat.mjs|Zgoda i zespół|IX-zero IX-transfer
Zgłoszenia bólu|K1|bol.mjs|Relacja, zgoda|V-pain-
Forma|Cloud II|forma.mjs|Historia i obciążenie|W04
Analiza i rekordy|Cloud II|rekordy.mjs|Dziennik|W05 E01
Sport Science|Cloud II|sport-science|Jednostki, czas|XVII-03 XVII-04 XVII-05
Starty|K1|heritage/starty.mjs|Wynik i status|Z35
Sprzęt|K1|sprzet.mjs|Dziennik|Z04 Z05
FIT|Astra III|bramka-fit.mjs|Zgoda i rewizje|F15 F16 F20
Intervals.icu|Astra III|convergence/intervals.mjs|Atrapa OAuth, docelowo konto|U01 U02
Plan na zegarek|Astra III|convergence/plan-zegarka.mjs|Urządzenie, Intervals|U04 VI-M06 VI-M09
Dziennik żywienia|K1|dziennik-jedzenia.mjs|Zgoda żywieniowa|N10 N08 W14
Posiłki i przepisy|K1|posilki.mjs|Katalog produktów|N05 N06 W08 N02
Profil|Astra II|profil-sportowy.mjs|Konto|D08
Wiadomości|K1|rozmowy.mjs|Relacje|V-message-
Powiadomienia|K1|push.mjs|Operator i zgoda|S13 S14 W18
Społeczność|Astra II|heritage/spolecznosc.mjs|Profile i blokady|S08 S09 D07
Zdjęcia|K1|heritage/zdjecia.mjs|Magazyn i widoczność|Z30
Odznaki|K1|odznaki.mjs|Historia i decyzje|Z25 Z26
Pojedynki i wyzwania|K1|heritage/pojedynek.mjs|Heritage|S18 S30 W16
Historyczne akcje|K1|akcje.mjs|Migracja, licznik|IX-MIG-
Kronika|Astra II|miasto/kronika.mjs|Osiągnięcia|A12
PWA|Astra III|alpha/mobile|Dwa telefony, pamięć lokalna|A01 A02 A03 A04
Mirror|Astra III|mirror|Kamera i zgoda|
Głos lokalny|Astra Lokalna|glos-lokalny|Windows, mikrofon|GLOS-02
Podcast|K4|podcast.mjs|Studio OS|VI-UI67
Hosting|K1|hosting|HTTPS i kopie|RESTORE-
Panel operatora|K1|serwer.mjs|Genesis|VI-UI69 VI-UI70"""
ANCHORS='world next prowadzenie.mjs kalendarz-osoby.mjs czeslaw studio silownia.mjs arena.mjs heritage/ulica-one.mjs heritage/wydarzenia.mjs moduly.mjs android'.split()
def inventory(out,sha,obs,browser):
    specsrows=specs(out)
    mods=json.loads(sp.check_output(['node','--input-type=module','-e',"import {MODULY} from './one/moduly.mjs';console.log(JSON.stringify(MODULY))"]))
    (out/'registry.json').write_text(json.dumps(mods,ensure_ascii=False,indent=2))
    names='world czeslaw-next czeslaw-prowadzenie kalendarz czeslaw-rozmowa studio-os studio-os-silownia arena miasto-ulica miasto-wydarzenia czeslaw-live android'.split()
    mapping=dict(zip(names,ANCHORS,strict=True))
    groups=[]
    for m in mods:
        ident=m['id']
        keys={'miasto-ulica':'IX-street','czeslaw-rozmowa':'J17-01 IX-lock MEM-SCOPE','kalendarz':'V-plan-','world':'VI-UI33','arena':'VI-UI01','czeslaw-next':'VI-UI32'}.get(ident,'')
        groups.append([m['nazwa'],m['wlasciciel'],mapping.get(ident,'moduly.mjs'),m.get('czyta','')+' '+m.get('powod',''),keys,ident,m['stan'],m.get('commit','')])
    for line in DOM.splitlines():groups.append(line.split('|')+['rdzeń','zakres audytu',''])
    rows=[]
    for name,owner,anchor,dep,keys,ident,state,source in groups:
        path=P/anchor
        last=git('log','-1','--format=%H',sha,'--',str(path))
        related=[k+' '+v[0]+' '+v[1] for k,v in obs.items() if any(k==token or token.endswith('-') and k.startswith(token) for token in keys.split())]
        for k,b in {'kalendarz':'kalendarz','studio-os':'studio-os','Dziennik':'dziennik','FIT':'fit','Intervals.icu':'zegarek','PWA':'offline','Wiadomości':'atleta-wiadomosci','Plan zawodnika':'trening','Zgłoszenia bólu':'zdrowie'}.items():
            if k in (ident,name) and b in browser:related.append('Chromium '+b+' '+browser[b]+' chromium.log')
        for key,b in {'studio-os-silownia':'silownia','Mirror':'lustro','Podcast':'--podcast','Zdjęcia':'beta-foto'}.items():
            if key in (ident,name):related.append('Chromium '+b+' '+browser.get(b,'NOT TESTED')+' modules.log')
        for key,needle in [('Kronika','Kronika • tylko potwierdzone progi'),('Głos lokalny','Wyłącznie systemowy polski głos lokalny')]:
            if name==key and '✔ '+needle in (out/'node.log').read_text():related.append('Node · '+needle+' · node.log, bez sprzętu')
        rows.append([name,owner,ident,state,str(path),last or 'brak w drzewie',dep,' · '.join(related) or 'NOT TESTED',source,sha])
    csvout(out/'modules.csv',['Moduł','Właściciel (rdzeń: propozycja)','ID','Stan manifestu','Ścieżka referencyjna','Ostatni SHA ścieżki','Zależności i ograniczenia','Próby punktowe','Referencja manifestu','Produkt'],rows)
    return rows,specsrows

def changes(out,sha,groups):
    refs='67ac501016b0b6adc14a75a888d15707eaa6a471 8298b089ea2d4cc7e4c4f8bb3104ffb1903a3ef7 e770292384c13fb8a69a72b2d4702ec649bf8480 9ed3b0cbcf952614b4c6026b0c611b89d56666ab db5785954e252a2d7feb81374f271eba37c54613'.split()
    if sha not in refs:refs.append(sha)
    trees={s:{l.split('\t',1)[1]:l.split()[2] for l in git('ls-tree','-r',s,'--','one').splitlines() if l.endswith(('.mjs','.js','.html','.kt','.css'))} for s in refs}
    latest={}
    for l in git('log','--format=:%H','--name-only',sha,'--','one').splitlines():
        if l.startswith(':'):commit=l[1:]
        elif l:latest.setdefault(l,commit)
    rows=[]
    for f in sorted(set().union(*trees.values())):
        blobs=[t.get(f,'') for t in trees.values()]
        imports=''
        if blobs[-1]:
            imports=', '.join(sorted(set(re.findall(r"""(?:from\s*|import\s*\(?\s*)['"]([\w./:@-]+)['"]""",Path(f).read_text(errors='replace')))))
        owners=[m[1] for m in groups if f==m[4] or f.startswith(m[4]+'/')]
        if not owners:
            owners=[{'studio':'K4','world':'Astra III','mirror':'Astra III','czeslaw':'Cloud III','design3':'Astra II','skan':'Astra III','android':'Astra Lokalna','alpha':'Astra III','sport-science':'Cloud II'}.get(f.split('/')[1],'K1 · triage')]
        rows.append([f,' / '.join(owners),latest.get(f,''),imports,'usunięty plik' if not blobs[-1] else 'nowy' if not any(blobs[:-1]) else 'zmiana' if blobs[-1]!=blobs[-2] else 'bez zmiany',*blobs])
    csvout(out/'code.csv',['Plik','Opiekun do potwierdzenia','SHA ostatniej zmiany','Importy bezpośrednie (statyczne)','Stan pliku',*refs],rows)

def routes(out):
    base='51cdcf41e515ffefafd384bf5efecb4c2ace77b0'
    files=git('ls-tree','--name-only',base).splitlines()
    one,legacy=json.loads(sp.check_output(['node','--input-type=module','-e',"import {DO_ONE,ZOSTAJE} from './one/hosting/przejscie/strona.mjs';console.log(JSON.stringify([DO_ONE,ZOSTAJE]))"]))
    result=[]
    for f in files:
        if not f.endswith('.html'):continue
        route='/'+f[:-5]
        state='302 na start One' if route in one else 'pierwsza aplikacja' if route in legacy else 'brak przypisania'
        if route in one and route in legacy:state='konflikt'
        result.append([f,base,state,'one/hosting/przejscie/strona.mjs'])
    csvout(out/'routes.csv',['Wejście','SHA starej wersji','Zasada w trybie One','Kod'],result)
    return dict(collections.Counter(r[2] for r in result))
BROWSER='kalendarz zegarek studio-os trening offline fit atleta-wiadomosci zdrowie dziennik'.split()

def reconcile(out,rows,obs):
    """Previous evidence and exclusions remain context even with a passing UI."""
    links={}
    for x in (json.loads(l) for l in (out/'extra/coverage6.log').read_text().splitlines() if l.startswith('{"id"')):
        if x['match']:
            for k in ('T08 CN1 CN2 CN3 CN4 CN5 CN6 CN7 CN8 XIV-10','T06','T07','R13','R12','R07','R11','T11','XIV-03','T11','N08','N08','XIV-05','B08 S25','R09','S14','N07','B12 N06','S19','S20','E25','R16','E27','T10','S12','S02','S03','S16','S26','S19')[int(x['id'])-1].split():
                links[k]=links.get(k,'')+' H'+x['id']+' · '+x['field']+' · '+x['reason']
    return links

def test_index(out,sha):
    """Literal test titles only, no fuzzy joins or functional PASS inference."""
    entries=[]
    sources={}
    for file in sorted(P.rglob('*.test.mjs')):
        source=file.read_text()
        names=re.findall(r"""^\s*test\(\s*['"]([^'"\n]+)['"]\s*,""",source,re.M)
        sources[file]=names
    freq=collections.Counter(t for names in sources.values() for t in names)
    matched=collections.defaultdict(list)
    for path in ('node.log','sub.log'):
        for i,l in enumerate((out/path).read_text().splitlines(),1):
            m=re.fullmatch(r'\s*([✔✖]) (.+) \([\d.]+ms\)',l)
            if m:matched[m[2]].append((m[1],path+'#L'+str(i)))
    for file,names in sources.items():
        for title in names or ['']:
            a=matched[title]
            observed=len(a)==1 and freq[title]==1
            entries.append([str(file),title,('PASS' if a[0][0]=='✔' else 'FAIL') if observed else 'bez jednoznacznego powiązania',a[0][1] if observed else '',sha])
    csvout(out/'tests.csv',['Plik','Nazwa statyczna','Wynik testu, bez oceny urządzenia i UI','Log','SHA'],entries)
    return dict(collections.Counter(t[2] for t in entries))
