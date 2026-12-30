// Limity kosztów na użytkownika, ochrona przed powtarzaniem wywołań i odcięcie po serii awarii.
// Wszystko liczone lokalnie z rozliczenia adaptera. Przekroczenie limitu nie jest błędem: rozmowa wraca do odpowiedzi lokalnych.
// Z magazynem (trwalosc/magazyn.mjs) wykorzystany budżet i klucze niedawnych wywołań przeżywają restart, a dwie sesje tego samego konta
// dopisują się do jednego rekordu. Przed wywołaniem zapisywana jest rezerwacja: awaria między wywołaniem a rozliczeniem nie zeruje kosztu.
// W rekordzie są tylko kwoty, liczniki i skróty kluczy. Treści pytań i odpowiedzi w nim nie ma.
import {skrot} from '../rdzen/tekst.mjs'
export const LIMITY=Object.freeze({dzienneUSD:.02,miesieczneUSD:.30,naMinute:6,dzienneWywolania:120,calyDzienUSD:5,oknoPowtorki:15000,awarii:3,przerwaPoAwariach:60000})
export const SCHEMAT_BUDZETU=1
const WSPOLNE='*'
const dzien=ms=>new Date(ms).toISOString().slice(0,10),miesiac=ms=>new Date(ms).toISOString().slice(0,7)

export function budzet({zegar=Date.now,limity=LIMITY,magazyn=null}={}){
  const konta=new Map(),wLocie=new Map(),niedawne=new Map()
  const obwod={awarie:0,otwartyDo:0}
  const stat={dozwolone:0,odmowy:{},zlaczone:0,powtorki:0,usd:0,wywolania:0,konflikty:0,bledyMagazynu:0}
  const pusty=t=>({schemat:SCHEMAT_BUDZETU,dzien:dzien(t),miesiac:miesiac(t),usdDzien:0,usdMiesiac:0,ileDzien:0,klucze:{}})
  const przewin=(x,t)=>{
    if(x.dzien!==dzien(t)){x.dzien=dzien(t);x.usdDzien=0;x.ileDzien=0}
    if(x.miesiac!==miesiac(t)){x.miesiac=miesiac(t);x.usdMiesiac=0}
    for(const k of Object.keys(x.klucze))if(t-x.klucze[k]>=limity.oknoPowtorki)delete x.klucze[k]
    return x
  }
  const wez=k=>{
    const t=zegar()
    let x=konta.get(k)
    if(!x){x={...pusty(t),minuty:[],zalegle:{usd:0,ile:0},wczytany:!magazyn,nieznany:false};konta.set(k,x)}
    przewin(x,t)
    x.minuty=x.minuty.filter(m=>t-m<60000)
    return x
  }
  const poprawny=d=>d?.schemat===SCHEMAT_BUDZETU&&[d.usdDzien,d.usdMiesiac,d.ileDzien].every(n=>Number.isFinite(n)&&n>=0)&&typeof d.klucze==='object'
  const dodaj=(x,{usd=0,ile=0,klucz=null},t)=>{x.usdDzien=Math.max(0,x.usdDzien+usd);x.usdMiesiac=Math.max(0,x.usdMiesiac+usd);x.ileDzien+=ile;if(klucz)x.klucze[klucz]=t}
  // Dopisuje zmianę do rekordu w magazynie. Przy konflikcie czyta aktualny rekord i dopisuje jeszcze raz, więc równoległe sesje się sumują.
  async function dopisz(konto,zmiana,{wolnyKlucz=false}={}){
    const x=wez(konto),t=zegar()
    if(!magazyn){
      if(wolnyKlucz&&zmiana.klucz&&x.klucze[zmiana.klucz]!==undefined)return 'zajete'
      dodaj(x,zmiana,t);return true
    }
    for(let i=0;i<6;i++){
      try{
        const r=await magazyn.czytaj('budzet',konto)
        if(r&&!poprawny(r.dane))throw Object.assign(Error('schemat'),{rodzaj:'uszkodzony'})
        const baza=przewin(r?{...r.dane,klucze:{...r.dane.klucze}}:pusty(t),t)
        if(wolnyKlucz&&zmiana.klucz&&baza.klucze[zmiana.klucz]!==undefined){Object.assign(x,baza,{wczytany:true,nieznany:false});return 'zajete'}
        dodaj(baza,{usd:zmiana.usd+x.zalegle.usd,ile:(zmiana.ile??0)+x.zalegle.ile,klucz:zmiana.klucz},t)
        await magazyn.zapisz('budzet',konto,baza,r?.wersja??0)
        Object.assign(x,baza,{wczytany:true,nieznany:false,zalegle:{usd:0,ile:0}})
        return true
      }catch(e){
        if(e?.rodzaj==='konflikt'){stat.konflikty++;continue}
        stat.bledyMagazynu++
        if(e?.rodzaj==='uszkodzony'){
          // Nie wiadomo, ile wydano. Zakładamy wyczerpany limit dnia: jutro limit wróci sam, a dziś nikt nie wyda go drugi raz.
          const awaryjny={...pusty(t),usdDzien:limity.dzienneUSD,usdMiesiac:Math.max(x.usdMiesiac,limity.dzienneUSD),ileDzien:x.ileDzien}
          try{await magazyn.zapisz('budzet',konto,awaryjny,-1);Object.assign(x,awaryjny,{wczytany:true,nieznany:false})}catch{x.nieznany=true}
          return false
        }
        // Magazyn niedostępny: zmiana zostaje w pamięci i czeka na następny udany zapis.
        dodaj(x,zmiana,t);x.zalegle.usd+=zmiana.usd??0;x.zalegle.ile+=zmiana.ile??0;x.nieznany=!x.wczytany
        return false
      }
    }
    dodaj(x,zmiana,t);x.zalegle.usd+=zmiana.usd??0;x.zalegle.ile+=zmiana.ile??0
    return false
  }
  const odmow=p=>{stat.odmowy[p]=(stat.odmowy[p]??0)+1;return p}
  return Object.freeze({stat,limity,
    // Odczyt stanu konta i wspólnego licznika przed wypowiedzią. Bez magazynu nic nie robi.
    async wczytaj(konto){
      if(!magazyn)return true
      const a=await dopisz(konto,{usd:0,ile:0}),b=await dopisz(WSPOLNE,{usd:0,ile:0})
      return a===true&&b===true
    },
    // null: wolno. Napis: powód odmowy.
    powod(konto,szacunekUSD=0){
      const x=wez(konto),o=wez(WSPOLNE),t=zegar()
      // Nie wiemy, ile wydano: model czeka, rozmowa idzie lokalnie.
      if(x.nieznany||!x.wczytany||o.nieznany||!o.wczytany)return odmow('budzet-nieznany')
      if(t<obwod.otwartyDo)return odmow('model-niedostepny')
      if(x.minuty.length>=limity.naMinute)return odmow('za-czesto')
      if(x.ileDzien>=limity.dzienneWywolania)return odmow('limit-wywolan')
      if(x.usdDzien+szacunekUSD>limity.dzienneUSD)return odmow('limit-dzienny')
      if(x.usdMiesiac+szacunekUSD>limity.miesieczneUSD)return odmow('limit-miesieczny')
      if(o.usdDzien+szacunekUSD>limity.calyDzienUSD)return odmow('limit-wspolny')
      return null
    },
    // Wykonuje wywołanie co najwyżej raz dla tego samego klucza: równoległe prośby czekają na jedną odpowiedź, powtórka w krótkim oknie
    // dostaje poprzedni wynik, a powtórka po restarcie albo z drugiej sesji (klucz jest w magazynie, wyniku już nie ma) kończy się odmową 'powtorka'.
    async raz(konto,klucz,wykonaj,szacunekUSD=0){
      const k=konto+'|'+klucz,t=zegar(),stare=niedawne.get(k)
      if(stare&&t-stare.czas<limity.oknoPowtorki){stat.powtorki++;return stare.wynik}
      if(wLocie.has(k)){stat.zlaczone++;return wLocie.get(k)}
      // Miejsce w limicie na minutę zajmowane od razu, zanim cokolwiek zaczeka: równoległe prośby nie prześlizgną się razem.
      wez(konto).minuty.push(t)
      const p=(async()=>{
        try{
          const rezerwa=magazyn?szacunekUSD:0
          if(await dopisz(konto,{usd:rezerwa,ile:1,klucz:skrot(klucz)},{wolnyKlucz:true})==='zajete'){stat.powtorki++;odmow('powtorka');throw Object.assign(Error('To wywołanie już rozliczono'),{rodzaj:'powtorka'})}
          stat.wywolania++;stat.dozwolone++
          let w
          try{w=await wykonaj()}catch(e){
            await dopisz(konto,{usd:-rezerwa,ile:0})
            if(++obwod.awarie>=limity.awarii){obwod.otwartyDo=zegar()+limity.przerwaPoAwariach;obwod.awarie=0}
            throw e
          }
          const usd=w?.usd??0
          await dopisz(konto,{usd:usd-rezerwa,ile:0})
          await dopisz(WSPOLNE,{usd,ile:0})
          stat.usd+=usd
          obwod.awarie=0
          niedawne.set(k,{czas:zegar(),wynik:w})
          if(niedawne.size>500)niedawne.delete(niedawne.keys().next().value)
          return w
        }finally{wLocie.delete(k)}
      })()
      wLocie.set(k,p)
      return p
    },
    usunKonto(konto){konta.delete(konto);for(const k of [...niedawne.keys()])if(k.startsWith(konto+'|'))niedawne.delete(k)},
    stan:konto=>{const x=wez(konto);return {usdDzien:x.usdDzien,usdMiesiac:x.usdMiesiac,wywolanDzis:x.ileDzien,modelOdcietyDo:obwod.otwartyDo,nieznany:x.nieznany||!x.wczytany}}
  })
}
