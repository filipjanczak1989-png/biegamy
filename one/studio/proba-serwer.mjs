// Studio z dwoma miesiącami zmyślonej historii do prób w przeglądarce i do pokazu. Prawdziwy serwer One, katalog tymczasowy,
// własny zegar procesu. Pierwsza linia: {url,przesuniecie}. Potem polecenia ze standardowego wejścia, po jednym w linii:
//   sesja k1             uchwyt sesji tej osoby
//   wejscie k1           recepcja wpuszcza tę osobę
//   czas 2027-03-01 18:05  przestawia zegar do przodu i podaje nowe przesunięcie
// Koniec wejścia zamyka serwer i kasuje katalog.
import {createInterface} from 'node:readline'
const Prawdziwy=Date
let przesuniecie=0
globalThis.Date=class extends Prawdziwy{
  constructor(...a){if(a.length)super(...a);else super(Prawdziwy.now()+przesuniecie)}
  static now(){return Prawdziwy.now()+przesuniecie}
}
const {swiat,klucz,dzien}=await import('./swiat-testowy.mjs')
const sprzataj=[],ustaw=v=>{przesuniecie=v-Prawdziwy.now()}
const t={mock:{timers:{enable:({now})=>ustaw(now),setTime:ustaw}},after:f=>sprzataj.push(f)}
const nazwy={wiola:'Wiola Lipska',max:'Maks Dębski',rita:'Rita Wrona',tomek:'Tomek Sowa',serwis:'Sewer Kruk',wera:'Wera Borowa',obca:'Olga Jagoda',...Object.fromEntries(['Hania Lis','Kuba Wilk','Zosia Klon','Adam Brzoza','Ela Jarząb','Piotr Olcha','Marta Wierzba','Jan Grab','Ola Kalina','Igor Modrzew','Basia Topola','Lech Buk'].map((n,i)=>['k'+(i+1),n]))}
const x=await swiat(t,{osoby:12,drugie:true,beta:'Zamknięta Beta',nazwy,nazwa:'Studio Las'}),K=Object.keys(nazwy).filter(k=>/^k\d/.test(k))
if(!process.argv.includes('--puste')){
  const op=await x.operator(),org=(await x.s.ok('platforma',{},await x.sesja(op))).organizacje.find(o=>o.id==='las')
  await x.s.ok('pakiet',{org:'las',pakiet:'plus',wersja:org.wersja},await x.sesja(op))
  x.odNowa()
  await x.os('wiola','lokalizacja',{id:'a',nazwa:'Las · Centrum',adres:'ul. Leśna 1',wersja:1,otwarte:Array(7).fill([360,1320])})
  const o=await x.os('wiola','obiekt'),sala=o.sale[0].id
  for(const [nazwa,rodzaj] of [['Bieżnia 1','bieznia'],['Bieżnia 2','bieznia'],['Rower 1','rower'],['Smart Mirror','lustro']])if(!o.stanowiska.some(s=>s.nazwa===nazwa))await x.os('wiola','stanowisko',{sala,nazwa,rodzaj})
  const st=(await x.os('wiola','obiekt')).stanowiska
  const zaj=(nazwa,godzina,za,limit,q={})=>x.os('wiola','zaplanuj',{nazwa,godzina,miejsce:'a',limit,rodzaj:'grupowe',minuty:60,od:dzien(za),tygodnie:12,...q})
  const wz=[[await zaj('Interwały z Tomkiem','18:00',0,8,{prowadzacy:'tomek',scenariusz:'minutowki'}),0,'17:50'],[await zaj('Wspólna trasa','18:30',1,10,{prowadzacy:'czeslaw',scenariusz:'wspolna-trasa'}),1,'18:20'],[await zaj('Siła dla biegaczy','19:00',3,6,{prowadzacy:'tomek',scenariusz:'sila-podstawy'}),3,'18:50'],[await zaj('Sobotnia mobilność','10:00',5,8,{scenariusz:'mobilnosc-20'}),5,'09:50']]
  const karty=[]
  for(const q of [{nazwa:'Start na dwa miesiące',rodzaj:'czasowy',dni:64},{nazwa:'Kwartał bez limitu',rodzaj:'czasowy',dni:90},{nazwa:'24 wejścia',rodzaj:'wejsciowy',dni:90,wejscia:24}])karty.push((await x.os('wiola','produkt',{obejmuje:'wszystko',...q})).id)
  for(const [i,k] of K.entries())await x.os('rita','wydajKarnet',{klucz:klucz(),konto:k,produkt:karty[i<2?0:i<9?1:2]})
  // Zmienność z małego generatora, żeby każdy przebieg dawał te same liczby.
  let ziarno=7
  const los=()=>(ziarno=ziarno*16807%2147483647)/2147483647
  for(let tydz=0;tydz<8;tydz++)for(const [w,za,godz] of wz){
    const d=dzien(7*tydz+za),limit=[8,10,6,8][wz.findIndex(y=>y[0]===w)]
    await x.czas(d,godz)
    const ida=K.filter((k,i)=>(k!=='k7'||tydz<4)&&(k!=='k11'||tydz>5)&&los()<.75-.04*i).slice(0,limit)
    for(const konto of ida){
      await x.os('rita','rezerwujDla',{zajecia:w.wzor+'-'+d,konto,cykl:0})
      if(los()<.92)await x.os('rita','obecnosc',{zajecia:w.wzor+'-'+d,konto})
    }
    const luz=K.filter(k=>!ida.includes(k)&&k!=='k7'&&k!=='k12').slice(tydz%3,tydz%3+2)
    for(const [i,konto] of luz.entries()){
      const godzina=String(Math.ceil((Number(godz.slice(0,2))*60+Number(godz.slice(3)))/60)).padStart(2,'0')+':00',rez=klucz()
      if(za!==5&&za!==1){await x.os('rita','odprawa',{miejsce:'a',konto}).then(p=>p.wolne&&x.os('rita','wpusc',{odprawa:p.odprawa}));continue}
      await x.os('rita','zarezerwujStanowisko',{klucz:rez,konto,stanowisko:st[i].id,dzien:d,od:godzina,minuty:60})
      const p=await x.os('rita','odprawa',{miejsce:'a',konto})
      await x.os('rita','wpusc',{odprawa:p.odprawa,rezerwacja:rez})
    }
  }
  await x.czas(dzien(56),'17:20')
  const dzis=wz[0][0].wzor+'-'+dzien(56)
  for(const konto of ['k1','k2','k3','k4','k5'])await x.os('rita','rezerwujDla',{zajecia:dzis,konto,cykl:0})
  for(const [konto,od,do_] of [['rita','14:00','21:00'],['tomek','17:00','20:30'],['max','09:00','17:00']])await x.os('wiola','dodajZmiane',{konto,lokalizacja:'a',dzien:dzien(56),od,do:do_})
  await x.os('k3','mojeWybory',{wita:true})
  await x.s.ok('wlasnyTrening',{id:null,wersja:0,data:dzien(56),typ:'Spokojny bieg',metry:5000},await x.sesja('k3'))
}
console.log(JSON.stringify({url:x.s.adres(),przesuniecie}))
for await(const l of createInterface({input:process.stdin})){
  const [co,...a]=l.split(' ')
  try{
    if(co==='sesja'){x.z[a[0]]=await x.s.zetonDla('sub-'+a[0]);x.odNowa();console.log(JSON.stringify(await x.sesja(a[0])))}
    else if(co==='czas'){await x.czas(...a);console.log(JSON.stringify(przesuniecie))}
    else if(co==='wejscie'){await x.wejdz(a[0]);console.log('true')}
    else console.log('null')
  }catch(e){console.log(JSON.stringify({blad:String(e.message)}))}
}
for(const f of sprzataj)await f()
