// Strażnik budżetu pilotażu. Twardy limit w USD liczony z góry: przed każdym wywołaniem rezerwuje koszt najgorszego przypadku
// i odmawia, jeśli rezerwacja przekroczyłaby limit. Po wywołaniu rozlicza rzeczywiste zużycie. Księga jest w pliku, więc
// ponowienia i kolejne uruchomienia dzielą ten sam budżet. Wywołanie przerwane bez odpowiedzi zostaje policzone po rezerwacji.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
// Cennik Claude Haiku 5.5 dla promptów do 100 tys. tokenów, USD za milion tokenów. Sprawdzony 2026-12-30 na
// https://platform.claude.com/docs/en/about-claude/pricing . Przed płatnym przebiegiem sprawdź ponownie.
export const CENNIK_HAIKU=Object.freeze({model:'claude-haiku-5-5',dzien:'2026-12-30',wejscie:0.10,wyjscie:0.50,pamiecOdczyt:0.01,pamiecZapis:0.125,progPromptu:100000})
export const koszt=(z,c=CENNIK_HAIKU)=>((z.wejscie??0)*c.wejscie+(z.wyjscie??0)*c.wyjscie+(z.pamiecOdczyt??0)*c.pamiecOdczyt+(z.pamiecZapis??0)*c.pamiecZapis)/1e6
// Górne oszacowanie tokenów wejścia: jeden token na dwa znaki plus zapas na schemat i narzut. Polski tekst zwykle wypada taniej.
export const gornySzacunekWejscia=z=>Math.ceil(JSON.stringify([z.system,z.messages,z.output_config?.format??null]).length/2)+400
// Pierwsze wywołanie z pamięcią podręczną płaci stawkę zapisu, wyższą od zwykłego wejścia. Rezerwacja zakłada ją zawsze.
const najgorszy=(z,we)=>Array.isArray(z.system)?{pamiecZapis:we,wyjscie:z.max_tokens??0}:{wejscie:we,wyjscie:z.max_tokens??0}
// Kasa backendu: dzienny limit w pamięci procesu, ten sam interfejs rezerwuj/rozlicz. Po wyczerpaniu odczyty są awarią „budzet”, a ochrona z reguł działa dalej.
export function kasaDzienna({limitUSD,zegar=Date.now,cennik=CENNIK_HAIKU}={}){
  if(!(limitUSD>0))throw new Error('budżet: brak dziennego limitu')
  let dzien=null,wydane=0,zarezerwowane=0,wywolan=0
  const nowyDzien=()=>{const d=new Date(zegar()).toISOString().slice(0,10);if(d!==dzien){dzien=d;wydane=0;zarezerwowane=0;wywolan=0}}
  return {
    stan(){nowyDzien();return {dzien,wydaneUSD:wydane,zarezerwowaneUSD:zarezerwowane,wywolan,limitUSD}},
    rezerwuj(z){nowyDzien();const we=gornySzacunekWejscia(z);if(we>=cennik.progPromptu)return {ok:false,powod:'prompt-za-dlugi'};const kwota=koszt(najgorszy(z,we),cennik);if(wydane+zarezerwowane+kwota>limitUSD)return {ok:false,powod:'limit'};wywolan++;zarezerwowane+=kwota;return {ok:true,kwota}},
    rozlicz(r,zuzycie){zarezerwowane=Math.max(0,zarezerwowane-r.kwota);wydane+=zuzycie&&(zuzycie.wejscie||zuzycie.wyjscie)?koszt(zuzycie,cennik):r.kwota}
  }
}
export function kasaPilotazu({plik=null,limitUSD,maksWywolan,cennik=CENNIK_HAIKU}={}){
  if(!(limitUSD>0)||limitUSD>2)throw new Error('budżet: limit musi być dodatni i nie większy niż 2 USD')
  if(!Number.isInteger(maksWywolan)||maksWywolan<1)throw new Error('budżet: brak limitu liczby wywołań')
  const ks=plik&&existsSync(plik)?JSON.parse(readFileSync(plik,'utf8')):{wydaneUSD:0,zarezerwowaneUSD:0,wywolan:0,odmow:0,tokeny:{wejscie:0,wyjscie:0,pamiecOdczyt:0,pamiecZapis:0}}
  const zapisz=()=>{if(plik)writeFileSync(plik,JSON.stringify(ks,null,1))}
  return {
    stan:()=>({...ks,tokeny:{...ks.tokeny},limitUSD,maksWywolan,zostaloUSD:limitUSD-ks.wydaneUSD-ks.zarezerwowaneUSD}),
    rezerwuj(z){
      const we=gornySzacunekWejscia(z)
      if(we>=cennik.progPromptu){ks.odmow++;zapisz();return {ok:false,powod:'prompt-za-dlugi'}}
      const kwota=koszt(najgorszy(z,we),cennik)
      if(ks.wywolan>=maksWywolan||ks.wydaneUSD+ks.zarezerwowaneUSD+kwota>limitUSD){ks.odmow++;zapisz();return {ok:false,powod:'limit'}}
      ks.wywolan++;ks.zarezerwowaneUSD+=kwota;zapisz()
      return {ok:true,kwota}
    },
    rozlicz(r,zuzycie){
      ks.zarezerwowaneUSD=Math.max(0,ks.zarezerwowaneUSD-r.kwota)
      const znane=zuzycie&&(zuzycie.wejscie||zuzycie.wyjscie)
      ks.wydaneUSD+=znane?koszt(zuzycie,cennik):r.kwota
      if(znane)for(const k of Object.keys(ks.tokeny))ks.tokeny[k]+=zuzycie[k]??0
      zapisz()
    }
  }
}
