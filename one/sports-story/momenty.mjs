// Najważniejsze momenty treningu. Wybór z gotowej analizy (mapy/analiza.mjs): nic tu nie jest liczone od nowa.
// Każdy moment ma przedział czasu, więc mapa i wykresy mogą go podświetlić. Gdy danych brakuje, zamiast momentu jest zdanie, dlaczego go nie ma.
import {zegar} from './karty.mjs'
const ile=(x,n=0)=>x.toLocaleString('pl-PL',{minimumFractionDigits:n,maximumFractionDigits:n})
export function momenty(a){
  const m=[],brak=[],pelne=a.kilometry.filter(k=>!k.niepelny&&k.tempo)
  if(pelne.length>=2){
    const naj=pelne.reduce((x,y)=>y.tempo<x.tempo?y:x),wol=pelne.reduce((x,y)=>y.tempo>x.tempo?y:x)
    m.push({id:'najszybszy-km',tytul:'Najszybszy kilometr',opis:naj.nr+'. km w '+zegar(naj.tempo)+'/km',od:naj.od,do:naj.do})
    if(wol.tempo-naj.tempo>=8)m.push({id:'najwolniejszy-km',tytul:'Najwolniejszy kilometr',opis:wol.nr+'. km w '+zegar(wol.tempo)+'/km, o '+zegar(wol.tempo-naj.tempo)+' wolniej od najszybszego',od:wol.od,do:wol.do})
    const p=pelne.slice(0,Math.floor(pelne.length/2)),d=pelne.slice(Math.ceil(pelne.length/2)),sr=l=>l.reduce((s,k)=>s+k.tempo,0)/l.length
    if(pelne.length>=4&&Math.abs(sr(p)-sr(d))>=3)m.push({id:'polowy',tytul:sr(d)<sr(p)?'Druga połowa szybsza':'Pierwsza połowa szybsza',opis:zegar(sr(p))+'/km i '+zegar(sr(d))+'/km',od:d[0].od,do:d.at(-1).do})
  }else brak.push('Trening ma mniej niż dwa pełne kilometry, więc nie ma najszybszego ani najwolniejszego.')
  const zWys=a.kilometry.filter(k=>k.wGore!==null&&k.wGore!==undefined)
  if(zWys.length){const g=zWys.reduce((x,y)=>y.wGore>x.wGore?y:x);if(g.wGore>=15)m.push({id:'podbieg',tytul:'Największy podbieg',opis:'+'+ile(g.wGore)+' m na '+g.nr+'. km'+(g.tempoSkorygowane?', na płaskim to '+zegar(g.tempoSkorygowane)+'/km':''),od:g.od,do:g.do})}
  else if(a.miary.podejscia.wartosc===null)brak.push('Plik nie ma wysokości, więc nie wskażę podbiegów.')
  const odc=a.najlepsze.filter(x=>x.metry>=1000).at(-1)??a.najlepsze.at(-1)
  if(odc)m.push({id:'najlepszy-odcinek',tytul:'Najlepszy odcinek',opis:(odc.metry>=1000?ile(odc.metry/1000,odc.metry%1000?1:0)+' km':odc.metry+' m')+' w '+zegar(odc.czas),od:Math.round(odc.od),do:Math.round(odc.do)})
  if(a.interwaly?.powtorzenia?.length>=2){const p=a.interwaly.powtorzenia,n=p.reduce((x,y)=>y.tempo<x.tempo?y:x),r=Math.max(...p.map(x=>x.tempo))-n.tempo;m.push({id:'powtorzenie',tytul:'Najszybsze powtórzenie',opis:'nr '+n.nr+' w '+zegar(n.czas)+(r>=2?', rozrzut tempa '+zegar(r)+'/km':', wszystkie powtórzenia równo'),od:n.od,do:n.do})}
  if(a.postoje.length){const s=a.postoje.reduce((x,y)=>y.sekundy>x.sekundy?y:x);m.push({id:'postoj',tytul:a.postoje.length===1?'Postój':'Najdłuższy postój z '+a.postoje.length,opis:zegar(s.sekundy)+' w '+zegar(s.od)+' biegu',od:s.od,do:s.do})}
  const luki=a.luki.filter(x=>x.rodzaj!=='ukryte')
  if(luki.length)m.push({id:'luka',tytul:'Luka w śladzie GPS',opis:luki.length+' '+(luki.length===1?'miejsce':'miejsca')+', razem '+zegar(luki.reduce((s,x)=>s+x.sekundy,0))+': na mapie droga jest tam przerywana',od:luki[0].od,do:luki[0].do,ostrzezenie:true})
  if(a.miary.tetnoSrednie.wartosc===null)brak.push('Bez tętna: '+(a.miary.tetnoSrednie.kompletnosc.powod??'urządzenie go nie zapisało')+'.')
  if(a.miary.polozenie.wartosc===null||a.miary.polozenie.wartosc===0)brak.push('Bez śladu GPS: jest czas i dystans, nie ma mapy.')
  return {momenty:m,brak}
}
