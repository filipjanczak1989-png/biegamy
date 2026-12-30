"""Jednorazowy importer laboratoryjny. Domyślnie offline, bez dostępu do baz."""
from pathlib import Path
from collections import Counter
import argparse, csv, hashlib, io, json, re, subprocess, urllib.request, zipfile

D=Path(__file__).resolve().parent
SHA='65bf4e3e3309e6ba68e909195a30f262e6966ba7'
F={'Bodyweight_Squat':'Przysiad bez ciężaru','Bodyweight_Walking_Lunge':'lab:lunge',
   'Butt_Lift_Bridge':'Mostek biodrowy','Dead_Bug':'Martwy robak','Plank':'Deska',
   'Side_Bridge':'Deska bokiem','Single_Leg_Glute_Bridge':'lab:bridge1','Pushups':'Pompki'}
W={238:'Deska',325:'Deska bokiem',408:'Mostek biodrowy',1544:'Wykrok',
   2498:'Pompki',2798:'Pompki',2520:'lab:bird',2585:'Przysiad',2870:'lab:bridge1',192:'Wyciskanie leżąc'}
def require(ok,why):
    if not ok: raise ValueError(why)
def digest(b):return hashlib.sha256(b).hexdigest()
def load(p):return json.loads(p.read_bytes())
def save(p,obj):p.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
def table(p,rows):
    with p.open('w',encoding='utf-8-sig',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=list(rows[0]),delimiter=';',lineterminator='\n')
        writer.writeheader()
        for row in rows:
            flat={k:' | '.join(map(str,v)) if isinstance(v,list) else str(v) for k,v in row.items()}
            require(not any(s.lstrip().startswith(('=','-','+','@')) for s in flat.values()),'formuła CSV')
            writer.writerow(flat)
def assets(cache,fetch):
    lock=load(D/'lock.json')
    for name,s in lock.items():
        p=cache/name
        if not p.exists() and fetch:
            require(s['url'].startswith('https://raw.githubusercontent.com/'),'host')
            with urllib.request.urlopen(s['url'],timeout=45) as r:b=r.read(12000000)
            require(digest(b)==s['sha256'],name)
            with p.open('xb') as f:f.write(b)
        require(digest(p.read_bytes())==s['sha256'],name)
def unique(rows,key):
    result={x[key]:x for x in rows}
    require(len(result)==len(rows),'powtórzony ID '+key)
    return result
def fixtures(path,model):
    return {i:x['fields'] for i,x in unique([x for x in load(path) if x['model']==model],'pk').items()}
def one(root):
    def git(*args):return subprocess.check_output(['git',*args],cwd=root,text=True).strip()
    require(git('rev-parse','HEAD')==SHA and not git('status','--porcelain'),'wymagana czysta kopia 1.4.3')
    return json.loads(subprocess.check_output(['node',D/'one.mjs'],cwd=root))
def pilot(p,f):
    require(digest(p.read_bytes())=='0c945ee8b3e4fd1a6d92ff773fe4e64db427e9fca7811bc9cc93248cf1c44f9d','RadarBM.zip')
    with zipfile.ZipFile(p) as z:
        a=list(csv.reader(io.StringIO(z.read('katalog.csv').decode('utf-8-sig')),delimiter=';'))[1:]
        require(len(a)==len(f) and {x[0] for x in a}==set(f),'ID Radar')
        require(all(f[x[0]]['name']==x[1] and (f[x[0]]['equipment'] or '')==x[2] for x in a),'opis Radar')
        return [x[0] for x in a if x[5]!='bez oceny']
def lines(file):
    return [s.split('|') for s in (D/file).read_text(encoding='utf8').splitlines()]
def row(id,name,source,group,gear,easy,hard,text,cue='',places=None):
    g=gear.split(',') if gear else []
    need=[x for x in g if not x.startswith('?')]
    return dict(id=id,nazwa=name,katalog=source,cel=group,wymaga=need,opcjonalnie=[x[1:] for x in g if x.startswith('?')],
                bez_sprzetu='nie' if need else 'tak',instrukcja=text,uwaga=cue,latwiej=easy,trudniej=hard,
                stanowiska=places or [],free_id=[],wger_tlumaczenie_id=[])
def catalog(one):
    a=[]
    for id,gear,easy,hard in lines('warianty.txt'):
        r=one['RUCH'][id]
        cat={'tulow':'stabilizacja','mobilnosc':'mobilność','skok':'siła dynamiczna','noszenie':'stabilizacja'}.get(r['wzorzec'],'wzmacnianie')
        if id in ['Skip A','Skip C','Krążenia bioder']:cat='przygotowanie do biegu'
        text=r['opis']
        if id=='Wspięcie na palce na jednej nodze':text='Stań na jednej nodze, unieś piętę i powoli ją opuść. Zmień nogę.'
        if id=='Przysiad':text='Ustaw sztangę na górnej części pleców w klatce. '+text
        a.append(row(id,id,'One + Studio' if id in one['names'] else 'Studio',cat,gear,easy,hard,text,r['uwaga'],r['gdzie']))
    require(set(unique(a,'id'))==set(one['RUCH']),'niepełny katalog Studio')
    for id,name,cat,gear,easy,hard,text in lines('lab.txt'):
        a.append(row('lab:'+id,name,'tylko laboratorium',cat,gear,easy,hard,text))
    return unique(a,'id')
def validate(rows):
    seen=set()
    for id,x in rows.items():
        key=' '.join(x['nazwa'].casefold().split())
        require(key not in seen and x['id']==id and x['latwiej'] and x['trudniej'],id)
        seen.add(key)
        gear=' '.join(x['wymaga']+x['opcjonalnie']).lower()
        require(bool(x['wymaga'])==(x['bez_sprzetu']=='nie'),id)
        for word in 'sztang ławk skrzyn matę ścian drąż link gum stopniu poręcz klatce zaczep'.split():
            if re.search(r'\b'+word,(x['instrukcja']+' '+x['uwaga']).lower()):
                require({'matę':'mata','stopniu':'stopień','klatce':'klatka'}.get(word,word) in gear,id+' '+word)
        require(not set(x)&{'images','videos','url'},id)
    for key,expected in [('free_id',F),('wger_tlumaczenie_id',W)]:
        ids=[(k,i) for i,x in rows.items() for k in x[key]]
        require(len(ids)==len(expected) and dict(ids)==expected,key)
def main():
    p=argparse.ArgumentParser()
    for opt in ['one','cache','out']:p.add_argument('--'+opt,type=Path,required=True)
    p.add_argument('--zip',type=Path)
    p.add_argument('--fetch',action='store_true')
    args=p.parse_args()
    c=args.cache.resolve()
    out=args.out.resolve()
    require(not any(x.is_relative_to(args.one.resolve()) for x in (c,out)),'wyniki poza One')
    c.mkdir(exist_ok=True)
    assets(c,args.fetch)
    rows=catalog(one(args.one))
    f=unique(load(c/'free-exercise-db-exercises.json'),'id')
    ex=fixtures(c/'exercise-base-data.json','exercises.exercise')
    tr=fixtures(c/'translations.json','exercises.translation')
    lic=fixtures(c/'licenses.json','core.license')
    eq=fixtures(c/'equipment.json','exercises.equipment')
    require(len(eq)>0,'equipment')
    risks=[]
    for i,x in f.items():
        if x['equipment']=='body only':
            hits=sorted(set(re.findall(r'\b(?:bench|box|step|platform|wall|chair|support|bar|rack|bars|band|bands|ball|dumbbells?|pull-up bar)\b',' '.join(x['instructions']).lower()))-{'step'})
            if hits:risks.append(dict(id=i,etykieta='body only',sygnaly=hits,decyzja='sprawdź kontekst'))
    risks.append(dict(id='Chair_Squat',etykieta=f['Chair_Squat']['equipment'],sygnaly=['bar','rack'],decyzja='wstrzymaj'))
    for i,id in F.items():
        require(f[i]['equipment']=='body only' and f[i]['instructions'],i)
        rows[id]['free_id'].append(i)
    flags=[]
    for i,t in tr.items():
        e=ex[t['exercise']]
        if not e['equipment'] or 7 in e['equipment']:
            hints=sorted(set(re.findall(r'\b(?:bench|box|wall|chair|barbell|dumbbells?|kettlebells?|resistance band|pull-up bar|ławce|ławka|sztangę|drążku|ściany|hantle)\b',t['description'].lower())))
            if hints:
                flags.append(dict(exercise=t['exercise'],translation=i,sprzet=e['equipment'] or ['nieokreślony'],sygnaly=hints))
    credits=[]
    for i,id in W.items():
        t=tr[i]
        e=ex[t['exercise']]
        require(t['description'] and t['license'] in lic and e['license'] in lic,i)
        rows[id]['wger_tlumaczenie_id'].append(i)
        a=dict(id=id,exercise=t['exercise'],uuid=e['uuid'],translation=i,translation_uuid=t['uuid'],sprzet=[eq[k]['name'] for k in e['equipment']])
        for prefix,item in [('ruch',e),('tekst',t)]:
            a[prefix+'_licencja']=lic[item['license']]['short_name']
            a[prefix+'_link']=lic[item['license']]['url']
            a[prefix+'_autor']=item['license_author']
        credits.append(a)
    validate(rows)
    stats=dict(one=SHA,one_id=len([r for r in rows.values() if r['katalog']=='One + Studio']),studio_id=len(rows)-len(lines('lab.txt')),
               katalog=len(rows),cele=Counter(r['cel'] for r in rows.values()),bez_sprzetu=sum(not r['wymaga'] for r in rows.values()),
               free=len(f),free_alias=len(F),ryzyka=len(risks),wger=len(ex),tlumaczenia=len(tr),wger_alias=len(W),wger_sygnaly=len(flags),
               licencje={name:Counter(lic[x['license']]['short_name'] for x in source.values()) for name,source in [('ruch',ex),('tekst',tr)]},
               radar=pilot(args.zip,f) if args.zip else 'NOT TESTED')
    out.mkdir()
    save(out/'katalog.json',list(rows.values()))
    table(out/'katalog.csv',list(rows.values()))
    table(out/'wger.csv',credits)
    table(out/'wger-sprzet.csv',flags)
    table(out/'sprzet.csv',risks)
    save(out/'bilans.json',stats)
    print(json.dumps(stats,ensure_ascii=False))
if __name__=='__main__':main()
