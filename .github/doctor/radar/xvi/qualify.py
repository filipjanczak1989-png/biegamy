"""RADAR XVI. Offline. Wyłącznie wskazany, przypięty JSON i polska baza RADAR."""
import argparse, csv, hashlib, json, re, unicodedata
from pathlib import Path
from collections import Counter

D=Path(__file__).resolve().parent
BASE='9a4154d6d3c31a4989a4769b3712869e57016b55'
ONE='65bf4e3e3309e6ba68e909195a30f262e6966ba7'
FREE='a304abf2afcf2d2e89db658431f2a1ae52b5ebf1'
PLACES={'basen z nadzorem','wolny tor','łagodny podbieg','szlak','gładka podłoga','bezpieczna trasa'}
ASSIST={'asekuracja','ratownik'}
BLOCK={38:'Guma prowadzona za szyją.',39:'Pętla wokół szyi.',40:'Nazwa mówi o przywodzeniu, opis o ruchu w bok od podpory.',154:'Etykieta machine pomija gryf i stojaki.',246:'Unoszenie palców w opisie zamiast jednoznacznego ruchu pięty.',806:'Body only pomija podest. Odpowiednik lab:step wymaga skrzyni.'}
# Indeksy dotyczą wyłącznie JSON o ustalonym skrócie. Eksport używa ID źródłowych.
PARENT={36:'Mostek biodrowy',50:'Mostek biodrowy',53:'Mostek biodrowy',56:'Wykrok',59:'Wspięcie na palce',64:'Wykrok',67:'Wejście na skrzynię',68:'lab:lunge',116:'Martwy ciąg',139:'Wspięcie na palce',188:'Wykrok',233:'Wykrok',243:'Wykrok',250:'Przysiad bez ciężaru',252:'Wejście na skrzynię',286:'Przysiad bez ciężaru',300:'Przysiad z kettlem',331:'Krążenia bioder',386:'Martwy ciąg na jednej nodze',416:'Skok na skrzynię',445:'Wykrok',539:'Pallof',548:'Mostek biodrowy',555:'Przysiad bez ciężaru',571:'lab:hinge',644:'Rozciąganie łydki',659:'Uginanie nóg',750:'Przysiad bułgarski',757:'Przysiad bez ciężaru',772:'Wspięcie na palce',801:'Rozciąganie łydki',817:'Martwy ciąg',843:'Martwy ciąg',643:'Wspięcie na palce',634:'Uginanie nóg',481:'Skip C',435:'Skip A'}
TIES={'lab:bridge1':'Mostek biodrowy','lab:lunge':'Wykrok','lab:step':'Wejście na skrzynię','lab:pallof':'Pallof','lab:knee':'Deska','Wspięcie na palce na jednej nodze':'Wspięcie na palce'}
POINTS={'łydka':'Zakres pracy stawu skokowego i tolerancja obciążenia łydki','kostka':'Tor kolana i utrzymanie pięty','przysiad':'Dobór głębokości i stabilność stopy','wykrok':'Tor kolana i stabilność miednicy','stopień':'Wysokość podestu i kontrola zejścia','mostek':'Kontrola miednicy bez przeprostu lędźwi','biodro':'Tor uda i brak kompensacji tułowiem','zawias':'Zakres zgięcia bioder i ustawienie pleców','tułów':'Stabilność lędźwi i swobodne oddychanie','antyrotacja':'Opór i kontrola miednicy','rytm':'Prędkość, praca stopy i hamowanie','mobilność':'Indywidualny zakres bez wymuszania ruchu','noszenie':'Dobór obciążenia i stabilność chodu','wytrzymałość':'Tolerancja wysiłku i dopasowanie stanowiska','obręcz barkowa':'Zakres barku i kontrola łopatki','krok':'Przyczepność i dobór oporu','równowaga':'Asekuracja przed utratą równowagi','tył uda':'Zakres zgięcia kolana i opór','dynamiczne':'Gotowość do skoków i amortyzacja lądowania','rotacja':'Dopuszczalny zakres rotacji pod oporem'}
def check(ok,why):
    if not ok: raise ValueError(why)
def norm(s):return ' '.join(unicodedata.normalize('NFKC',s).casefold().split())
def read(name):return [s.split('|') for s in (D/name).read_text(encoding='utf8').splitlines()]
def sha(data):return hashlib.sha256(data).hexdigest()
def dump(p,v):p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
def table(p,rows):
    with p.open('w',encoding='utf-8-sig',newline='') as h:
        w=csv.DictWriter(h,fieldnames=rows[0].keys(),delimiter=';',lineterminator='\n')
        w.writeheader()
        for row in rows:
            flat={k:' | '.join(v) if isinstance(v,list) else str(v) for k,v in row.items()}
            check(not any(s.lstrip().startswith(('=','+','-','@')) for s in flat.values()),'CSV')
            w.writerow(flat)
def data(path):
    b=path.read_bytes()
    check(sha(b)=='92bc8e1dc8f083023edfdf3e10eae7e829e9f64d3d3631d7d268b438b38dc248','SHA-256 Free')
    p=(D.parent/'wyniki/katalog.json').read_bytes()
    check(sha(p)=='9248a34c4fb1101153103dd239acecd472c0b073e4e9e6927d8d7815c9b97198','SHA-256 RADAR')
    return json.loads(b),{r['id']:r for r in json.loads(p)}
def build(src,base):
    byid={r['id']:r for r in src}
    result=[]
    def add(id,name,group,gear,text,parent,why,x,old=None):
        place=[g for g in gear if g in PLACES]
        assist=[g for g in gear if g in ASSIST]
        need=[g for g in gear if g not in PLACES|ASSIST]
        if id in ['Skip A','Skip C','Spacer farmera','lab:lunge']:place=['wolny tor']
        flags=[]
        if x and re.sub('[^a-z0-9]','',x['id'].lower())!=re.sub('[^a-z0-9]','',x['name'].lower()):
            flags.append('ID różni się od nazwy, sprawdzono instrukcję')
        if x and x['equipment']=='body only' and gear:flags.append('warunki ponad body only')
        if x and x['equipment'] in ('machine','other'):flags.append('doprecyzowano stanowisko')
        if x and len(gear)>1:flags.append('sprawdź pełną listę warunków')
        if x and 'failure' in ' '.join(x['instructions']).lower():flags.append('pominięto zalecenie do odmowy')
        if id=='lab:step':flags.append('osobna wersja z podestem, odrzucono 806')
        urgent=group in {'dynamiczne','rotacja','równowaga','stopień','krok'} or bool(assist) or any(t in ' '.join(need) for t in ('sztanga','gryf','zaczep','suwnica')) or id in ('Skip A','Skip C','Przysiad bułgarski','Martwy ciąg na jednej nodze') or (x and x['id'] in ['Hill_Sprints','Shuttle_Runs','Single-Leg_Lateral_Hop','Kettlebell_One-Legged_Deadlift','Lunge_Pass_Through','Split_Squat_with_Dumbbells','Standing_Dumbbell_Calf_Raise','Crossover_Reverse_Lunge','Monster_Walk'])
        result.append(dict(pozycja=len(result)+1,etap='TOP30' if old else 'K100',id=id,nazwa_pl=name,rodzina=group,
            powiazany_id=parent,pochodzenie=old['katalog'] if old else 'kandydat Free',opis_pl=text,
            powod_wyboru=why,latwiej=old['latwiej'] if old else '',trudniej=old['trudniej'] if old else '',
            sprzet=need,miejsce=place,asekuracja=assist,opcjonalnie=old['opcjonalnie'] if old else [],
            bez_przyborow='nie' if need else 'tak',uwagi=flags,fizjo='priorytet' if urgent else 'standard',
            do_oceny=POINTS[group],zatwierdzenie='oczekuje',publikacja=False,
            one_sha=ONE if old and not id.startswith('lab:') else '',radar_sha=BASE if old else '',
            free_id=x['id'] if x else '',nazwa_free=x['name'] if x else '',free_commit=FREE if x else '',sprzet_free=x['equipment'] if x else '',
            miesnie_free=x['primaryMuscles'] if x else [],licencja_zrodla='Unlicense (JSON)' if x else 'wewnętrzne BiegaMy',
            opis_prawa='Redakcja PL BiegaMy do przeglądu wewnętrznego',media='wyłączone'))
    for id,f,why,text in read('top.txt'):
        b=base[id]
        alias=b['free_id'] or {'Przysiad z kettlem':[src[306]['id']],'Rozciąganie łydki':[src[143]['id']]}.get(id,[])
        check(len(alias)<=1,id)
        add(id,b['nazwa'],f,b['wymaga'],text,TIES.get(id,''),why,byid[alias[0]] if alias else None,b)
    for pos,name,f,gear,text in read('next.txt'):
        i=int(pos)
        x=src[i]
        check(i not in BLOCK and x['instructions'],i)
        add('lab:free:'+x['id'],name,f,gear.split(',') if gear else [],text,PARENT.get(i,''),'',x)
    verify(result,base,src)
    return result
def verify(rows,base,src):
    check(Counter(x['etap'] for x in rows)=={'TOP30':30,'K100':100},'liczba')
    check([x['pozycja'] for x in rows]==list(range(1,131)),'kolejność')
    for k in ['nazwa_pl','id','opis_pl','free_id']:
        vals=[norm(r[k]) for r in rows if r[k]]
        check(len(vals)==len(set(vals)),k)
    blocked={src[i]['id'] for i in BLOCK}
    aliases={k for b in base.values() for k in b['free_id']}
    expected={src[int(i)]['id']:(name,f,gear.split(',') if gear else [],desc) for i,name,f,gear,desc in read('next.txt')}
    check(set(expected)=={r['free_id'] for r in rows[30:]},'źródła')
    for r in rows:
        t=r['id']
        check(r['fizjo'] in {'standard','priorytet'} and r['do_oceny']==POINTS[r['rodzina']],t)
        if r['free_id']:check(r['free_commit']==FREE and r['licencja_zrodla']=='Unlicense (JSON)',t)
        if r['etap']=='K100':
            name,f,items,text=expected[r['free_id']]
            check((name,f,text)==(r['nazwa_pl'],r['rodzina'],r['opis_pl']) and sorted(items)==sorted(r['sprzet']+r['miejsce']+r['asekuracja']),t)
        else:
            check(sorted(base[t]['wymaga'])==sorted(r['sprzet']),t)
        check(not r['publikacja'] and r['media']=='wyłączone' and r['zatwierdzenie']=='oczekuje',t)
        check(r['free_id'] not in blocked,t)
        if r['etap']=='TOP30':
            check(r['nazwa_pl']==base[t]['nazwa'] and r['powod_wyboru'] and r['latwiej'] and r['trudniej'],t)
        else:
            check(t=='lab:free:'+r['free_id'] and r['free_id'] not in aliases and norm(r['nazwa_pl']) not in {norm(v['nazwa']) for v in base.values()},t)
        check(not r['powiazany_id'] or r['powiazany_id'] in base and t!=r['powiazany_id'],t)
        check((not r['sprzet'])==(r['bez_przyborow']=='tak'),t)
        gear=' '.join(r['sprzet']+r['miejsce']+r['asekuracja'])
        for word,key in [('gum','gum'),('sztang','sztang'),('hant','hant'),('ścian','ścian'),('ław','ław'),('pił','pił'),('skrzyn','skrzyn'),('podest','podest'),('zaczep','zaczep'),('ręczni','ręczni'),('kettl','kettl'),('wyciąg(?!nij)','wyciąg'),('krzes','krzes'),('opask','opask'),('sani','sani'),('wałk','wał'),('gryf','gryf')]:
            if re.search(r'\b'+word,r['opis_pl'].lower()) and not (key=='wał' and 'maszyna' in gear or key=='gryf' and 'sztanga' in gear):
                check(key in gear,t+' '+key)
def run(path,out):
    src,base=data(path)
    rows=build(src,base)
    out.mkdir()
    dump(out/'katalog.json',rows)
    for stage in ['TOP30','K100']:table(out/(stage+'.csv'),[x for x in rows if x['etap']==stage])
    table(out/'fizjo.csv',[dict(id=r['id'],etap=r['etap'],nazwa=r['nazwa_pl'],priorytet=r['fizjo'],opis=r['opis_pl'],warunki=r['sprzet']+r['miejsce']+r['asekuracja'],kontrola=r['do_oceny'],decyzja='oczekuje',uwagi_recenzenta='') for r in sorted(rows,key=lambda x:x['fizjo'])])
    links=[(110,'Skip C','wariant w miejscu'),(328,'Skip A','wariant w miejscu'),(538,'Pallof','istniejący wyciąg, osobny wariant lab:pallof z gumą'),(616,'Martwy ciąg rumuński','wariant ze sztangą, w TOP hantle'),(787,'Skok w dal z miejsca','istniejący wzorzec, pomiar i nawierzchnia do ustalenia'),(806,'lab:step','wstrzymany opis zewnętrzny, polska wersja wymaga podestu')]
    table(out/'powiazania.csv',[dict(free_id=src[i]['id'],cel=t,powod=v) for i,t,v in links]+[dict(free_id=r['free_id'],cel=r['id'],powod='mapowanie bez nowego ID, obowiązuje wariant PL') for r in rows[:30] if r['free_id']])
    table(out/'wstrzymane.csv',[dict(free_id=src[i]['id'],sprzet=src[i]['equipment'],powod=s) for i,s in BLOCK.items()])
    table(out/'ciaglosc.csv',[dict(id=id,nazwa=b['nazwa'],stan='TOP30' if id in {x['id'] for x in rows[:30]} else 'pozostaje w bazie RADAR') for id,b in base.items()])
    stats={s:dict(liczba=len(a),fizjo=Counter(r['fizjo'] for r in a),rodziny=Counter(r['rodzina'] for r in a),
        bez_przyborow=sum(not r['sprzet'] for r in a),powiazane=sum(bool(r['powiazany_id']) for r in a),
        body_only_warunki=sum('warunki ponad body only' in r['uwagi'] for r in a)) for s,a in [('TOP30',rows[:30]),('K100',rows[30:])]}
    dump(out/'bilans.json',stats)
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('json',type=Path)
    p.add_argument('wynik',type=Path)
    a=p.parse_args()
    run(a.json,a.wynik)
