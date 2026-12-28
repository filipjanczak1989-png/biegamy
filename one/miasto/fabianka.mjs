import {dane} from '../dane.mjs'
import {osoby as profileProby} from './identity-db.mjs'
import {mkdirSync,existsSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {homedir} from 'node:os'
import test from 'node:test'
import {srodowisko} from '../convergence/srodowisko.mjs'
import {SYSTEM} from '../genesis/genesis.mjs'
const nazwy=['Ulica Fabianka','Aleja Lipowa','Słoneczny Trakt','Ulica nad Wodą','Cichy Zakątek','Tęczowe Wzgórze','Ścieżka Brzozowa','Mostowa','Ulica Klonowa','Aleja Parkowa','Złote Piaski','Aleja Kasztanowa','Ulica Źródlana','Zielony Szlak','Wiosenna','Ulica Widokowa','Aleja Dębowa','Pogodna','Droga Leśna','Ulica Poranna']
export function proba(i,org='bm'){
 return {org,id:i?'trakt-'+i:'fabianka',d:{
  nazwa:nazwy[i]||'Aleja '+(i+1),organizator:'Klub laboratoryjny',opis:i?'Fikcyjna inicjatywa sąsiedzka.':'Symboliczne miejsce wspólnego biegu. Wszystkie liczby są syntetyczne.',
  rodzaj:'Społeczna',aktywnosc:'Biegi One',celM:100000,limitM:30000,start:'2026-12-01',koniec:'2026-12-31',
  prywatnosc:'Organizacja · od 3 osób',miejsce:i,styl:['Bursztyn','Laguna','Śliwka','Las'][i%4],znak:['Serce','Liść','Flaga','Słońce'][i%4]}}
}
export async function miasto(t,n=5,katalogProby=null,zweryfikowane,soul=false,grupy=0,identity=false,director=false,probaTygodnia=null){
 t.mock.timers.enable({apis:['Date'],now:probaTygodnia?.start??Date.parse('2026-12-23T12:00:00Z')})
 const ulica={...proba(0),director,archiwumDemo:identity&&!director&&process.argv[2]!=='produkt',identity,soul,zweryfikowane,nazwa:nazwy[0],okno:{start:'2026-12-01',koniec:'2026-12-31'},siec:Array.from({length:n},(_,i)=>proba(i))}
 const powrot=katalogProby&&existsSync(join(katalogProby,'gotowe'))
 const s=srodowisko(t,{ulica,katalogProby,wzorzec:director?dane:undefined,beta:'Zamknięta Beta'})
 const osoby={b2:[5,8,10,6,12,8,9,6],s1:[10],solo:[12]}
 for(let i=1;i<=grupy;i++)for(let j=0;j<3;j++)osoby['g'+i+'k'+j]=[3+j]
 if(identity)for(const [i,n] of [2,5,10,42.195,25,5,0,0,4,10,20,20,10].entries())osoby['id'+i]=n?[n]:[]
 // id0 jako jedyne łączy brak wpisów One z zerowym archiwum Identity i brakiem publicznego profilu.
 if(probaTygodnia)osoby.id0=[]
 let g=await s.start(powrot?undefined:g=>{
  for(const id of ['op','ewa','jan','ola','trener',...Object.keys(osoby)])g.utworzKonto(SYSTEM,{id,nazwa:director&&id.startsWith('id')?profileProby[Number(id.slice(2))][0]:'Próba '+id})
  g.nadajRole(SYSTEM,{org:'platforma',konto:'op',rola:'operator'})
  g.utworzOrganizacje('op',{id:'bm',nazwa:'Klub testowy',wlasciciel:'ewa'})
  g.utworzOrganizacje('op',{id:'inne',nazwa:'Drugi klub',wlasciciel:'jan'})
  g.nadajRole('ewa',{org:'bm',konto:'trener',rola:'trener'})
  for(const konto of [...Object.keys(osoby),'ola'])g.nadajRole('ewa',{org:'bm',konto,rola:'zawodnik'})
  if(director)for(let i=0;i<(probaTygodnia?.osob??30);i++){
    const zawodnik=probaTygodnia&&i===0?'id7':'grupa'+i
    if(zawodnik!=='id7')g.utworzKonto(SYSTEM,{id:zawodnik,nazwa:'Zawodnik '+String(i+1).padStart(2,'0')})
    if(zawodnik!=='id7')g.nadajRole('ewa',{org:'bm',konto:zawodnik,rola:'zawodnik'})
    g.polaczZTrenerem('ewa',{org:'bm',zawodnik,trener:'trener'})
    g.udzielZgody(zawodnik,{org:'bm',odbiorca:'trener',zakresy:['plan','treningi'],tekst:'proba-zgody'})
  }
  if(identity)g.nadajRole('ewa',{org:'bm',konto:'id9',rola:'trener'})
 })
 let ja
 for(const [id,biegi] of Object.entries(osoby)){
  const u=await s.zaloguj(id,'bm','zawodnik')
  if(id==='b2')ja=u
  if(powrot)continue
  for(const [i,d] of biegi.entries())await s.ok('zapiszReczny',{utc:Date.UTC(2026,11,3+i*2,8),metry:Math.round(d*1000),czas:Math.round(d*330),wersja:i,potwierdzam:true},u)
  if(id.startsWith('id'))continue
  await s.ok('udzialUlica',{op:'dolacz',id:id.startsWith('g')?'trakt-'+id.slice(1,-2):'fabianka',wersja:1,zgoda:true},u)
 }
 const admin=await s.zaloguj('ewa','bm','wlasciciel')
 if(katalogProby&&!powrot)writeFileSync(join(katalogProby,'gotowe'),'1')
 return {s,ja,admin,g}
}
if(process.argv[1]===import.meta.filename)test('Miasto · syntetyczne organizacje',async t=>{
 const director=process.argv[2]==='director'
 const odbior=director||process.argv[2]==='produkt'
 const identity=odbior||process.argv[2]==='identity'
 const n=identity?5:Number(process.argv[2]||5)
 if(![1,5,10,20,100,500].includes(n))throw Error('Do wyboru 1, 5, 10, 20, 100 lub 500')
 const dir=join(homedir(),'.biegamy-lab',director?'director-v1':odbior?'produkt-v1':identity?'identity-v1':'soul-v1-'+n)
 mkdirSync(dir,{recursive:true,mode:0o700})
 const nowa=!existsSync(join(dir,'gotowe'))
 const {s,ja,admin}=await miasto(t,n,dir,null,true,0,identity,director)
 for(const u of [ja,admin]){
  const a=await s.ok('udzialUlica',{op:'plan'},u)
  if(nowa&&a.ulice[0].metry!==86000)throw Error('Wymagana próba 86 km')
 }
 await s.her(ja,{typ:'sport'})
 if(odbior&&nowa){
   // Wyłącznie konta fikcyjne utworzone powyżej, przez ten sam port co w przeglądarce.
   const para=[]
   for(const [konto,nazwa] of [['id10','Filip'],['id11','Kasia']]){
     const u=await s.zaloguj(konto,'bm','zawodnik')
     const {kto}=await s.her(u,{typ:'profil',klucz:'profil',nazwa,widok:'publiczny'})
     const dane=await s.ok('udzialUlica',{op:'id-czytaj'},u)
     await s.ok('udzialUlica',{op:'id-zapisz',wersja:dane.wersja,profil:{...dane.profil,alias:nazwa}},u)
     para.push({u,kto})
   }
   const [f,k]=para
   if(director){
     for(const [id,nazwa,tekst] of [
       [1,'Maja','Pierwszy miesiąc biegania. Moja pierwsza piątka jest już w dzienniku!'],
       [3,'Leon','Po kilku sezonach na asfalcie wracam na leśne ścieżki.'],
       [5,'Iga','Drugi sezon triathlonu. Kto ma ochotę na rower w weekend?'],
       [8,'Witek','Wracam po przerwie. Zaczynam od krótkich spacerów.']
     ]){
       const u=await s.zaloguj('id'+id,'bm','zawodnik')
       const {kto}=await s.her(u,{typ:'profil',klucz:'profil',nazwa,widok:'publiczny'})
       if(id!==8)for(const osoba of para){
         await s.her(osoba.u,{typ:'zapros',id:kto,klucz:'zapros'+id})
         await s.her(u,{typ:'akceptuj',id:osoba.kto,klucz:'tak'+osoba.kto})
       }
       await s.her(u,{typ:'post',klucz:'wpis',widok:'znajomi',tresc:tekst})
     }
     for(const konto of ['id1','id3','id10','id11','id5']){
       const u=await s.zaloguj(konto,'bm','zawodnik')
       for(const [wersja,data] of ['2026-12-23','2026-12-24'].entries())await s.ok('wlasnyTrening',{id:null,wersja,data,typ:wersja?'Spokojny bieg':'Długi bieg',metry:wersja?4000:konto==='id10'?20000:6000,opis:wersja?'Pętla w parku':'Pierwsze 10 minut spokojnie, w tempie rozmowy.'},u)
     }
   }
   await s.her(f.u,{typ:'zapros',klucz:'razem',id:k.kto})
   await s.her(k.u,{typ:'akceptuj',klucz:'zgoda',id:f.kto})
   await s.her(k.u,{typ:'post',klucz:'rozgrzewka',widok:'znajomi',tresc:'W sobotę wracam na leśną pętlę. Kto biegnie ze mną?'})
 }
 console.log(s.adres()+'/')
 console.log('Ulica Fabianka · dane syntetyczne · '+n+' ulic. Ctrl+C kończy próbę.')
 await new Promise(resolve=>process.once('SIGINT',resolve))
})
