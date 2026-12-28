// Świat do prób Studio OS: dwa studia, ludzie w każdej roli i zegar, który próba może przestawić. Same dane zmyślone.
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {SYSTEM} from '../genesis/genesis.mjs'
import {srodowisko} from '../convergence/srodowisko.mjs'
import {dodajDni} from './wspolne.mjs'

export const klucz=()=>randomBytes(16).toString('hex')
// Poniedziałek 4 stycznia 2027, 10:00 w Polsce.
export const START=Date.parse('2027-01-04T10:00+01:00'),DZIS='2027-01-04',dzien=n=>dodajDni(DZIS,n)
export async function swiat(t,{osoby=5,drugie=false,beta=null,nazwy={},nazwa='Studio Las',serwer={}}={}){
  t.mock.timers.enable({apis:['Date'],now:START})
  const s=srodowisko(t,{docelowy:true,beta,...serwer}),x={s,z:{},g:await s.start()}
  const role={wiola:'wlasciciel',max:'pracownik',rita:'pracownik',tomek:'trener',serwis:'pracownik',...Object.fromEntries(Array.from({length:osoby},(_,i)=>['k'+(i+1),'zawodnik']))}
  const org={}
  async function zaloz(id,nazwa,kto,zespol){
    await s.toz(x.z[kto],{typ:'zaloz',id,nazwa,rodzaj:'studio',klucz:'org'})
    org[kto]=id
    for(const o of zespol){
      await s.cmd(x.z[kto],id,'wlasciciel',{typ:'zapros',konto:o,rola:role[o],klucz:'z'+o})
      await s.toz(x.z[o],{typ:'odpowiedz',org:id,rola:role[o],tak:true,klucz:'z'+o})
      org[o]=id
    }
  }
  if(drugie)Object.assign(role,{wera:'wlasciciel',obca:'zawodnik'})
  for(const id in role)x.z[id]=await s.zarejestruj(id,nazwy[id]??'Osoba '+id.toUpperCase())
  await zaloz('las',nazwa,'wiola',Object.keys(role).filter(r=>!['wiola','wera','obca'].includes(r)))
  if(drugie)await zaloz('bor','Studio Bór','wera',['obca'])
  const sesje=new Map()
  x.sesja=async(id,o=org[id],rola=role[id])=>{
    const k=id+o+rola
    if(!sesje.has(k))sesje.set(k,(await s.toz(x.z[id],{typ:'wejdz',org:o,rola})).sesja)
    return sesje.get(k)
  }
  x.proba=async(id,typ,q={},o,rola)=>s.post('studioOs',{typ,...q},typeof id==='string'?await x.sesja(id,o,rola):id)
  x.os=async(id,typ,q)=>{
    const r=await x.proba(id,typ,q)
    assert.equal(r.s,200,id+' '+typ+' '+JSON.stringify(q??{})+' → '+r.s+' '+r.j?.opis)
    return r.j
  }
  x.odmowa=async(kod,id,typ,q,opis)=>{
    const r=await x.proba(id,typ,q)
    assert.equal(r.s,kod,id+' '+typ+' '+JSON.stringify(q??{})+' → '+r.s+' '+(r.j?.opis??''))
    if(opis)assert.match(r.j.opis,opis)
  }
  // Czas: przesuwa się tylko do przodu. Sesje po długim skoku wygasają, więc każdy wchodzi od nowa.
  x.czas=async(d,g='10:00')=>{
    const teraz=Date.now(),do_=Date.parse(d+'T'+g+(d>='2027-03-28'&&d<'2027-10-31'?'+02:00':'+01:00'))
    assert.ok(do_>=teraz,'zegar cofnięty')
    t.mock.timers.setTime(do_)
    if(do_-teraz>240000){
      sesje.clear()
      for(const id in x.z)x.z[id]=await s.zetonDla('sub-'+id)
    }
  }
  // Zmiana pakietu zamyka otwarte sesje organizacji.
  x.odNowa=()=>sesje.clear()
  x.restart=async()=>{
    await s.stop();x.g=await s.start();sesje.clear()
    for(const id in x.z)x.z[id]=await s.zetonDla('sub-'+id)
  }
  x.operator=async()=>{
    if(!x.z.nadzor){x.z.nadzor=await s.zarejestruj('nadzor','Nadzór');role.nadzor='operator';org.nadzor='platforma';x.g.nadajRole(SYSTEM,{org:'platforma',konto:'nadzor',rola:'operator'})}
    return 'nadzor'
  }
  x.zespol=async()=>{
    const p=await x.os('wiola','personel')
    for(const [konto,funkcja] of [['max','manager'],['rita','recepcja'],['serwis','technik'],['tomek','trener']])await x.os('wiola','przypiszPersonel',{konto,funkcja,lokalizacje:['a'],wersja:p.find(o=>o.konto===konto).wersja})
  }
  x.karnet=async(konto,{typ='czasowy',dni=30,wejscia,obejmuje='wszystko',od}={})=>{
    const nazwa=[typ,dni,wejscia??'',obejmuje].join(' ').replace(/ +/g,' '),jest=(await x.os('wiola','oferta')).find(p=>p.nazwa===nazwa)
    const produkt=jest?.id??(await x.os('wiola','produkt',{nazwa,rodzaj:typ,dni,obejmuje,...(wejscia?{wejscia}:{})})).id
    return x.os('rita','wydajKarnet',{klucz:klucz(),konto,produkt,...(od?{od}:{})})
  }
  x.zajecia=async(q={})=>{
    const {wzor}=await x.os('wiola','zaplanuj',{nazwa:'Interwały',godzina:'18:00',miejsce:'a',limit:3,rodzaj:'grupowe',minuty:60,od:DZIS,tygodnie:1,...q})
    return wzor+'-'+(q.od??DZIS)
  }
  x.zapisz=async(konto,zajecia)=>s.ok('zapiszMnie',{zajecia,cykl:(await x.os(konto,'kalendarz',{od:zajecia.slice(-10),do:zajecia.slice(-10)})).find(z=>z.id===zajecia).cykl},await x.sesja(konto))
  x.wejdz=async konto=>x.os('rita','wpusc',{odprawa:(await x.os('rita','odprawa',{konto,miejsce:'a'})).odprawa})
  x.sprzedaj=async(konto,produkt,q={})=>x.os('rita','sprzedaz',{klucz:klucz(),konto,produkt,...q})
  x.produkt=async(q={},cennik=null)=>{
    const {id}=await x.os('wiola','produkt',{nazwa:'Open',rodzaj:'czasowy',dni:30,obejmuje:'wszystko',cena:10000,...q})
    if(cennik)await x.os('wiola','zapiszCennik',{produkt:id,kategoria:'open',vat:'23',wersja:0,...cennik})
    return id
  }
  // Urządzenie z żetonem i własnym licznikiem zdarzeń.
  x.maszyna=async(rola,stanowisko)=>{
    const {id}=await x.os('wiola','dodajUrzadzenie',{rola,nazwa:rola+' '+klucz().slice(0,4),lokalizacja:'a',...(stanowisko?{stanowisko}:{})}),{kod}=await x.os('wiola','parujUrzadzenie',{id}),{zeton}=(await s.surowe('urzadzenie',{wersja:1,paruj:kod})).j
    let nr=0
    const u={id,proba:(zdarzenie,dane={},odcinek)=>s.surowe('urzadzenie',{wersja:1,zeton,nr:++nr,zdarzenie,dane,odcinek})}
    u.slij=async(...a)=>{const w=await u.proba(...a);assert.equal(w.s,200,a[0]+' → '+w.s+' '+w.j?.opis);return w.j}
    return u
  }
  x.stanowisko=async(nazwa='Bieżnia 1',rodzaj='bieznia')=>(await x.os('wiola','stanowisko',{sala:'a-1',nazwa,rodzaj})).id
  await x.zespol()
  return x
}
