// Dwie przeglądarki i jeden serwer domu, dla prób. Nic w produkcie tego nie importuje.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {totp} from '../convergence/wydawca-probny.mjs'
import {uruchom} from './start.mjs'
export const DZIEN=86400000
export const miejsce=t=>{const d=mkdtempSync(join(tmpdir(),'prywatne-')),po=[];t.after(async()=>{for(const f of po.reverse())await f();rmSync(d,{recursive:true,force:true})});t.po=f=>po.push(f);return d}
// Przeglądarka jednej osoby: rozmawia z wydawcą i z One tak samo jak ekran.
export function osoba(s,w){
  const k={klucz:w.kluczPubliczny},o={
    async konto(sciezka,{metoda='POST',tresc,zeton,naglowki={}}={}){const r=await fetch(s.adresLogowania+sciezka,{method:metoda,headers:{apikey:k.klucz,'content-type':'application/json',origin:s.adres,...(zeton?{authorization:'Bearer '+zeton}:{}),...naglowki},...(tresc?{body:JSON.stringify(tresc)}:{})});return {s:r.status,j:await r.json().catch(()=>null)}},
    async v1(typ,q={},sesja){const r=await fetch(s.adres+'/v1',{method:'POST',headers:{origin:s.adres,'content-type':'application/json'},body:JSON.stringify({typ,q,...(sesja??{})})});return {s:r.status,j:await r.json().catch(()=>null)}},
    async zaloz(nazwa,haslo){const r=await o.konto('/konta',{tresc:{nazwa,haslo}});assert.equal(r.s,200,JSON.stringify(r.j));Object.assign(o,{login:r.j.login,haslo,odzyskanie:r.j.kod,nazwa});return o.wejdz(true)},
    async zeton(){
      const r=await o.konto('/token?grant_type=password',{tresc:{email:o.login,password:o.haslo}})
      assert.equal(r.s,200,JSON.stringify(r.j))
      let j=r.j
      if(o.sekret){const c=await o.konto('/factors/'+j.user.factors[0].id+'/challenge',{tresc:{},zeton:j.access_token}),v=await o.konto('/factors/'+j.user.factors[0].id+'/verify',{tresc:{challenge_id:c.j.id,code:totp(o.sekret,s.zegar())},zeton:j.access_token});assert.equal(v.s,200,JSON.stringify(v.j));j=v.j}
      return j.access_token
    },
    async wejdz(nowa=false,rola='zawodnik'){
      const dowod=o.ostatni=await o.zeton(),w=await o.v1('wejscie',nowa?{typ:'zarejestruj',dostawca:'biegamy',dowod,nazwa:o.nazwa}:{typ:'zaloguj',dostawca:'biegamy',dowod})
      assert.equal(w.s,200);Object.assign(o,{id:w.j.konto,tozsamosc:w.j.zeton})
      return o.rola(rola)
    },
    async rola(rola){const r=await o.v1('wejscie',{typ:'wejdz',zeton:o.tozsamosc,org:'dom',rola});assert.equal(r.s,200,rola);o.sesja={sesja:r.j.sesja};return o},
    async surowo(typ,q={}){const k=await o.v1('kontekst',{},o.sesja);return o.v1(typ,q,{...o.sesja,rewizja:k.j?.rewizja})},
    async ok(typ,q={}){const r=await o.surowo(typ,q);assert.equal(r.s,200,o.nazwa+' '+typ+' '+JSON.stringify(r.j));return r.j},
    gen:q=>o.v1('wejscie',{typ:'polecenie',zeton:o.tozsamosc,org:'dom',rola:o.jakoTrener?'trener':'zawodnik',q}),
    dom:async q=>{const r=await o.v1('wejscie',{zeton:o.tozsamosc,...q});assert.equal(r.s,200,JSON.stringify(q));return r.j},
    async telefon(){const z=await o.zeton(),f=(await o.konto('/factors',{tresc:{factor_type:'totp',friendly_name:'Telefon'},zeton:z})).j,c=(await o.konto('/factors/'+f.id+'/challenge',{tresc:{},zeton:z})).j,v=await o.konto('/factors/'+f.id+'/verify',{tresc:{challenge_id:c.id,code:totp(f.totp.secret,s.zegar())},zeton:z});assert.equal(v.s,200);o.sekret=f.totp.secret}
  }
  return o
}
export async function domowy(t,{dom=miejsce(t),start=Date.parse('2026-12-29T17:00:00Z'),...opcje}={}){
  let s=null
  // Dziennik i kalendarz czytają zegar komputera, więc przesuwamy cały zegar, a nie tylko logowanie.
  try{t.mock.timers.enable({apis:['Date'],now:start})}catch{t.mock.timers.setTime(start)}
  const zegar=()=>Date.now(),swiat={dom,zegar,log:[],minelo(ms){t.mock.timers.setTime(Date.now()+ms)},na(ms){t.mock.timers.setTime(ms)},
    async wstan(){s=await uruchom(dom,{port:0,portLogowania:0,zegar,commit:'proba',pisz:x=>swiat.log.push(x),...opcje});Object.assign(swiat,{adres:s.adres,adresLogowania:s.adresLogowania,s});return swiat},
    async stop(){const x=s;s=null;if(x)await x.stop()},osoba:()=>osoba(swiat,s.wydawca)}
  t.po(()=>swiat.stop())
  return swiat.wstan()
}
export const wpis=(o,utc,metry,czas,wersja=0)=>o.ok('zapiszReczny',{utc,metry,czas,wersja,potwierdzam:true})
export const treningi=async(o,cel)=>(await o.ok('treningi',cel?{cel}:{})).wpisy

