// Poziom C: model z zewnątrz może zmienić słowa gotowej odpowiedzi. Domyślnie wyłączony. Bez modelu, bez zgody i po każdej awarii zostaje tekst policzony na miejscu.
// Wychodzi tylko pakiet Cloud II (pakiet-biegu.mjs): gotowe liczby bez trasy, próbek i numeru biegu. Tętno wymaga osobnej zgody.
import {pakietBiegu,INSTRUKCJA_BIEGU} from '/sport-science/pakiet-biegu.mjs'
import {sprawdzOdpowiedz} from '/sport-science/walidator-biegu.mjs'
import {plaski} from '/wiechu/lokalne.mjs'
// Przyczyny i objawy, których nie ma w gotowej odpowiedzi, model dopisał sam.
const DOPISANE=/\b(?:pogod\w*|upal\w*|wiatr\w*|deszcz\w*|mroz\w*|zmecz\w*|przetrenowan\w*|odwodn\w*|glikogen\w*|niewyspan\w*|sen|snu|stres\w*|chorob\w*|chor[aey]\w*|przezieb\w*|kontuz\w*|uraz\w*|bol|boli\w*|serc\w*|lekar\w*|zdrow\w*|regenerac\w*|form[aeiy]|cwicz\w*|powinien\w*|powinn\w*|zwieksz\w*|zmniejsz\w*)\b/g
export function zewnetrzny({zapytaj,czasMs=8000}){
  const zgody={model:false,zdrowie:false},stan={wyslane:0,ostatni:'wyłączony'}
  async function ujmij({wynik,analiza,watek,pytanie},sygnal){
    const lokalnie=powod=>{stan.ostatni=powod;return wynik}
    if(!zgody.model)return lokalnie('wyłączony')
    // Braki, granice, pokazywanie i gdybanie brzmią zawsze tak samo.
    if(wynik.stop||wynik.wykonaj||wynik.czesci.length<2||/^hip|^zdrowie|^dlaczego-tak|^wiarygodnosc/.test(wynik.temat??''))return lokalnie('niepotrzebny')
    const p=pakietBiegu(analiza,{poziom:'szybki',zgody:{model:true,sport:true,zdrowie:zgody.zdrowie},pytanie,watek})
    const wolno=wynik.fakty.filter(f=>zgody.zdrowie||f.zgoda!=='zdrowie');if(!p.pakiet||wolno.length<wynik.fakty.length)return lokalnie('bez zgody na tętno')
    const pakiet={...p.pakiet,l:wolno.map(f=>[f.id,f.nazwa,f.zapis]),o:wynik.czesci.map(c=>[c.rodzaj,c.tekst])}
    if(sygnal?.aborted)return lokalnie('przerwane przed wywołaniem')
    const stop=new AbortController,koniec=()=>stop.abort();sygnal?.addEventListener('abort',koniec,{once:true});const zegar=setTimeout(koniec,czasMs)
    try{
      stan.wyslane++
      const tekst=await Promise.race([zapytaj({instrukcja:INSTRUKCJA_BIEGU,pakiet},{sygnal:stop.signal}),new Promise((_,nie)=>stop.signal.addEventListener('abort',()=>nie(Error('czas')),{once:true}))])
      if(!zgody.model||sygnal?.aborted)return lokalnie('przerwane')
      if(typeof tekst!=='string'||!tekst.trim()||tekst.length>900)return lokalnie('odrzucony: kształt')
      if(!sprawdzOdpowiedz(tekst,wolno).zgodne)return lokalnie('odrzucony: liczba')
      const nasze=plaski(wynik.tekst);if((plaski(tekst).match(DOPISANE)??[]).some(x=>!nasze.includes(x)))return lokalnie('odrzucony: dopisana przyczyna')
      // Zastrzeżenia zostają w brzmieniu z silnika.
      const stale=wynik.czesci.filter(c=>['granica','brak','uwaga','hipoteza'].includes(c.rodzaj)&&!tekst.includes(c.tekst));stan.ostatni='użyty'
      const czesci=[{rodzaj:'fakt',tekst:tekst.trim()},...stale];return {...wynik,czesci,tekst:czesci.map(c=>c.tekst).join(' '),model:true}
    }catch{return lokalnie('awaria')}finally{clearTimeout(zegar);sygnal?.removeEventListener('abort',koniec)}
  }
  return {ujmij,zgody:()=>({...zgody}),ustaw(z){zgody.model=z.model===true;zgody.zdrowie=zgody.model&&z.zdrowie===true},stan:()=>({...stan})}
}
