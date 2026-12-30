// Kontrakt lokalnej syntezy mowy i odtwarzania nagrań. Poziom kontraktu: żadnego silnika, żadnego dźwięku i żadnej sieci.
// Kolejność źródeł dla jednej wypowiedzi: (1) nagranie z paczki, (2) dźwięk z pamięci podręcznej urządzenia, (3) synteza na urządzeniu, (4) sam tekst na ekranie.
// Nigdy chmura: brak głosu oznacza tekst (KONTRAKT-GLOSU.md, zasada 1).
import {kluczDzwieku} from '../ekonomia/cache.mjs'
export const KONTRAKT_TTS=1
export const METODY=Object.freeze(['dostepny','glosy','mow','przerwij'])
// Silnik zgodny z kontraktem: {dostepny():bool, glosy():[{id,jezyk,lokalny}], mow({mowa,glos}) → Promise<{ms}>, przerwij()}.
// Dla Androida odpowiada mu TextToSpeech z głosem offline (Speaker.kt w NR-04), dla przeglądarki speechSynthesis z głosem localService.
export function sprawdzSilnik(s){
  const b=METODY.filter(m=>typeof s?.[m]!=='function')
  return b.length?['brak metod: '+b.join(', ')]:(s.glosy().some(g=>g.jezyk?.startsWith('pl')&&g.lokalny===true)?[]:['brak polskiego głosu działającego na urządzeniu'])
}
export function atrapaSilnika({glosy=[{id:'pl-lokalny',jezyk:'pl-PL',lokalny:true}],znakMs=65}={}){
  const dziennik=[]
  return {dziennik,dostepny:()=>glosy.length>0,glosy:()=>glosy,async mow({mowa,glos}){dziennik.push({mowa,glos});return {ms:mowa.length*znakMs}},przerwij(){dziennik.push({przerwij:true})}}
}
// Odtwarzacz wypowiedzi dyrygenta. paczka: zbiór ścieżek nagrań obecnych na urządzeniu. pamiec: pamiecPodreczna z ekonomia/cache.mjs.
export function odtwarzacz({silnik=null,paczka=new Set(),pamiec=null,glos='pl-lokalny',wersjaSilnika='1'}={}){
  const stat={nagranie:0,pamiec:0,synteza:0,tekst:0,anulowane:0}
  // Komunikaty czekające na swoją kolej (odtwarzanie po bieżącym). Alarm je kasuje: po sygnale zdrowotnym nie pada już żadna zachęta do wysiłku.
  const oczekujace=[],ZACHETY=['tempo-za-szybko','tempo-za-wolno','tempo-ok','tempo-przyspiesz','interwaly','kilometry','ostatnie-metry','motywacja','pochwala','start','rozgrzewka','marsz']
  return {stat,oczekujace:()=>oczekujace.map(w=>w.id),
    zakolejkuj(w){oczekujace.push(w);return oczekujace.length},
    nastepny:()=>oczekujace.shift()??null,
    // Woła gospodarz, gdy strażnik zgłosi alarm (z rozmowy, z innego urządzenia albo po odczycie zapisu przy starcie).
    alarm(){
      const przed=oczekujace.length
      for(let i=oczekujace.length-1;i>=0;i--)if(ZACHETY.includes(oczekujace[i].kat))oczekujace.splice(i,1)
      stat.anulowane+=przed-oczekujace.length
      silnik?.przerwij?.()
      return przed-oczekujace.length
    },
    async powiedz(w){
      if(w.przerwij)silnik?.przerwij()
      if(w.plik&&paczka.has(w.plik)){stat.nagranie++;return {zrodlo:'nagranie',plik:w.plik}}
      const klucz=kluczDzwieku({mowa:w.mowa,glos,silnik:wersjaSilnika})
      if(pamiec?.wez(klucz,'*')){stat.pamiec++;return {zrodlo:'pamiec',klucz}}
      if(silnik?.dostepny()&&!sprawdzSilnik(silnik).length){
        await silnik.mow({mowa:w.mowa,glos})
        // Do pamięci trafia tylko stały tekst bez danych osoby (brak slotów). Wypowiedź z liczbami biegu jest jednorazowa.
        if(w.plik)pamiec?.zapisz(klucz,'*','dzwiek',{dlugosc:w.mowa.length})
        stat.synteza++
        return {zrodlo:'synteza'}
      }
      stat.tekst++
      return {zrodlo:'tekst'}
    }}
}
