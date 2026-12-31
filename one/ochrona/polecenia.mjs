import {POZIOMY} from './straz.mjs'
import {DLACZEGO,ZAMKNIETE,wyjasnienie} from './wyjasnienie.mjs'
import {ZGLOSZENIA} from './zgloszenia.mjs'
// Ochrona zawodnika w podstawowym One: stan trwającej sprawy i jej świadome zamknięcie. Działa bez Wiesława, modelu, mikrofonu i zgód na AI.
// Nic tu nie rozpoznaje objawów. Alarm zgłasza sama osoba gotowym zdaniem. Może też powstać w rozmowie Wiesława, jeśli jest włączona, po nagłym końcu serwera
// albo wrócić z urządzenia osoby.
const wymagaj=(ok,kod=400)=>{if(!ok)throw Object.assign(Error('Sprawdź sprawę zdrowotną.'),{kod})}
const klucze=q=>Object.keys(q??{}).sort().join()
const zUrzadzenia=o=>o&&typeof o==='object'&&klucze(o)==='dla,nr,poziom'&&typeof o.dla==='string'&&typeof o.nr==='string'&&/^[a-z0-9]{1,20}-\d{1,16}$/.test(o.nr)&&Object.hasOwn(POZIOMY,o.poziom)
// bywalo(konto): czy straż w ogóle ma o czym mówić. Zanim powstanie pierwsza sprawa, pytanie o nią nie zakłada w bazie żadnej tabeli.
export function ochrona(czuwanie,{bywalo=()=>true}={}){
  const zawodnik=(p,s)=>{const k=p.kontekst(s);wymagaj(k.rola==='zawodnik'&&!k.zablokowane,403);return k}
  function stan(konto){
    if(!bywalo(konto))return {dla:konto,wstrzymane:false,wyjasnienie:null}
    const c=czuwanie(),s=c.stan(konto),trwa=s?.nr&&s.poziom!=='niepewny'&&!c.utrwalona(konto)
    return {dla:konto,wstrzymane:s?.tryb==='blokada',...(s?{opis:DLACZEGO[s.poziom]}:{}),wyjasnienie:wyjasnienie(s),...(trwa?{ostroznosc:{dla:konto,poziom:s.poziom,nr:s.nr,nietrwale:true}}:{})}
  }
  return {
    // ostroznosc: sprawa, której serwer nie utrwalił, a pamięta ją urządzenie osoby. Może tylko podnieść ostrożność i tylko tej osobie.
    ochrona(p,s,q){
      const k=zawodnik(p,s),o=q?.ostroznosc
      wymagaj(['','ostroznosc'].includes(klucze(q))&&(o===undefined||zUrzadzenia(o)))
      if(o&&o.dla===k.konto)czuwanie().przywroc(o.dla,o.poziom,o.nr.startsWith(o.poziom+'-')?Number(o.nr.slice(o.poziom.length+1)):0)
      return stan(k.konto)
    },
    // Zgłoszenie z przycisku. Działa bez Wiesława, bez zgody na AI i bez opisu. Lżejsze zgłoszenie nie zasłania cięższego.
    ochronaZglos(p,s,q){
      const k=zawodnik(p,s)
      wymagaj(klucze(q)==='poziom'&&typeof q.poziom==='string'&&Object.hasOwn(ZGLOSZENIA,q.poziom))
      czuwanie().zapisz(k.konto,q.poziom)
      return stan(k.konto)
    },
    ochronaWyjasnij(p,s,q){
      const k=zawodnik(p,s)
      wymagaj(klucze(q)==='nr,potwierdzam,powod'&&q.potwierdzam===true&&typeof q.nr==='string'&&typeof q.powod==='string')
      const w=czuwanie().wyjasnij(k.konto,{nr:q.nr,powod:q.powod})
      wymagaj(w!=='zly-powod')
      wymagaj(w!=='nieaktualne',409)
      const dalej=stan(k.konto)
      if(w==='nieudane')return {zamkniete:false,tresc:'Nie udało się tego teraz zapisać, więc trening dalej czeka. Spróbuj jeszcze raz za chwilę.',...dalej}
      return {zamkniete:true,tresc:dalej.wyjasnienie?'Ta sprawa jest zamknięta. Została jeszcze jedna, zgłoszona wcześniej.':ZAMKNIETE[q.powod],...dalej}
    }
  }
}
