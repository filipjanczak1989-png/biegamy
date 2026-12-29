import {createHash,randomBytes,randomInt} from 'node:crypto'
import {AsyncLocalStorage} from 'node:async_hooks'
import {existsSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import {dostawcaTestowy} from '../genesis/uwierzytelnienie.mjs'

// Połączone telefony. Zaproszenie jest jednorazowe, żyje dwie minuty i należy do jednej osoby. Telefon dostaje za nie znak urządzenia:
// losowy, w ciasteczku, którego strona nie może odczytać. Tutaj leży tylko jego skrót, więc z pliku nikt nie wejdzie na konto.
// Hasło, sekret i kod z aplikacji nie wychodzą z serwera do telefonu w żadnej odpowiedzi.
export const PROFILE=Object.freeze(['filip','kasia'])
export const ZAPROSZENIE_MS=120000,URZADZENIE_MS=30*86400000,URZADZEN_NA_OSOBE=5,PROB_NA_MINUTE=8
const ZNAKI='ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const skrot=t=>createHash('sha256').update(t).digest('hex'),czysty=k=>String(k).toUpperCase().replace(/[^A-Z0-9]/g,'')
const odmowa=()=>Object.assign(Error('Odmowa parowania'),{odmowa:true})
export function parowanie({teraz=Date.now,plik=null}={}){
  const kontekst=new AsyncLocalStorage(),kody=new Map(),urzadzenia=new Map(),nieudane=[]
  if(plik&&existsSync(plik))for(const u of JSON.parse(readFileSync(plik,'utf8')))if(PROFILE.includes(u.id)&&/^[a-f0-9]{64}$/.test(u.skrot))urzadzenia.set(u.skrot,u)
  function zapisz(){
    if(!plik)return
    writeFileSync(plik+'.nowy',JSON.stringify([...urzadzenia.values()],null,1)+'\n',{mode:0o600})
    renameSync(plik+'.nowy',plik)
  }
  const wazne=(mapa,klucz)=>{
    const x=mapa.get(klucz)
    if(x&&x.do>teraz())return x
    if(mapa.delete(klucz)&&mapa===urzadzenia)zapisz()
  }
  const urzadzenie=znak=>typeof znak==='string'&&/^[\w-]{43}$/.test(znak)?wazne(urzadzenia,skrot(znak)):undefined
  function zapros(id){
    if(!PROFILE.includes(id))throw Error('Profil poza próbą')
    for(const [k,v] of kody)if(v.id===id)kody.delete(k)
    const kod=Array.from({length:10},()=>ZNAKI[randomInt(ZNAKI.length)]).join('')
    kody.set(skrot(kod),{id,do:teraz()+ZAPROSZENIE_MS})
    return kod.slice(0,5)+'-'+kod.slice(5)
  }
  // Zgadywanie: po ośmiu złych kodach w minucie wszystkie zaproszenia przepadają i trzeba poprosić o nowe.
  function chybione(){
    const t=teraz()
    while(nieudane.length&&nieudane[0]<=t-60000)nieudane.shift()
    nieudane.push(t)
    if(nieudane.length>=PROB_NA_MINUTE)kody.clear()
  }
  function potwierdz(kod,id,{nazwa='Telefon'}={}){
    const klucz=skrot(czysty(kod)),wpis=wazne(kody,klucz)
    kody.delete(klucz)
    if(!wpis||id!==undefined&&wpis.id!==id){chybione();throw odmowa()}
    const moje=[...urzadzenia].filter(([,u])=>u.id===wpis.id).sort((a,b)=>a[1].od-b[1].od)
    for(const [k] of moje.slice(0,Math.max(0,moje.length-URZADZEN_NA_OSOBE+1)))urzadzenia.delete(k)
    const znak=randomBytes(32).toString('base64url'),t=teraz()
    urzadzenia.set(skrot(znak),{nr:randomBytes(6).toString('hex'),skrot:skrot(znak),id:wpis.id,nazwa,od:t,do:t+URZADZENIE_MS})
    zapisz()
    return znak
  }
  // Odwołanie działa od razu: następne żądanie telefonu jest odmową, także w trakcie rozmowy z Wiesławem.
  const usun=ktore=>{
    const ile=urzadzenia.size
    for(const [k,u] of urzadzenia)if(ktore(u))urzadzenia.delete(k)
    if(ile!==urzadzenia.size)zapisz()
    return ile-urzadzenia.size
  }
  const wyloguj=id=>{for(const [k,v] of kody)if(v.id===id)kody.delete(k);return usun(u=>u.id===id)}
  const odwolaj=nr=>usun(u=>u.nr===nr)===1
  const rozlacz=znak=>usun(u=>u.skrot===skrot(String(znak)))===1
  function wniosek(znak,fn){
    if(!urzadzenie(znak))throw Error('Brak sesji')
    return kontekst.run(znak,fn)
  }
  const obecne=()=>urzadzenie(kontekst.getStore())
  const osoby=konta=>{const id=obecne()?.id;return id?konta.filter(k=>k.konto===id):[]}
  // Znak dla wewnętrznych wywołań tego samego serwera (Wiesław pyta One). Nie wychodzi poza ten komputer.
  function doOne(){
    if(!obecne())throw Error('Brak sesji')
    return kontekst.getStore()
  }
  const lista=()=>[...urzadzenia.keys()].map(k=>wazne(urzadzenia,k)).filter(Boolean).map(({nr,id,nazwa,od,do:koniec})=>({nr,id,nazwa,od,do:koniec}))
  // Dowód wejścia na konto: jednorazowy, tylko dla osoby, do której należy ten telefon.
  // „kiedy” to chwila parowania, więc usunięcie konta i kopia danych wymagają świeżego zaproszenia, a nie samego trzymania telefonu w ręku.
  const {wystaw,sprawdz}=dostawcaTestowy({zegar:teraz,odbiorca:'telefon'})
  const dostawca={nazwa:'telefon',laboratoryjny:true,publiczne:{parowanie:true},sprawdz(dowod){
    const w=sprawdz(dowod)
    if(!w)return null
    const {podmiot:konto,...reszta}=w
    return {konto,...reszta}
  }}
  function dowod(){
    const u=obecne()
    return u?wystaw(u.id,{waznosc:35*60000,poziom:'aal2',kiedy:u.od}):null
  }
  return {zapros,potwierdz,wyloguj,odwolaj,rozlacz,wniosek,osoby,doOne,lista,dostawca,dowod}
}
