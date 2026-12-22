import {wymagaj} from '../genesis/zdarzenia.mjs'

// Dwa wejścia do projektu testowego: zarząd (Management API, żeton dostępu właściciela) i samo logowanie.
// Żeton i klucz tajny żyją tylko w pamięci tego procesu. Nie trafiają do pliku, dziennika ani raportu.
export const ZAKAZANE={afqojgkaveykxbltxzwm:'produkcyjny projekt BiegaMy.run',hgqvhisbaveoawssehpp:'projekt testowy starej aplikacji'}
export function klient({zeton,projekt,zarzad='https://api.supabase.com',strona=null,pobierz=fetch}){
  wymagaj(/^[a-z]{20}$/.test(projekt??''),400,'Numer projektu to 20 małych liter')
  wymagaj(!Object.hasOwn(ZAKAZANE,projekt),403,'Odmowa: to '+ZAKAZANE[projekt])
  wymagaj(typeof zeton==='string'&&zeton.length>20,400,'Brak żetonu dostępu do konta Supabase')
  const adres=strona??'https://'+projekt+'.supabase.co'
  async function zapytaj(url,{metoda='GET',tresc,naglowki={}}={}){
    const r=await pobierz(url,{method:metoda,redirect:'error',signal:AbortSignal.timeout(30000),
      headers:{...(tresc===undefined?{}:{'content-type':'application/json'}),...naglowki},...(tresc===undefined?{}:{body:JSON.stringify(tresc)})})
    const t=await r.text()
    let j=null
    try{j=t?JSON.parse(t):null}catch{}
    return {s:r.status,j}
  }
  // Zarząd: każdy błąd zatrzymuje pracę. Pół ustawionego projektu to nie jest ustawiony projekt.
  async function zarzadzaj(sciezka,o={}){
    const r=await zapytaj(zarzad+'/v1/projects/'+projekt+sciezka,{...o,naglowki:{authorization:'Bearer '+zeton}})
    wymagaj(r.s<300,502,'Supabase odmawia: '+(o.metoda??'GET')+' '+(sciezka||'/')+' '+r.s+' '+String(r.j?.message??'').slice(0,200))
    return r.j
  }
  const sql=(query,read_only=false)=>zarzadzaj('/database/query',{metoda:'POST',tresc:{query,read_only}})
  let klucze=null
  async function wezKlucze(){
    if(klucze)return klucze
    const lista=await zarzadzaj('/api-keys?reveal=true')
    const znajdz=(typ,nazwa)=>lista.find(k=>k.type===typ&&k.api_key)?.api_key??lista.find(k=>k.name===nazwa&&k.api_key)?.api_key
    klucze={publiczny:znajdz('publishable','anon'),tajny:znajdz('secret','service_role')}
    wymagaj(klucze.publiczny&&klucze.tajny,502,'Projekt nie ma klucza publikowalnego albo tajnego')
    return klucze
  }
  return {
    projekt,adres,wydawca:adres+'/auth/v1',zarzadzaj,sql,klucze:wezKlucze,
    // Logowanie tak, jak robi to przeglądarka: klucz publikowalny i ewentualnie żeton osoby.
    async auth(sciezka,tresc,{metoda=tresc===undefined?'GET':'POST',zeton:osoba}={}){
      const {publiczny}=await wezKlucze()
      return zapytaj(adres+'/auth/v1'+sciezka,{metoda,tresc,naglowki:{apikey:publiczny,...(osoba?{authorization:'Bearer '+osoba}:{})}})
    },
    async admin(sciezka,tresc,metoda=tresc===undefined?'GET':'POST'){
      const {tajny}=await wezKlucze()
      return zapytaj(adres+'/auth/v1/admin'+sciezka,{metoda,tresc,naglowki:{apikey:tajny,authorization:'Bearer '+tajny}})
    },
    async tabela(sciezka,osoba){
      const {publiczny}=await wezKlucze()
      return zapytaj(adres+'/rest/v1/'+sciezka,{naglowki:{apikey:publiczny,...(osoba?{authorization:'Bearer '+osoba}:{})}})
    }
  }
}
