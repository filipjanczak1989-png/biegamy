// Studio, Lustro i oddech: prowadzenie głosem rozgrzewki, mobilności, wzmacniania, rozciągania, oddechu i regeneracji.
// Wariant bez kamery jest pełny: kroki przełącza zegar gospodarza albo słowo człowieka („dalej”, „pauza”, „powtórz”, „stop”).
// Nazwy ćwiczeń, składy programów, ustawienia obwodu i fazy oddechu pochodzą z One (js/cwiczenia-nazwy.mjs), żeby nie było drugiego katalogu.
// Zestawy mobilności, rozciągania, regeneracji i spokojnego oddechu są autorskie i czekają na przegląd fizjoterapeuty (doPrzegladu).
// Oddech „wim” (hiperwentylacja) jest pominięty, tak jak u starego Czesława. Kamery, grafiki postaci i robota tu nie ma: są kontrakty.
import '../../js/cwiczenia-nazwy.mjs'
const N=globalThis.BM_CWICZENIA_NAZWY

export const KONTRAKT_STUDIO='wieslaw-studio-v1',KONTRAKT_LUSTRA='wieslaw-lustro-v1',KONTRAKT_ROBOTA='wieslaw-robot-v1'
// Próg pewności odczytu z kamery, taki sam jak w one/studio/lustro.mjs. Poniżej progu powtórzenie się nie liczy.
export const PEWNOSC_LUSTRA=60
const AUTORSKIE={
  mobilnosc:{tytul:'Mobilność przed biegiem',poCo:'Kilka minut ruchu w stawach, żeby pierwsze kilometry nie były sztywne.',cwiczenia:[
    ['krazeniaRamion','Krążenia ramion',30],['krazeniaBioder','Krążenia bioder',30],['wymachyNogi','Wymachy nogi w przód i w tył',30,'noga'],['skretyTulowia','Skręty tułowia w staniu',30],['kociGrzbiet','Koci grzbiet',40],['przysiadPauza','Głęboki przysiad z pauzą',30]]},
  rozciaganie:{tytul:'Spokojne rozciąganie',poCo:'Łagodne rozciąganie po wysiłku. Bez sprężynowania i bez bólu.',cwiczenia:[
    ['lydka','Łydka przy ścianie',30,'noga'],['tylUda','Tył uda w skłonie',30,'noga'],['czworoglowy','Przód uda w staniu',30,'noga'],['posladek','Pośladek, czwórka w leżeniu',30,'noga'],['zginaczBiodra','Zginacz biodra w wykroku',30,'noga'],['bokTulowia','Bok tułowia',20,'strona']]},
  regeneracja:{tytul:'Regeneracja po treningu',poCo:'Wyciszenie po biegu: spokojny ruch, oddech i lekkie rozciąganie.',cwiczenia:[
    ['marszWMiejscu','Spokojny marsz w miejscu',60],['oddechPrzepona','Oddech przeponą',60],['lydka','Łydka przy ścianie',30,'noga'],['tylUda','Tył uda w skłonie',30,'noga'],['posladek','Pośladek, czwórka w leżeniu',30,'noga'],['nogiWyzej','Leżenie z nogami wyżej',120]]}
}
const ODDECHY={...N.oddechFazy,spokojny:{cykle:8,fazy:[['wdech',4],['wydech',6]],autorski:true}}
const NAZWY_ODDECHU={'478':'Oddech 4-7-8',box:'Oddech po kwadracie',spokojny:'Spokojny oddech'}
export const RODZAJE_STUDIO=Object.freeze(['rozgrzewka','mobilnosc','wzmacnianie','rozciaganie','oddech','regeneracja'])
export const OSTRZEZENIE='Jeśli coś zaboli, przerywamy. Powiedz „stop”.',OSTRZEZENIE_ODDECHU='Jak zakręci się w głowie, wróć do zwykłego oddechu.'
// Co człowiek chce robić. Zwraca {rodzaj, program} albo null.
export function rozpoznaj(kanon){
  const t=kanon
  if(!/\b(?:rozgrzewk|rozgrzej|mobiln|rozrusza|rozciag|stretch|oddech|oddycha|uspokoi|wycisz|regenerac|wzmacni|wzmocni|core|brzuch|desk|plank|stabilizac|cwicz|gimnasty|sila nog|gora ciala|pompk)\w*/.test(t))return null
  if(/\b(?:rozgrzewk|rozgrzej)\w*/.test(t))return {rodzaj:'rozgrzewka',program:'rozgrzewka'}
  if(/\b(?:mobiln|rozrusza)\w*/.test(t))return {rodzaj:'mobilnosc'}
  if(/\b(?:rozciag|stretch)\w*/.test(t))return {rodzaj:'rozciaganie'}
  if(/\bregenerac\w*/.test(t))return {rodzaj:'regeneracja'}
  if(/\b(?:oddech|oddycha|uspokoi|wycisz)\w*/.test(t))return {rodzaj:'oddech',program:/4.?7.?8|\bsen\b|\bzasn\w*|\bspac\b/.test(t)?'478':/\bbox\b|kwadrat|pudelk/.test(t)?'box':'spokojny'}
  return {rodzaj:'wzmacnianie',program:/\bnog\w*|\bprzysiad\w*/.test(t)?'nogi':/\bgor\w* cial\w*|\bpompk\w*|\bramion\w*/.test(t)?'gora':/\bstabilizac\w*|\brownowag\w*/.test(t)?'stabilizacja':/\bpeln\w*|\bwszystk\w*/.test(t)?'pelny':'core'}
}
// Scenariusz: lista kroków z czasem. poziom 0 (początkujący) dostaje krótszą pracę, dłuższą przerwę i jedną rundę.
export function scenariusz(rodzaj,{program=null,poziom=1}={}){
  if(!RODZAJE_STUDIO.includes(rodzaj))throw Error('Nieznany rodzaj zajęć: '+rodzaj)
  const kroki=[],krok=k=>kroki.push({nr:kroki.length+1,strona:null,...k})
  let tytul,poCo,doPrzegladu=false
  if(rodzaj==='oddech'){
    const id=Object.hasOwn(ODDECHY,program)&&program!=='wim'?program:'spokojny',o=ODDECHY[id]
    tytul=NAZWY_ODDECHU[id];poCo='Kilka minut spokojnego oddechu, żeby zwolnić tętno i głowę.';doPrzegladu=Boolean(o.autorski)
    krok({typ:'przygotowanie',id:'usiadz',nazwa:'Usiądź albo połóż się wygodnie',sekundy:10})
    krok({typ:'oddech',id,nazwa:tytul,cykle:o.cykle,fazy:o.fazy.map(([faza,s])=>({faza,sekundy:s})),sekundy:o.cykle*o.fazy.reduce((a,[,s])=>a+s,0)})
  }else{
    const zOne=rodzaj==='rozgrzewka'||rodzaj==='wzmacnianie',prog=zOne?(Object.hasOwn(N.sklad,program)?program:rodzaj==='rozgrzewka'?'rozgrzewka':'core'):null,a=zOne?null:AUTORSKIE[rodzaj]
    tytul=zOne?N.programy[prog]:a.tytul;poCo=zOne?N.poCo[prog]:a.poCo;doPrzegladu=!zOne
    const lista=zOne?N.sklad[prog].map(id=>[id,N.cwiczenia[id],null,N.strony[id]??null]):a.cwiczenia
    const praca=zOne?(poziom===0?30:N.obwod.praca):null,przerwa=zOne?(poziom===0?30:N.obwod.przerwa):rodzaj==='mobilnosc'?5:8,rundy=rodzaj==='wzmacnianie'&&poziom>0?N.obwod.rundy:1
    krok({typ:'przygotowanie',id:'start',nazwa:'Przygotuj się',sekundy:N.obwod.przygotowanie})
    for(let r=1;r<=rundy;r++)lista.forEach(([id,nazwa,s,strona],i)=>{
      for(const st of strona?['lewa','prawa']:[null]){
        krok({typ:'cwiczenie',id,nazwa,sekundy:s??praca,strona:st,rodzajStrony:strona??null,runda:r})
        if(i<lista.length-1||st==='lewa'||r<rundy)krok({typ:'przerwa',id:'przerwa',nazwa:'Przerwa',sekundy:st==='lewa'?5:przerwa})
      }
    })
  }
  return Object.freeze({kontrakt:KONTRAKT_STUDIO,rodzaj,program:program??null,tytul,poCo,doPrzegladu,sekundy:kroki.reduce((a,k)=>a+k.sekundy,0),
    kroki:Object.freeze(kroki.map(k=>Object.freeze({...k,robot:k.typ==='cwiczenie'||k.typ==='oddech'?{kontrakt:KONTRAKT_ROBOTA,poza:k.id,strona:k.strona,sekundy:k.sekundy}:null,lustro:k.typ==='cwiczenie'?{kontrakt:KONTRAKT_LUSTRA,obserwuj:k.id,strona:k.strona}:null})))})
}
export const zapowiedz=s=>s.tytul+': '+s.kroki.filter(k=>k.typ==='cwiczenie'||k.typ==='oddech').length+(s.rodzaj==='oddech'?' ćwiczenie oddechowe':' kroków')+', około '+Math.max(1,Math.round(s.sekundy/60))+' minut. '+s.poCo+' Zaczynamy?'
const STRONA={noga:{lewa:'lewa noga',prawa:'prawa noga'},strona:{lewa:'lewa strona',prawa:'prawa strona'}}
const FAZY={wdech:'wdech nosem',zatrzymanie:'zatrzymaj',wydech:'wydech ustami'}
function komunikat(k,nastepny){
  if(k.typ==='przygotowanie')return k.nazwa+'. '+(nastepny?'Za chwilę: '+nastepny.nazwa+'.':'')
  if(k.typ==='przerwa')return k.sekundy<=5?'Zmiana strony.':'Przerwa, '+k.sekundy+' sekund.'+(nastepny?' Następne: '+nastepny.nazwa+'.':'')
  if(k.typ==='oddech')return k.nazwa+'. '+k.fazy.map(f=>FAZY[f.faza]+' na '+f.sekundy).join(', ')+'. Powtarzamy '+k.cykle+' razy. '+OSTRZEZENIE_ODDECHU
  return k.nazwa+(k.strona?', '+STRONA[k.rodzajStrony??'strona'][k.strona]:'')+'. '+k.sekundy+' sekund. Start.'
}
const POLECENIA=[['stop',/\b(?:stop|koniec|wystarczy|konczymy|koncze|przerwij|dosc|nie chce juz)\b/],['pauza',/\b(?:pauza|czekaj|poczekaj|chwila|moment|zatrzymaj)\b/],['wznow',/\b(?:wznow|wznawiam|jedziemy|kontynuuj\w*|lecimy|dalej po pauzie)\b/],['powtorz',/\b(?:powtorz|jeszcze raz|od nowa to|nie uslysza\w*)\b/],
  ['pomin',/\b(?:pomin|pomijam|opusc|nie to|nastepne cwiczenie|inne)\b/],['dalej',/\b(?:dalej|gotowe|zrobione|juz|nastepn\w*|ok|okej|tak|mam)\b/]]
export const polecenie=kanon=>POLECENIA.find(([,wz])=>wz.test(kanon))?.[0]??null
// Przewodnik: automat prowadzenia. Stan da się zapisać i odtworzyć (stan(), odStanu), więc rozmowa może go trzymać w pamięci sesji.
export function przewodnik(s,odStanu=null){
  const st=odStanu?{...odStanu}:{i:-1,faza:'gotowy',zrobione:0,pominiete:0,powtorzenia:0}
  const k=()=>s.kroki[st.i]??null,wynik=mow=>({mow,krok:k(),faza:st.faza,robot:st.faza==='trwa'?k()?.robot??null:null,postep:{nr:st.i+1,z:s.kroki.length}})
  const koniec=przerwany=>{st.faza=przerwany?'przerwany':'koniec';return wynik(przerwany?'Kończymy. Zrobione: '+st.zrobione+' z '+s.kroki.filter(x=>x.typ!=='przerwa'&&x.typ!=='przygotowanie').length+'. To też się liczy.':'Koniec. '+s.tytul+' zrobione, około '+Math.max(1,Math.round(s.sekundy/60))+' minut. Dobra robota.')}
  const nastepny=()=>{
    if(k()&&['cwiczenie','oddech'].includes(k().typ))st.zrobione++
    st.i++
    if(st.i>=s.kroki.length)return koniec(false)
    st.faza='trwa'
    return wynik(komunikat(k(),s.kroki.slice(st.i+1).find(x=>x.typ==='cwiczenie'||x.typ==='oddech')))
  }
  return Object.freeze({scenariusz:s,stan:()=>({...st}),
    start(){if(st.faza!=='gotowy')return wynik(null);return {...nastepny(),wstep:s.rodzaj==='oddech'?null:OSTRZEZENIE}},
    // rodzaj: 'koniec-czasu' (zegar gospodarza), 'dalej', 'pomin', 'powtorz', 'pauza', 'wznow', 'stop', 'bol', 'lustro'.
    zdarzenie({rodzaj,powtorzenia=0,pewnosc=0}={}){
      if(['koniec','przerwany'].includes(st.faza))return wynik(null)
      if(rodzaj==='bol'){st.faza='przerwany';return wynik('Przerywamy. Nie ćwicz przez ból. Jeśli nie mija albo jest ostry, pokaż to lekarzowi albo fizjoterapeucie.')}
      if(rodzaj==='stop')return koniec(true)
      if(rodzaj==='pauza'){if(st.faza==='trwa')st.faza='pauza';return wynik('Pauza. Powiedz „dalej”, kiedy chcesz wrócić.')}
      if(st.faza==='gotowy')return this.start()
      if(st.faza==='pauza'){if(['wznow','dalej'].includes(rodzaj)){st.faza='trwa';return wynik('Wracamy. '+komunikat(k(),null))}return wynik(null)}
      if(rodzaj==='powtorz')return wynik(komunikat(k(),null))
      if(rodzaj==='pomin'){if(k()?.typ==='cwiczenie'){st.pominiete++;st.zrobione--}return nastepny()}
      // Kamera tylko liczy. Odczyt poniżej progu pewności się nie liczy, a techniki nie ocenia nikt.
      if(rodzaj==='lustro'){if(pewnosc>=PEWNOSC_LUSTRA&&Number.isInteger(powtorzenia)&&powtorzenia>0)st.powtorzenia+=powtorzenia;return wynik(null)}
      if(rodzaj==='koniec-czasu'||rodzaj==='dalej'||rodzaj==='wznow')return nastepny()
      return wynik(null)
    }})
}
