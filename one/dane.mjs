// Dane wymyślone. Limity są wyłącznie wariantami prób, bez cennika.
const pakiet=(id,nazwa,moduly,[zawodnicy,trenerzy,lokalizacje,urzadzenia,asystent])=>({
  id,nazwa,moduly,limity:{zawodnicy,trenerzy,lokalizacje,urzadzenia,asystent}
})
const katalog=[
  pakiet('free','BiegaMy Free',[],[1,0,0,0,0]),
  pakiet('basic','Coach Basic',['coach'],[4,1,1,1,0]),
  pakiet('pro','Coach Pro',['coach','raport'],[20,2,1,3,20]),
  pakiet('studio','Studio',['studio','coach'],[40,5,2,5,50]),
  pakiet('plus','Studio Premium',['studio','coach','raport','marka'],[100,10,5,20,100]),
  pakiet('max','Enterprise',['studio','coach','raport','marka'],[5000,100,50,500,500])
]
const rola=(org,rola,miejsca=['a'])=>({org,rola,miejsca})
const konta=[
  {id:'demo',role:[rola('bm','trener'),rola('bm','zawodnik'),rola('bm','wlasciciel',['a','b']),rola('fit','klub')]},
  {id:'b2',role:[rola('bm','zawodnik')]},
  {id:'recepcja',role:[rola('bm','pracownik')]},
  {id:'solo',role:[rola('klub','trener')]},
  {id:'s1',role:[rola('klub','zawodnik')]},
  {id:'fit',role:[rola('fit','wlasciciel')]},
  {id:'admin',role:[rola('fit','administrator')]},
  {id:'f1',role:[rola('fit','zawodnik')]},
  {id:'operator',role:[rola('platforma','operator')]}
]
function osoba(id,trener,nr,tempo){
  const plan=['Spokojny bieg','Mobilność','Rytmy','Odpoczynek','Bieg ciągły','Odpoczynek','Długi bieg']
  if(nr===2) plan[2]='Spokojny bieg'
  return {id,trener,nazwa:'Zawodnik '+String(nr).padStart(2,'0'),tempo,wersja:1,plan,szkic:null,
    zgoda:true,historia:[],cel:30000,metry:nr===2?[5200,6800]:[8000,4000,9200],tetno:nr===2?null:143}
}
function organizacja(id,nazwa,pakiet,kolor,osoby,urzadzenia){
  const miejsca=[{id:'a',nazwa:'Sala główna'}]
  if(id==='bm') miejsca.push({id:'b',nazwa:'Sala boczna'})
  return {id,nazwa,pakiet,miejsca,osoby,wersja:1,wykorzystane:0,
    marka:{kolor,powitanie:'Miło Cię widzieć!',znak:id.toUpperCase(),podpis:true},
    // Przydział miejsca w sali. Brak połączenia i komend urządzeń.
    stanowiska:id==='bm'?[
      ['bieznia-01','Bieżnia 01'],['bieznia-02','Bieżnia 02'],
      ['rower-01','Rower spinningowy 01'],['rower-02','Rower spinningowy 02'],
      ['orbitrek-01','Orbitrek 01']
    ].map(([id,nazwa])=>({id,nazwa,miejsce:'a',tryb:'ręczny'})):[],
    sprzet:urzadzenia.map((typ,i)=>({typ,miejsce:miejsca[i%miejsca.length].id,id:'u'+i,wersja:'0.1',online:false,generacja:0})),
    wydarzenia:['Otwarty trening klubowy'],
    klienci:osoby.map(a=>({id:a.id,nazwa:a.nazwa,miejsce:'a',wejscia:4})),
    zajecia:[{id:'rano',nazwa:'Mobilność',godzina:'08:30',miejsce:'a',limit:1,lista:[],obecni:[]},
      {id:'wieczor',nazwa:'Stabilizacja',godzina:'17:00',miejsce:'a',limit:6,lista:[],obecni:[]}]}
}
export const dane={katalog,konta,organizacje:[
  organizacja('bm','BiegaMy Studio','plus','#e8561e',[osoba('demo','demo',1,335),osoba('b2','demo',2,385)],['Recepcja','Smart Mirror','Motion Arena']),
  organizacja('klub','Niezależny trener biegowy','pro','#547cde',[osoba('s1','solo',3,370)],['Tablet trenera']),
  organizacja('fit','Przykładowa siłownia','studio','#249777',[osoba('f1','fit',4,320)],['Virtual Ride','Virtual Run'])
]}

// Tylko jawnie uruchomione laboratorium One bez Genesis.
export const laboratoriumFit={dopuszczona:k=>k.rola==='zawodnik'&&konta.some(a=>
  a.id===k.konto&&a.role.some(r=>r.org===k.org&&r.rola===k.rola))}
