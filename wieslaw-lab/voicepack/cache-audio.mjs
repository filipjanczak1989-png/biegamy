// Kontrakt przyszłej pamięci gotowych nagrań (cache audio) dla integratora. W laboratorium nie powstaje żadne nagranie:
// to opis kluczy, wpisów i zasad oraz implementacja w pamięci do testów. Odtwarzacz (voicepack/tts.mjs) przyjmuje ją jako „pamiec”.
// Zasady:
//  1. Nagrania tekstów z banku (takie same dla wszystkich) mają klucz wspólny. Zdanie z danymi osoby ma klucz z kontem i nigdy nie trafia do wspólnej części.
//  2. W pamięci są wyłącznie nagrania głosu Wiesława. Głos użytkownika nie jest zapisywany nigdzie.
//  3. Klucz zależy od tekstu do wymówienia, głosu i wersji silnika: zmiana któregokolwiek unieważnia nagranie. Zmiana wersji banku unieważnia całą wspólną część.
//  4. Komunikaty bezpieczeństwa i pomiaru muszą być w paczce startowej (offline od pierwszego uruchomienia), reszta może dochodzić leniwie.
//  5. Usunięcie konta usuwa nagrania z kluczem tego konta.
import {kluczDzwieku,WSPOLNE} from '../ekonomia/cache.mjs'
import {WERSJA_BANKU} from './bank.mjs'

export const KONTRAKT_CACHE_AUDIO='wieslaw-cache-audio-v1'
export const METODY_CACHE_AUDIO=Object.freeze(['ma','wez','zapisz','usunKonto','wyczyscWspolne','stan'])
export const PACZKA_STARTOWA=Object.freeze(['bezpieczenstwo','pomiar','gps','pauza'])
// Wpis: {klucz, konto ('*' dla wspólnych), kat, format ('opus'|'aac'|'wav'), bajty, ms, wersjaBanku, utworzono}. Treść nagrania trzyma gospodarz (plik), tu jest tylko opis.
export const kluczNagrania=({mowa,glos,silnik,konto=null})=>kluczDzwieku({mowa,glos,silnik,konto})
export function sprawdzCacheAudio(c){for(const m of METODY_CACHE_AUDIO)if(typeof c?.[m]!=='function')throw Error('Cache audio: brak metody '+m);return c}
export function cacheAudioWPamieci({limitBajtow=64*1024*1024,zegar=Date.now}={}){
  const wpisy=new Map()
  let bajty=0
  const usun=k=>{const w=wpisy.get(k);if(w){bajty-=w.bajty;wpisy.delete(k)}}
  return sprawdzCacheAudio({
    ma:k=>wpisy.has(k),
    wez(k){const w=wpisy.get(k);if(!w)return null;if(w.konto===WSPOLNE&&w.wersjaBanku!==WERSJA_BANKU){usun(k);return null}w.uzyto=zegar();return {...w}},
    zapisz(w){
      if(!w?.klucz||!w.klucz.startsWith((w.konto??WSPOLNE)+'|'))throw Error('Cache audio: klucz nie pasuje do konta')
      if(w.zrodlo==='mikrofon')throw Error('Cache audio: głos użytkownika nie jest zapisywany')
      usun(w.klucz);wpisy.set(w.klucz,{...w,konto:w.konto??WSPOLNE,wersjaBanku:WERSJA_BANKU,utworzono:zegar(),uzyto:zegar()});bajty+=w.bajty
      // Gdy brakuje miejsca, wypadają najdawniej używane nagrania spoza paczki startowej.
      for(const x of [...wpisy.values()].filter(x=>!PACZKA_STARTOWA.includes(x.kat)).sort((a,b)=>a.uzyto-b.uzyto)){if(bajty<=limitBajtow)break;usun(x.klucz)}
      return true
    },
    usunKonto(konto){for(const [k,w] of wpisy)if(w.konto===konto)usun(k)},
    wyczyscWspolne(){for(const [k,w] of wpisy)if(w.konto===WSPOLNE)usun(k)},
    stan:()=>({wpisow:wpisy.size,bajty})
  })
}
