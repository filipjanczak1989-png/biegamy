// Pamięć rozmowy. Dwie osobne rzeczy: pamięć sesji (ulotna, do pół godziny ciszy) i trwałe preferencje (krótka lista dozwolonych ustawień).
// Izolacja: wszystko wychodzi przez obiekt związany z jednym kontem. Nie ma metody, która przyjmuje cudze konto.
// Zdrowie: zdanie o objawie zostawia w sesji tylko znacznik bez słów. Do preferencji zdrowie nie wchodzi nigdy.
// Do modelu idzie najwyżej kilka ostatnich wypowiedzi i jednozdaniowe streszczenie tematów, nigdy cała historia.
import {sprawdzPreferencje,RODZAJE as RODZAJE_ONE} from '../../one/czeslaw/preferencje.mjs'
// Pamięć długoterminowa: wyłącznie za zgodą, tylko tekst, tylko rodzaje z listy One (czeslaw/preferencje.mjs) i z jej kontrolą zdrowia.
export const RODZAJE_NOTATEK=Object.freeze(Object.fromEntries(['dni','czas','cel','dystanse','doswiadczenie','pory','sprzet','trening'].map(r=>[r,RODZAJE_ONE[r]])))
export const GRANICE_PAMIECI=Object.freeze({tur:60,ciszaMin:30,doModelu:4,znakow:160,sesji:8})
export const PREFERENCJE=Object.freeze({
  gadatliwosc:{opis:'Długość odpowiedzi',wartosci:[0,1,2,3],nazwy:['najkrócej','krótko','normalnie','szczegółowo']},
  osobowosc:{opis:'Styl',wartosci:[0,1,2],nazwy:['rzeczowo','ciepło','z humorem']},
  zwrot:{opis:'Jak się zwracać',wzor:/^[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]{1,19}$/}
})
const NAZWA_TEMATU={plan:'plan',suma:'kilometry',tempo:'tempo',trening:'treningi',rekord:'rekordy',start:'start',porownanie:'porównanie tygodni',przelicz:'przeliczanie tempa','zmiana-planu':'zmiana planu',wiedza:'wiedza o bieganiu'}

export function magazynPamieci({zegar=Date.now,magazyn=null}={}){
  // Trwale zapisywane są ustawienia i notatki za zgodą. Rozmowy żyją w pamięci procesu i znikają z restartem.
  const zapisane=new Map()
  const sesje=new Map(),trwale=new Map(),notatki=new Map(),klucz=(k,s)=>k+'\u0000'+s
  function dlaKonta(konto){
    if(typeof konto!=='string'||!konto||konto.includes('\u0000'))throw Error('Brak konta')
    const moje=()=>[...sesje.entries()].filter(([k])=>k.startsWith(konto+'\u0000'))
    const sesja=id=>{
      const k=klucz(konto,String(id))
      const wez=()=>{
        let s=sesje.get(k)
        if(s&&zegar()-s.ostatnio>GRANICE_PAMIECI.ciszaMin*60000)s=null
        if(!s){
          s={od:zegar(),ostatnio:zegar(),tury:[],fokus:null,tematy:{},uzyte:[],propozycje:[]}
          sesje.set(k,s)
          const m=moje()
          if(m.length>GRANICE_PAMIECI.sesji)sesje.delete(m.sort((a,b)=>a[1].ostatnio-b[1].ostatnio)[0][0])
        }
        return s
      }
      return Object.freeze({
        dopisz({kto,tekst,zamiar=null,param=null,zdrowie=false}){
          // Surowe audio i inne dane binarne nie mają tu wstępu: pamięć rozmowy to tekst po rozpoznaniu mowy.
          if(!zdrowie&&typeof tekst!=='string')throw Error('Pamięć rozmowy przyjmuje wyłącznie tekst')
          const s=wez()
          s.ostatnio=zegar()
          s.tury.push(zdrowie?{kto,czas:zegar(),zdrowie:true}:{kto,czas:zegar(),tekst:String(tekst).slice(0,600),zamiar})
          if(s.tury.length>GRANICE_PAMIECI.tur)s.tury.splice(0,s.tury.length-GRANICE_PAMIECI.tur)
          if(kto==='osoba'&&zamiar&&param&&!zdrowie){s.tematy[zamiar]={param,czas:zegar()};s.fokus={zamiar,param}}
        },
        tury:()=>wez().tury.map(t=>({...t})),
        fokus:()=>{const f=wez().fokus;return f?{zamiar:f.zamiar,param:{...f.param}}:null},
        temat:z=>{const t=wez().tematy[z];return t?{...t.param}:null},
        // Rotacja sformułowań: ostatnio użyte identyfikatory wstępów i point.
        uzyte:()=>wez().uzyte,
        oznacz(id){const u=wez().uzyte;u.push(id);if(u.length>12)u.shift()},
        propozycje:()=>wez().propozycje,
        // Stan roboczy rozmowy: otwarte pytanie Wiesława, trwające prowadzenie ćwiczeń, umówiona aktywność. Znika razem z sesją.
        robocze:()=>wez().robocze??={},
        // Wszystko, co wolno pokazać modelowi: jednozdaniowe streszczenie tematów i kilka ostatnich wypowiedzi bez zdrowia.
        dlaModelu(){
          const s=wez(),tematy=Object.keys(s.tematy).map(z=>NAZWA_TEMATU[z]).filter(Boolean)
          return {streszczenie:tematy.length?'Dotąd rozmowa dotyczyła: '+tematy.join(', ')+'.':'',
            tury:s.tury.filter(t=>!t.zdrowie).slice(-GRANICE_PAMIECI.doModelu).map(t=>({kto:t.kto,tekst:t.tekst.slice(0,GRANICE_PAMIECI.znakow)}))}
        },
        wyczysc:()=>sesje.delete(k)
      })
    }
    const pref={
      wez:()=>({...(trwale.get(konto)?.wartosci??{})}),
      ustaw(nazwa,wartosc){
        const d=Object.hasOwn(PREFERENCJE,nazwa)?PREFERENCJE[nazwa]:null
        if(!d||(d.wartosci?!d.wartosci.includes(wartosc):!(typeof wartosc==='string'&&d.wzor.test(wartosc))))return false
        const t=trwale.get(konto)??{wartosci:{},zmiany:{}}
        t.wartosci[nazwa]=wartosc;t.zmiany[nazwa]=zegar();trwale.set(konto,t)
        return true
      },
      usun(nazwa){const t=trwale.get(konto);if(!t||!Object.hasOwn(t.wartosci,nazwa))return false;delete t.wartosci[nazwa];delete t.zmiany[nazwa];return true}
    }
    const moje2=()=>{let n=notatki.get(konto);if(!n){n={zgoda:null,wpisy:{}};notatki.set(konto,n)}return n}
    const trwala={
      // null: nie pytano, true: zgoda, false: odmowa (wtedy nic nie jest trzymane i nic nie jest proponowane).
      zgoda:()=>moje2().zgoda,
      ustawZgode(z){const n=moje2();n.zgoda=z===true;if(!n.zgoda)n.wpisy={};n.zmianaZgody=zegar();return n.zgoda},
      dodaj(rodzaj,wartosc){
        const n=moje2()
        if(n.zgoda!==true)return {powod:'brak-zgody'}
        if(!Object.hasOwn(RODZAJE_NOTATEK,rodzaj))return {powod:'nieznany-rodzaj'}
        const s=sprawdzPreferencje(rodzaj,wartosc)
        if(s.powod)return s
        n.wpisy[rodzaj]={wartosc:s.wartosc,od:zegar()}
        return {ok:true,rodzaj,wartosc:s.wartosc}
      },
      wez:rodzaj=>moje2().wpisy[rodzaj]?.wartosc??null,
      lista:()=>Object.entries(moje2().wpisy).map(([rodzaj,w])=>({rodzaj,opis:RODZAJE_NOTATEK[rodzaj],wartosc:w.wartosc,od:w.od})),
      usun(rodzaj){const n=moje2();if(!Object.hasOwn(n.wpisy,rodzaj))return false;delete n.wpisy[rodzaj];return true}
    }
    return Object.freeze({konto,sesja,preferencje:Object.freeze(pref),trwala:Object.freeze(trwala),
      // Kontrola człowieka: co jest pamiętane, usuwanie części albo całości, kopia.
      wykaz:()=>({sesje:moje().map(([k,s])=>({id:k.split('\u0000')[1],wypowiedzi:s.tury.length,od:s.od,ostatnio:s.ostatnio,tematy:Object.keys(s.tematy)})),
        preferencje:Object.entries(pref.wez()).map(([n,w])=>({nazwa:n,opis:PREFERENCJE[n].opis,wartosc:PREFERENCJE[n].nazwy?PREFERENCJE[n].nazwy[w]:w})),
        zgodaNaPamiec:trwala.zgoda(),notatki:trwala.lista()}),
      usun(co,id=null){
        if(co==='sesja')return sesje.delete(klucz(konto,String(id)))
        if(co==='rozmowy'){const m=moje();m.forEach(([k])=>sesje.delete(k));return m.length>0}
        if(co==='preferencje')return trwale.delete(konto)
        if(co==='notatki'){const n=moje2(),bylo=Object.keys(n.wpisy).length>0;n.wpisy={};return bylo}
        if(co==='wszystko'){const m=moje();m.forEach(([k])=>sesje.delete(k));const p=trwale.delete(konto),n=notatki.delete(konto);return m.length>0||p||n}
        return false
      },
      eksport:()=>JSON.parse(JSON.stringify({konto,sesje:moje().map(([k,s])=>({id:k.split('\u0000')[1],od:s.od,tury:s.tury})),preferencje:pref.wez(),zgodaNaPamiec:trwala.zgoda(),notatki:trwala.lista()}))
    })
  }
  const obraz=konto=>({schemat:1,preferencje:trwale.get(konto)??{wartosci:{},zmiany:{}},notatki:notatki.get(konto)??{zgoda:null,wpisy:{}}})
  async function wczytaj(konto){
    if(!magazyn)return true
    const z=zapisane.get(konto)
    if(z&&z.obraz!==JSON.stringify(obraz(konto)))return true
    try{
      const r=await magazyn.czytaj('pamiec',konto),d=r?.dane
      if(d?.schemat===1){trwale.set(konto,d.preferencje);notatki.set(konto,d.notatki)}
      else if(!r){trwale.delete(konto);notatki.delete(konto)}
      zapisane.set(konto,{wersja:r?.wersja??0,obraz:JSON.stringify(obraz(konto))})
      return true
    }catch(e){if(e?.rodzaj==='uszkodzony')zapisane.set(konto,{wersja:-1,obraz:''});return false}
  }
  async function utrwal(konto){
    const z=zapisane.get(konto),teraz=JSON.stringify(obraz(konto))
    // Bez udanego odczytu nie nadpisujemy: domyślne ustawienia nie mogą zatrzeć zapisanych.
    if(!magazyn||!z||z.obraz===teraz)return true
    for(let i=0;i<3;i++){
      try{z.wersja=(await magazyn.zapisz('pamiec',konto,obraz(konto),z.wersja)).wersja;z.obraz=teraz;return true}
      catch(e){
        if(e?.rodzaj!=='konflikt')return false
        try{z.wersja=(await magazyn.czytaj('pamiec',konto))?.wersja??0}catch{return false}
      }
    }
    return false
  }
  return Object.freeze({dlaKonta,ileSesji:()=>sesje.size,wczytaj,utrwal,zapomnij:konto=>zapisane.delete(konto)})
}
