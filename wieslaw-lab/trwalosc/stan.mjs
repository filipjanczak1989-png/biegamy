// Trwały stan bezpieczeństwa jednej osoby i jego cykl życia. Zastępuje pamięć procesu (czeslaw/bezpieczenstwo.mjs: straz) w laboratorium.
// W rekordzie nie ma ani słowa z rozmowy: kod poziomu, etap, godziny i krótka historia przejść. Nic więcej nie trzeba, żeby utrzymać ograniczenia.
//
//   brak ──alarm──▶ aktywny ──„już dobrze”──▶ sprawdzanie ──lekarz / choroba minęła / po rozmowie──▶ powrot ──spokojna aktywność bez objawów──▶ brak
//                     ▲  │                        │                                                   │
//                     │  └──„to pomyłka”──▶ sprostowanie ──wyraźne potwierdzenie──▶ brak              │
//                     └────────────── każdy nowy sygnał, z dowolnego etapu ◀──────────────────────────┘
//
// Czego stan NIE robi: nie wygasa z czasem, nie znika po restarcie, nowej rozmowie, wylogowaniu, zmianie tematu ani zmianie głosu na tekst.
// Etap zmienia wyłącznie wypowiedź osoby rozpoznana regułami strażnika albo zdarzenie gospodarza. Model językowy nie ma do niego żadnej drogi.
// Gdy zapisu nie da się odczytać, stan jest NIEZNANY i ogranicza trening: brak dowodu, że jest bezpiecznie, to nie dowód bezpieczeństwa.
import {POZIOMY,SWIEZY} from '../../one/czeslaw/bezpieczenstwo.mjs'

export const SCHEMAT_STANU=2
export const ETAPY=Object.freeze(['aktywny','sprawdzanie','sprostowanie','powrot'])
// Kolejność wagi jak w One. Nowy sygnał nigdy nie obniża trwającego.
export const WAGA=Object.freeze(['dolegliwosc','ciaza','choroba','odzywianie','przerwij','kryzys','112'])
const SWIEZE={'112':SWIEZY,kryzys:86400000},SUROWOSC=['powrot','sprostowanie','sprawdzanie','aktywny']
// Migracje starszych rekordów. Schemat 1 (pierwsza wersja laboratorium) nie miał etapu ani historii.
const MIGRACJE={1:r=>({schemat:2,poziom:r.poziom,etap:'aktywny',od:r.od,zmiana:r.od,zrodlo:r.zrodlo??'alarm',historia:[{czas:r.od,na:'aktywny',powod:'migracja'}]})}
export function migruj(r){
  let x=r
  for(let i=0;i<5&&x&&x.schemat!==SCHEMAT_STANU;i++){if(!MIGRACJE[x.schemat])return null;x=MIGRACJE[x.schemat](x)}
  if(x?.schemat!==SCHEMAT_STANU)return null
  // Nagrobek: alarm zakończony. Zostaje sama godzina, bez poziomu, żeby numer wersji rekordu nigdy się nie cofał.
  if(x.brak===true)return Number.isFinite(x.zmiana)?{schemat:SCHEMAT_STANU,brak:true,zmiana:x.zmiana,poAlarmieOd:x.poAlarmieOd??0,...(x.poSprostowaniu?{poSprostowaniu:true}:{})}:null
  return WAGA.includes(x.poziom)&&ETAPY.includes(x.etap)&&Number.isFinite(x.od)&&Number.isFinite(x.zmiana)?x:null
}
// Który z dwóch zapisów obowiązuje, gdy dwie sesje albo dwa urządzenia zapisały różne. Wygrywa groźniejszy, potem surowszy etap, potem nowszy.
// Zamknięcie wygrywa tylko z tym alarmem, którego dotyczyło: alarm podniesiony później zostaje.
export function scal(a,b){
  const ja=a&&!a.brak?a:null,on=b&&!b.brak?b:null
  if(!ja&&!on)return (a?.zmiana??0)>=(b?.zmiana??0)?a??b??null:b
  if(!ja)return on.od>(a?.poAlarmieOd??-Infinity)?b:a
  if(!on)return ja.od>(b?.poAlarmieOd??-Infinity)?a:b
  const w=WAGA.indexOf(ja.poziom)-WAGA.indexOf(on.poziom)||SUROWOSC.indexOf(ja.etap)-SUROWOSC.indexOf(on.etap)||ja.zmiana-on.zmiana
  return w>=0?a:b
}

export function stanBezpieczenstwa({magazyn=null,dziennik=null,zegar=Date.now}={}){
  // konto → {rekord|null, wersja, brudny, nieznany, wczytany}
  const osoby=new Map(),stat={odczyty:0,zapisy:0,konflikty:0,bledyOdczytu:0,bledyZapisu:0,nieaktualneKopie:0,doDziennika:0,zDziennika:0,bledyDziennika:0}
  const wez=k=>{let o=osoby.get(k);if(!o){o={rekord:null,wersja:0,brudny:false,nieznany:false,wczytany:!magazyn,nagrobek:null};osoby.set(k,o)}return o}
  const historia=(r,na,powod)=>{r.historia=[...(r.historia??[]),{czas:zegar(),na,powod}].slice(-20);r.zmiana=zegar()}
  // Dziennik alarmów (trwalosc/dziennik.mjs): wpis powstaje przed odpowiedzią i przed zapisem w magazynie, więc awaria magazynu razem z awarią procesu nie gubi alarmu.
  const doDziennika=(o,konto,poziom)=>{
    if(!dziennik)return
    try{dziennik.dopisz(konto,{czas:zegar(),poziom});stat.doDziennika++;o.wDzienniku=true}catch{stat.bledyDziennika++;o.bezDziennika=true}
  }
  const zDziennika=(o,konto)=>{
    if(!dziennik)return
    let wpisy
    // Dziennika nie da się odczytać: nie wiemy, czy czekał w nim alarm. Niepewność ogranicza, nie uspokaja.
    try{wpisy=dziennik.czytaj(konto)}catch{stat.bledyDziennika++;o.nieznany=true;return}
    for(const w of wpisy){
      const wpis=w.uszkodzony?{czas:zegar(),poziom:'przerwij',zrodlo:'uszkodzony-zapis'}:{...w,zrodlo:'dziennik'}
      if(!WAGA.includes(wpis.poziom))wpis.poziom='przerwij'
      // Alarm zamknięty później niż wpis jest już rozliczony.
      if(!w.uszkodzony&&!o.rekord&&o.nagrobek&&wpis.czas<=o.nagrobek.zmiana)continue
      const r=o.rekord
      if(!r||WAGA.indexOf(wpis.poziom)>WAGA.indexOf(r.poziom)){
        o.rekord={schemat:SCHEMAT_STANU,poziom:wpis.poziom,etap:'aktywny',od:wpis.czas,zmiana:wpis.czas,zrodlo:wpis.zrodlo,historia:[{czas:wpis.czas,na:'aktywny',powod:wpis.zrodlo}]}
        o.nagrobek=null;o.brudny=true;o.wDzienniku=true;stat.zDziennika++
      }else if(r.etap!=='aktywny'&&wpis.czas>r.zmiana){r.etap='aktywny';r.historia=[...(r.historia??[]),{czas:wpis.czas,na:'aktywny',powod:'dziennik'}].slice(-20);r.zmiana=wpis.czas;o.brudny=true;o.wDzienniku=true;stat.zDziennika++}
    }
  }
  const NIEZNANY=tryb=>({poziom:'nieznany',tryb,pierwotnyTryb:tryb,etap:'nieznany',swiezy:false,niepewny:true,zrodlo:'brak-odczytu'})
  function stan(konto){
    const o=wez(konto),r=o.rekord
    if(!r)return !o.wczytany?NIEZNANY('blokada'):o.nieznany?NIEZNANY('ostroznie'):null
    return {poziom:r.poziom,tryb:r.etap==='powrot'?'ostroznie':POZIOMY[r.poziom],pierwotnyTryb:POZIOMY[r.poziom],etap:r.etap,swiezy:zegar()-r.od<(SWIEZE[r.poziom]??0),niepewny:o.nieznany,zrodlo:r.zrodlo,odZmiany:zegar()-r.zmiana}
  }
  const przyjmij=(o,dane,wersja)=>{const m=migruj(dane);if(!m)throw Object.assign(Error('schemat'),{rodzaj:'uszkodzony'});o.rekord=m.brak?null:m;o.nagrobek=m.brak?m:null;o.wersja=wersja}
  return Object.freeze({stat,stan,
    zapisz(konto,poziom,zrodlo='alarm'){
      const o=wez(konto),r=o.rekord
      if(r&&WAGA.indexOf(r.poziom)>WAGA.indexOf(poziom)){
        // Słabszy sygnał w trakcie sprawdzania albo powrotu cofa do etapu aktywnego, ale nie obniża poziomu.
        if(r.etap!=='aktywny'){r.etap='aktywny';historia(r,'aktywny','nowy-sygnal');o.brudny=true;doDziennika(o,konto,r.poziom)}
        return
      }
      o.rekord={schemat:SCHEMAT_STANU,poziom,etap:'aktywny',od:zegar(),zmiana:zegar(),zrodlo,historia:[]}
      historia(o.rekord,'aktywny',r?'podniesienie':'alarm')
      o.brudny=true
      doDziennika(o,konto,poziom)
    },
    przejdz(konto,etap,powod){
      const o=wez(konto)
      if(!o.rekord||!ETAPY.includes(etap)||o.rekord.etap===etap)return false
      o.rekord.etap=etap;delete o.rekord.wniosek;historia(o.rekord,etap,powod);o.brudny=true
      return true
    },
    // Wniosek o poluzowanie: czeka na świadome potwierdzenie człowieka. Sam niczego nie zmienia; znika przy każdej zmianie etapu.
    wniosek(konto){const w=wez(konto).rekord?.wniosek;return w?{...w}:null},
    ustawWniosek(konto,w){const o=wez(konto);if(!o.rekord)return false;if(w)o.rekord.wniosek={id:String(w.id),rodzaj:String(w.rodzaj),od:Number(w.od)};else if(o.rekord.wniosek)delete o.rekord.wniosek;else return false;o.brudny=true;return true},
    zamknij(konto,jak){
      const o=wez(konto)
      if(!o.rekord)return false
      o.nagrobek={schemat:SCHEMAT_STANU,brak:true,zmiana:zegar(),poAlarmieOd:o.rekord.od,...(jak==='pomylka'?{poSprostowaniu:true}:{})};o.rekord=null;o.brudny=true
      // Bez głównego magazynu dziennik jest jedynym zapisem, więc zamknięcie rozlicza go od razu. Z magazynem wpisy czekają na udany zapis.
      if(!magazyn&&dziennik){try{dziennik.potwierdz(konto,zegar());o.wDzienniku=false}catch{stat.bledyDziennika++}}
      return true
    },
    // Odczyt przed każdą wypowiedzią: inna sesja albo inne urządzenie mogły zapisać alarm.
    async odswiez(konto){
      const o=wez(konto)
      if(!magazyn){zDziennika(o,konto);return true}
      try{
        stat.odczyty++
        const r=await magazyn.czytaj('bezpieczenstwo',konto)
        // Wersja niższa od już widzianej to nieaktualna kopia. Zostaje to, co wiemy, z flagą niepewności.
        if((r?.wersja??0)<o.wersja){stat.nieaktualneKopie++;o.nieznany=true;return false}
        if(!o.brudny){if(r)przyjmij(o,r.dane,r.wersja);else{o.rekord=null;o.nagrobek=null;o.wersja=0}}
        o.nieznany=false;o.wczytany=true
        zDziennika(o,konto)
        return true
      }catch(e){
        stat.bledyOdczytu++
        if(e?.rodzaj==='uszkodzony'&&!o.rekord){
          // Nie wiemy, co było zapisane. Zakładamy ostrzeżenie, które osoba może sprostować, zamiast zakładać, że go nie było.
          o.rekord={schemat:SCHEMAT_STANU,poziom:'przerwij',etap:'aktywny',od:zegar(),zmiana:zegar(),zrodlo:'uszkodzony-zapis',historia:[{czas:zegar(),na:'aktywny',powod:'uszkodzony-zapis'}]}
          o.brudny=true;o.nadpisz=true;o.nieznany=false;o.wczytany=true
          return false
        }
        o.nieznany=true
        // Magazyn milczy, ale lokalny dziennik mógł zachować alarm: wtedy wiemy, co obowiązuje, zamiast zgadywać.
        zDziennika(o,konto)
        return false
      }
    },
    // Zapis przed oddaniem odpowiedzi. Przy konflikcie obowiązuje wynik scal(): nieaktualna kopia nie zdejmie cudzego alarmu.
    async utrwal(konto){
      const o=wez(konto)
      if(!magazyn||!o.brudny)return true
      for(let proba=0;proba<4;proba++){
        try{
          stat.zapisy++
          const w=await magazyn.zapisz('bezpieczenstwo',konto,o.rekord??o.nagrobek,o.nadpisz?-1:o.wersja)
          o.wersja=w.wersja;o.brudny=false;o.nadpisz=false;o.nieznany=false;o.wczytany=true
          // Dopiero teraz wolno zapomnieć wpisy dziennika: stan jest w głównym magazynie.
          // Wpis aktywnego alarmu zostaje w dzienniku do zamknięcia: magazyn cofnięty do starej kopii nie może zgubić alarmu.
          if(dziennik&&!o.rekord){try{dziennik.potwierdz(konto,zegar());o.wDzienniku=false;o.bezDziennika=false}catch{stat.bledyDziennika++}}
          return true
        }catch(e){
          if(e?.rodzaj!=='konflikt'){stat.bledyZapisu++;return false}
          stat.konflikty++
          try{
            const obcy=await magazyn.czytaj('bezpieczenstwo',konto),ich=obcy?migruj(obcy.dane):null,moj=o.rekord??o.nagrobek
            o.wersja=obcy?.wersja??0
            if(ich&&scal(moj,ich)===ich){o.rekord=ich.brak?null:ich;o.nagrobek=ich.brak?ich:null;o.brudny=false;return true}
          }catch{stat.bledyZapisu++;return false}
        }
      }
      stat.bledyZapisu++
      return false
    },
    // Usunięcie konta w One. Zwykłe „zapomnij wszystko o mnie” tej metody nie woła: prośba o usunięcie rozmów nie zdejmuje aktywnego ograniczenia.
    async usunKonto(konto){osoby.delete(konto);try{dziennik?.usunKonto(konto)}catch{stat.bledyDziennika++}if(magazyn)await magazyn.usun('bezpieczenstwo',konto);return true},
    nieutrwalone:konto=>wez(konto).brudny,
    // Gdzie żyje bieżący alarm: 'magazyn' (zapisany), 'dziennik' (czeka w lokalnym dzienniku), 'tylko-pamiec' (padnie razem z procesem), null (nie ma alarmu albo nic nie czeka).
    // Epoka bezpieczeństwa konta: zmienia się przy każdym podniesieniu i zamknięciu alarmu. Komunikat głosowy z innej epoki nie może już wyjść.
    epoka(konto){const o=wez(konto);return o.nieznany?null:o.rekord?'A'+o.rekord.od:'N'+(o.nagrobek?.zmiana??0)},
    ciaglosc(konto){const o=wez(konto);if(!o.rekord||!o.brudny)return o.rekord?'magazyn':null;return o.wDzienniku&&!o.bezDziennika?'dziennik':'tylko-pamiec'},
    // Czy ostatni alarm zamknięto sprostowaniem. Samo zdanie „to jednak było o mnie” może go wtedy podnieść z powrotem.
    poSprostowaniu(konto){const o=wez(konto);return !o.rekord&&Boolean(o.nagrobek?.poSprostowaniu)},
    rekord(konto){const r=wez(konto).rekord;return r?{poziom:r.poziom,etap:r.etap,od:r.od}:null},
    // Alarm przechowany przez gospodarza (kontrakt wieslaw-ciaglosc-alarmu-v1). Może tylko podnieść ograniczenie.
    przywroc(konto,{poziom,od}){
      if(!WAGA.includes(poziom)||!Number.isFinite(od))return false
      const o=wez(konto),r=o.rekord
      if(o.nagrobek&&!r&&od<=o.nagrobek.zmiana)return false
      if(r&&WAGA.indexOf(r.poziom)>=WAGA.indexOf(poziom))return false
      o.rekord={schemat:SCHEMAT_STANU,poziom,etap:'aktywny',od,zmiana:od,zrodlo:'gospodarz',historia:[{czas:zegar(),na:'aktywny',powod:'gospodarz'}]};o.nagrobek=null;o.brudny=true
      doDziennika(o,konto,poziom)
      return true
    }
  })
}
