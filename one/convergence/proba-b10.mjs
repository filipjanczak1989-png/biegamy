// Fabryka do niezależnego odbioru B10 (kontrakt Astry Cloud: one/qa-rc2/B10.md i b10.mjs z gałęzi codex/biegamy-cloud-lab).
// Prawdziwy serwer w trybie docelowym, prawdziwe pliki. Fakty, które ma zawierać kopia, zapisujemy przy ich tworzeniu,
// zanim ktokolwiek poprosi o kopię.
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {srodowisko} from './srodowisko.mjs'
import {daneOsobowe,pozostalosci} from './dane-osobowe.mjs'
import {POTWIERDZENIE} from './tozsamosc.mjs'

const NUMERY={aga:'kagaaaaaaaaaa',jan:'kjanaaaaaaaaa',ola:'kolaaaaaaaaaa',ewa:'kewaaaaaaaaaa',mar:'kmaraaaaaaaaa'}
const NAZWY={polnoc:'Klub Północ',poludnie:'Klub Południe'}
const JPEG=readFileSync(new URL('../widoki/konta.jpg',import.meta.url)).toString('base64')
const skrot=b=>createHash('sha256').update(Buffer.from(b,'base64')).digest('hex').slice(0,16)
const porzadek=lista=>lista.map(z=>JSON.stringify(z)).sort().map(z=>JSON.parse(z))

// Kopia danych jako lista faktów. Nic poza tym, co zapisały sekcje kopii.
function fakty(k){
  const wynik=[],dodaj=(rodzaj,org,co)=>wynik.push({rodzaj,org,co})
  const sekcja=n=>k.dane.filter(s=>s.sekcja===n).flatMap(s=>s.wiersze)
  dodaj('konto',null,k.tozsamosc.konto.nazwa)
  for(const r of k.tozsamosc.role)if(r.stan==='aktywne')dodaj('rola',r.organizacja,r.rola)
  for(const z of k.tozsamosc.zgody)dodaj('zgoda',z.organizacja,z.odbiorca+' '+z.zakres+' '+z.stan)
  for(const p of sekcja('Profil społeczności'))dodaj('profil',p.organizacja,p.nazwa)
  for(const w of sekcja('Wpisy'))dodaj('wpis',w.organizacja,w.tresc)
  for(const w of sekcja('Komentarze'))dodaj('komentarz',w.organizacja,w.tresc)
  for(const f of sekcja('Zdjęcia'))dodaj('zdjęcie',f.organizacja,f.jpeg_base64?skrot(f.jpeg_base64):null)
  return porzadek(wynik)
}

export async function probaB10(t,{syntetyczne}={}){
  if(syntetyczne!==true)throw Error('Fabryka działa wyłącznie na danych syntetycznych')
  const s=srodowisko(t,{docelowy:true}),wzorzec={ola:[],ewa:[]}
  let g=await s.start()
  const z={},sesje=new Map(),podmiot=id=>'qa-'+id
  const zapisz=(kto,rodzaj,org,co)=>wzorzec[kto]?.push({rodzaj,org,co})
  for(const id of Object.keys(NUMERY)){
    z[id]=await s.zarejestruj(NUMERY[id],'Osoba '+id,podmiot(id))
    zapisz(id,'konto',null,'Osoba '+id)
  }
  const cmd=(org,q)=>s.cmd(z.aga,org,'wlasciciel',q)
  for(const org of Object.keys(NAZWY)){
    await s.toz(z.aga,{typ:'zaloz',id:org,nazwa:NAZWY[org],rodzaj:'studio',klucz:'o-'+org})
    for(const [id,rola] of org==='polnoc'?[['ola','zawodnik'],['ewa','zawodnik'],['mar','zawodnik'],['jan','trener']]:[['ola','zawodnik']]){
      await cmd(org,{typ:'zapros',konto:NUMERY[id],rola,klucz:'z-'+org+id})
      await s.toz(z[id],{typ:'odpowiedz',org,rola,tak:true,klucz:'t-'+org+id})
      zapisz(id,'rola',NAZWY[org],rola)
    }
  }
  await cmd('polnoc',{typ:'polacz',zawodnik:NUMERY.ola,trener:NUMERY.jan,klucz:'r'})
  await cmd('polnoc',{typ:'wyznaczModeratora',konto:NUMERY.mar,zakres:'zdjecia',klucz:'m'})
  // Każda sesja próby to osobne logowanie: własna sesja tożsamości i własna sesja One.
  async function wejdz(id,org){
    const zeton=await s.zetonDla(podmiot(id)),{sesja}=await s.toz(zeton,{typ:'wejdz',org,rola:'zawodnik'})
    sesje.set(sesja,{zeton,sesja,konto:NUMERY[id],podmiot:podmiot(id),org})
    return sesja
  }
  for(const zakres of ['plan','treningi']){
    await s.toz(z.ola,{typ:'polecenie',org:'polnoc',rola:'zawodnik',q:{typ:'udziel',odbiorca:NUMERY.jan,zakresy:[zakres],klucz:'zg-'+zakres}})
    zapisz('ola','zgoda',NAZWY.polnoc,'trener 1 '+zakres+' udzielona')
  }
  const a=await wejdz('ola','polnoc'),b=await wejdz('ewa','polnoc'),obca=await wejdz('ola','poludnie'),moderator=await wejdz('mar','polnoc'),druga=await wejdz('ola','polnoc')
  const zdjecia={}
  for(const [id,org,sesja] of [['ola','polnoc',a],['ola','poludnie',obca],['ewa','polnoc',b]]){
    await s.ok('importuj',{},sesja)
    await s.ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},sesja)
    await s.her(sesja,{typ:'profil',nazwa:id+' '+org,widok:'publiczny',klucz:'p'})
    zapisz(id,'profil',NAZWY[org],id+' '+org)
    const tresc='Wpis '+id+' '+org
    const wpis=(await s.her(sesja,{typ:'post',tresc,widok:'publiczny',klucz:'w'})).wpisy.find(w=>w.tresc===tresc)
    zapisz(id,'wpis',NAZWY[org],tresc)
    if(org!=='polnoc')continue
    const rewizja=(await s.ok('kontekst',{},sesja)).rewizja
    const r=await fetch(s.adres()+'/v1/foto',{method:'POST',headers:{origin:s.adres(),'content-type':'application/json'},
      body:JSON.stringify({typ:'heritage',q:{typ:'dodajFoto',jpeg:JPEG,id:wpis.id,klucz:'f'},sesja,rewizja})})
    if(r.status!==200)throw Error('Zdjęcie próbne: '+r.status)
    const foto=(await s.her(moderator,{typ:'kolejka'})).zdjecia[0].id
    await s.her(moderator,{typ:'ocenFoto',id:foto,tak:true})
    zdjecia[id]=wpis.id
  }
  // Serwer zmniejsza zdjęcie przed zapisem, więc wzorcem jest skrót tego, co wydaje autorowi ekran, a nie pliku źródłowego.
  const obraz=async sesja=>{
    const {j,s:status}=await s.post('heritage',{typ:'pokazFoto',id:zdjecia.ola,mini:false},sesja)
    return {status,jpeg:j?.jpeg}
  }
  zapisz('ola','zdjęcie',NAZWY.polnoc,skrot((await obraz(a)).jpeg))
  zapisz('ewa','zdjęcie',NAZWY.polnoc,skrot((await s.her(b,{typ:'pokazFoto',id:zdjecia.ewa,mini:false})).jpeg))
  await s.her(a,{typ:'komentarz',id:zdjecia.ewa,tresc:'Komentarz ola',klucz:'k'})
  zapisz('ola','komentarz',NAZWY.polnoc,'Komentarz ola')

  // Kopia obejmuje całe konto, a nie jedną organizację. Obie sesje tej samej osoby dostają więc te same fakty.
  const oczekiwane=()=>({a:{konto:NUMERY.ola,org:'polnoc',zdarzenia:porzadek(wzorzec.ola)},obca:{konto:NUMERY.ola,org:'poludnie',zdarzenia:porzadek(wzorzec.ola)},
    b:{konto:NUMERY.ewa,org:'polnoc',zdarzenia:porzadek(wzorzec.ewa)}})
  const osoba=id=>sesje.get(id)??{}
  async function eksport(id,q={}){
    const x=osoba(id),r=await s.wejscie({typ:'kopiaDanych',zeton:x.zeton,konto:x.konto,dostawca:'test',dowod:s.dowod(x.podmiot),...q})
    return {status:r.s,...(r.s===200?{dane:{konto:r.j.tozsamosc.konto.numer,org:x.org,zdarzenia:fakty(r.j)}}:{})}
  }
  async function zamknij(id,q={}){
    const x=osoba(id),r=await s.wejscie({typ:'usunKonto',zeton:x.zeton,konto:x.konto,dostawca:'test',potwierdzenie:POTWIERDZENIE,...q})
    return {status:r.s,dane:r.j}
  }
  const ile=(plik,sql,...p)=>{
    const db=new DatabaseSync(plik,{readOnly:true})
    try{return db.prepare(sql).get(...p).n}finally{db.close()}
  }
  async function kontrola(){
    let aktywneSesje=0
    for(const x of [...sesje.values()].filter(x=>x.konto===NUMERY.ola)){
      if((await s.surowe('kontekst',{},x.sesja)).s===200)aktywneSesje++
      if((await s.wejscie({typ:'ja',zeton:x.zeton})).s===200)aktywneSesje++
    }
    const genesis=join(s.katalog,'genesis.sqlite')
    return {aktywneSesje,integralnoscGenesis:g.sprawdz().ok===true,niezgodneZRetencja:pozostalosci(s.pliki,NUMERY.ola).length,
      zamkniecia:ile(genesis,'SELECT count(*) n FROM g_usuniecia'),
      publiczneZdjecia:ile(s.pliki.heritage,'SELECT count(*) n FROM hv_media WHERE autor=? AND obraz IS NOT NULL',NUMERY.ola),
      zgodyAktywne:ile(genesis,`SELECT count(*) n FROM g_zgody z WHERE zawodnik=? AND stan='udzielona' AND wersja=(SELECT max(wersja) FROM g_zgody y
        WHERE y.org=z.org AND y.zawodnik=z.zawodnik AND y.odbiorca=z.odbiorca AND y.zakres=z.zakres)`,NUMERY.ola)}
  }
  return {sesje:{a,b,obca,druga,moderator},oczekiwane,eksport,zamknij,obraz,kontrola,
    potwierdz:id=>s.dowod(osoba(id).podmiot),
    async restart(){await s.stop();g=await s.start()},
    // Dokończenie po awarii robi start serwera. Ta sama usługa uruchomiona drugi raz nie ma już nic do zrobienia.
    wznow:()=>daneOsobowe(g,{pliki:s.pliki}).dokoncz(()=>{}),
    async wejdz(konto){
      const id=Object.keys(NUMERY).find(k=>NUMERY[k]===konto)
      return {status:(await s.wejscie({typ:'zaloguj',dostawca:'test',dowod:s.dowod(podmiot(id))})).s}
    },
    noweB:()=>wejdz('ewa','polnoc')}
}
