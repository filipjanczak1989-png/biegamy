// Podkład mapy pod trasę na karcie. Karta z podkładem pokazuje okolicę, więc powstaje wyłącznie po zgodzie na podkład online
// i po osobnym, świadomym włączeniu przy karcie. Ramka trasy liczy się z tego samego uciętego śladu co kształt na karcie
// (strefy prywatne i końce trasy są już zdjęte) i nie opuszcza urządzenia: służy tylko do ustawienia kamery.
import {ukryj,przytnijKonce} from '../mapy/prywatnosc.mjs'
import {merkator,zMerkatora} from '../mapy/geometria.mjs'
import {tloOnline} from '../mapy/podklad.mjs'
export function ramkaTrasy(p,{strefy=[]}={}){
  const u=strefy.length?ukryj(p,strefy):przytnijKonce(p),pt=u.probki.filter(x=>x.lat!==undefined).map(x=>merkator(x.lat,x.lon))
  if(pt.length<2)return null
  const xs=pt.map(q=>q[0]),ys=pt.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys)
  return {sx:(x0+x1)/2,sy:(y0+y1)/2,bok:Math.max(x1-x0,y1-y0,1e-12)}
}
// Kamera, przy której kwadrat kształtu (bok w jednostkach Merkatora) pokrywa się z kwadratem trasy na karcie.
export function kameraKarty(model,ramka,skala=.5){
  const m=model.elementy.find(e=>e.typ==='mapa'),t=model.elementy.find(e=>e.typ==='trasa')
  if(!m||!t||!ramka)return null
  return {szer:Math.round(m.w*skala),wys:Math.round(m.h*skala),srodek:zMerkatora(ramka.sx,ramka.sy),zoom:Math.log2(Math.min(t.w,t.h)*skala/ramka.bok/512)}
}
export async function podkladKarty(model,ramka,{biblioteka,dostawca,zgoda,jasny=model.motyw==='jasny',czekaj=9000}){
  if(!zgoda?.czy())throw Error('Podkład na karcie wymaga zgody na mapę online.')
  const k=kameraKarty(model,ramka)
  if(!k)throw Error('Ta karta nie ma miejsca na podkład.')
  const d=typeof dostawca==='string'?await (await fetch(dostawca)).json():dostawca,p=document.createElement('div')
  p.style.cssText='position:fixed;left:-10000px;top:0;width:'+k.szer+'px;height:'+k.wys+'px'
  document.body.append(p)
  let tlo
  try{
    await new Promise((ok,blad)=>{
      const pora=setTimeout(()=>blad(Error('Dostawca mapy nie odpowiada. Karta zostaje bez podkładu.')),czekaj)
      tloOnline(p,{biblioteka,dostawca:d,wybor:'minimal',jasny,doObrazu:true,naBlad:t=>{clearTimeout(pora);blad(Error(t))}}).then(t=>{
        tlo=t;t.wymiar()
        // Gotowe, gdy liczba pobranych kafli przestała rosnąć.
        let poprz=-1,spokoj=0
        const sprawdz=()=>{t.kamera(k.srodek,k.zoom,jasny);const n=t.stan().kafli;spokoj=n>0&&n===poprz?spokoj+1:0;poprz=n;if(spokoj>=5){clearTimeout(pora);ok()}else setTimeout(sprawdz,250)}
        sprawdz()
      },blad)
    })
    const kopia=document.createElement('canvas');kopia.width=tlo.obraz().width;kopia.height=tlo.obraz().height
    kopia.getContext('2d').drawImage(tlo.obraz(),0,0)
    return kopia
  }finally{tlo?.zniszcz();p.remove()}
}
