// Pamięć rozmowy. Dwie osobne rzeczy: pamięć sesji (ulotna, do pół godziny ciszy) i trwałe preferencje (krótka lista dozwolonych ustawień).
// Izolacja: wszystko wychodzi przez obiekt związany z jednym kontem. Nie ma metody, która przyjmuje cudze konto.
// Zdrowie: zdanie o objawie zostawia w sesji tylko znacznik bez słów. Do preferencji zdrowie nie wchodzi nigdy.
// Do modelu idzie najwyżej kilka ostatnich wypowiedzi i jednozdaniowe streszczenie tematów, nigdy cała historia.
export const GRANICE_PAMIECI=Object.freeze({tur:60,ciszaMin:30,doModelu:4,znakow:160,sesji:8})
export const PREFERENCJE=Object.freeze({
  gadatliwosc:{opis:'Długość odpowiedzi',wartosci:[0,1,2,3],nazwy:['najkrócej','krótko','normalnie','szczegółowo']},
  osobowosc:{opis:'Styl',wartosci:[0,1,2],nazwy:['rzeczowo','ciepło','z humorem']},
  zwrot:{opis:'Jak się zwracać',wzor:/^[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]{1,19}$/}
})
const NAZWA_TEMATU={plan:'plan',suma:'kilometry',tempo:'tempo',trening:'treningi',rekord:'rekordy',start:'start',porownanie:'porównanie tygodni',przelicz:'przeliczanie tempa','zmiana-planu':'zmiana planu',wiedza:'wiedza o bieganiu'}

export function magazynPamieci({zegar=Date.now}={}){
  const sesje=new Map(),trwale=new Map(),klucz=(k,s)=>k+'\u0000'+s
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
    return Object.freeze({konto,sesja,preferencje:Object.freeze(pref),
      // Kontrola człowieka: co jest pamiętane, usuwanie części albo całości, kopia.
      wykaz:()=>({sesje:moje().map(([k,s])=>({id:k.split('\u0000')[1],wypowiedzi:s.tury.length,od:s.od,ostatnio:s.ostatnio,tematy:Object.keys(s.tematy)})),
        preferencje:Object.entries(pref.wez()).map(([n,w])=>({nazwa:n,opis:PREFERENCJE[n].opis,wartosc:PREFERENCJE[n].nazwy?PREFERENCJE[n].nazwy[w]:w}))}),
      usun(co,id=null){
        if(co==='sesja')return sesje.delete(klucz(konto,String(id)))
        if(co==='rozmowy'){const m=moje();m.forEach(([k])=>sesje.delete(k));return m.length>0}
        if(co==='preferencje')return trwale.delete(konto)
        if(co==='wszystko'){const m=moje();m.forEach(([k])=>sesje.delete(k));const p=trwale.delete(konto);return m.length>0||p}
        return false
      },
      eksport:()=>JSON.parse(JSON.stringify({konto,sesje:moje().map(([k,s])=>({id:k.split('\u0000')[1],od:s.od,tury:s.tury})),preferencje:pref.wez()}))
    })
  }
  return Object.freeze({dlaKonta,ileSesji:()=>sesje.size})
}
