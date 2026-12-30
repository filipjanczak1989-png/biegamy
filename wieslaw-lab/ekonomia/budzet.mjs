// Limity kosztów na użytkownika, ochrona przed powtarzaniem wywołań i odcięcie po serii awarii.
// Wszystko liczone lokalnie z rozliczenia adaptera. Przekroczenie limitu nie jest błędem: rozmowa wraca do odpowiedzi lokalnych.
export const LIMITY=Object.freeze({dzienneUSD:.02,miesieczneUSD:.30,naMinute:6,dzienneWywolania:120,calyDzienUSD:5,oknoPowtorki:15000,awarii:3,przerwaPoAwariach:60000})
const dzien=ms=>new Date(ms).toISOString().slice(0,10),miesiac=ms=>new Date(ms).toISOString().slice(0,7)

export function budzet({zegar=Date.now,limity=LIMITY}={}){
  const konta=new Map(),wLocie=new Map(),niedawne=new Map(),ogolem={dzien:null,usd:0}
  const obwod={awarie:0,otwartyDo:0}
  const stat={dozwolone:0,odmowy:{},zlaczone:0,powtorki:0,usd:0,wywolania:0}
  const wez=k=>{
    const t=zegar()
    let x=konta.get(k)
    if(!x){x={dzien:dzien(t),miesiac:miesiac(t),usdDzien:0,usdMiesiac:0,ileDzien:0,minuty:[]};konta.set(k,x)}
    if(x.dzien!==dzien(t)){x.dzien=dzien(t);x.usdDzien=0;x.ileDzien=0}
    if(x.miesiac!==miesiac(t)){x.miesiac=miesiac(t);x.usdMiesiac=0}
    x.minuty=x.minuty.filter(m=>t-m<60000)
    if(ogolem.dzien!==dzien(t)){ogolem.dzien=dzien(t);ogolem.usd=0}
    return x
  }
  const odmow=p=>{stat.odmowy[p]=(stat.odmowy[p]??0)+1;return p}
  return Object.freeze({stat,limity,
    // null: wolno. Napis: powód odmowy.
    powod(konto,szacunekUSD=0){
      const x=wez(konto),t=zegar()
      if(t<obwod.otwartyDo)return odmow('model-niedostepny')
      if(x.minuty.length>=limity.naMinute)return odmow('za-czesto')
      if(x.ileDzien>=limity.dzienneWywolania)return odmow('limit-wywolan')
      if(x.usdDzien+szacunekUSD>limity.dzienneUSD)return odmow('limit-dzienny')
      if(x.usdMiesiac+szacunekUSD>limity.miesieczneUSD)return odmow('limit-miesieczny')
      if(ogolem.usd+szacunekUSD>limity.calyDzienUSD)return odmow('limit-wspolny')
      return null
    },
    // Wykonuje wywołanie co najwyżej raz dla tego samego klucza: równoległe prośby czekają na jedną odpowiedź, a powtórka w krótkim oknie dostaje poprzedni wynik.
    async raz(konto,klucz,wykonaj){
      const k=konto+'|'+klucz,t=zegar(),stare=niedawne.get(k)
      if(stare&&t-stare.czas<limity.oknoPowtorki){stat.powtorki++;return stare.wynik}
      if(wLocie.has(k)){stat.zlaczone++;return wLocie.get(k)}
      const x=wez(konto)
      x.minuty.push(t);x.ileDzien++;stat.wywolania++;stat.dozwolone++
      const p=(async()=>{
        try{
          const w=await wykonaj()
          const usd=w?.usd??0
          x.usdDzien+=usd;x.usdMiesiac+=usd;ogolem.usd+=usd;stat.usd+=usd
          obwod.awarie=0
          niedawne.set(k,{czas:zegar(),wynik:w})
          if(niedawne.size>500)niedawne.delete(niedawne.keys().next().value)
          return w
        }catch(e){
          if(++obwod.awarie>=limity.awarii){obwod.otwartyDo=zegar()+limity.przerwaPoAwariach;obwod.awarie=0}
          throw e
        }finally{wLocie.delete(k)}
      })()
      wLocie.set(k,p)
      return p
    },
    stan:konto=>{const x=wez(konto);return {usdDzien:x.usdDzien,usdMiesiac:x.usdMiesiac,wywolanDzis:x.ileDzien,modelOdcietyDo:obwod.otwartyDo}}
  })
}
