// Mapy offline z archiwów PMTiles. Region leży w prywatnym magazynie przeglądarki (OPFS) i jest czytany kawałkami: bez sieci, bez dostawcy, bez zgody
// na połączenie, bo połączenia nie ma. Część liczącą (nagłówek, kontrola, budżet) da się sprawdzić w Node; magazyn i protokół działają w przeglądarce.
export const KONTRAKT_OFFLINE='biegamy-mapy-offline-v1'
export const PROTOKOL='mapa-offline'
// Domyślny budżet na mapy w urządzeniu. Osoba może go zmienić; pobieranie ponad budżet jest odmawiane przed pierwszym bajtem.
export const BUDZETY=[2,8,16,64].map(mb=>mb*1048576)
const MB=1048576
export const opisRozmiaru=b=>b===null||b===undefined?'—':b<1024?b+' B':b<MB?(b/1024).toLocaleString('pl-PL',{maximumFractionDigits:0})+' kB':(b/MB).toLocaleString('pl-PL',{minimumFractionDigits:1,maximumFractionDigits:1})+' MB'

// Nagłówek PMTiles w wersji 3: 127 bajtów, liczby od najmłodszego bajtu. Zwraca null, gdy to nie jest takie archiwum.
export function naglowek(bajty){
  const b=bajty instanceof Uint8Array?bajty:new Uint8Array(bajty)
  if(b.length<127||String.fromCharCode(...b.subarray(0,7))!=='PMTiles')return null
  const w=new DataView(b.buffer,b.byteOffset,127),u64=o=>Number(w.getBigUint64(o,true)),e7=o=>w.getInt32(o,true)/1e7
  return {wersja:b[7],korzen:{od:u64(8),dlugosc:u64(16)},metadane:{od:u64(24),dlugosc:u64(32)},liscie:{od:u64(40),dlugosc:u64(48)},dane:{od:u64(56),dlugosc:u64(64)},
    kafli:u64(72),wpisow:u64(80),tresci:u64(88),kompresjaKafli:b[98],rodzajKafli:b[99],zoom:{od:b[100],do:b[101]},ramka:{zachod:e7(102),poludnie:e7(106),wschod:e7(110),polnoc:e7(114)}}
}
// Kontrola archiwum przed użyciem. Stan: dobre, niekompletne (urwane pobieranie) albo uszkodzone (zła treść). Powód jest zdaniem dla osoby.
export function sprawdzArchiwum({poczatek,rozmiar,oczekiwane=null,sha256=null}){
  const zle=(stan,powod)=>({stan,powod}),o=oczekiwane
  if(o&&rozmiar<o.bajty)return zle('niekompletne','Pobrano '+opisRozmiaru(rozmiar)+' z '+opisRozmiaru(o.bajty)+'. Pobierz region ponownie.')
  if(rozmiar<127)return zle('niekompletne','Plik jest krótszy niż nagłówek archiwum.')
  const n=naglowek(poczatek)
  if(!n)return zle('uszkodzone','To nie jest archiwum map PMTiles.')
  if(n.wersja!==3)return zle('uszkodzone','Nieobsługiwana wersja archiwum: '+n.wersja+'.')
  if(n.rodzajKafli!==1)return zle('uszkodzone','Archiwum nie zawiera kafli wektorowych.')
  if(n.zoom.od>n.zoom.do||n.ramka.zachod>=n.ramka.wschod||n.ramka.poludnie>=n.ramka.polnoc)return zle('uszkodzone','Nagłówek archiwum ma niespójny zasięg.')
  for(const [nazwa,c] of [['katalog',n.korzen],['metadane',n.metadane],['katalogi liści',n.liscie],['kafle',n.dane]])if(c.od+c.dlugosc>rozmiar)return zle('niekompletne','Plik kończy się przed końcem części „'+nazwa+'”. Pobierz region ponownie.')
  if(o&&rozmiar!==o.bajty)return zle('uszkodzone','Rozmiar pliku ('+opisRozmiaru(rozmiar)+') nie zgadza się z katalogiem ('+opisRozmiaru(o.bajty)+').')
  if(o&&sha256&&sha256!==o.sha256)return zle('uszkodzone','Suma kontrolna nie zgadza się z katalogiem. Usuń region i pobierz go ponownie.')
  return {stan:'dobre',powod:null,naglowek:n}
}
// Czy region zmieści się w budżecie i w wolnym miejscu urządzenia. wolne: null, gdy przeglądarka go nie podaje.
export function czyZmiesci(bajty,{zajete,budzet,wolne=null}){
  if(zajete+bajty>budzet)return {wolno:false,powod:'Region ma '+opisRozmiaru(bajty)+', a w budżecie map zostało '+opisRozmiaru(Math.max(0,budzet-zajete))+'. Usuń inny region albo zwiększ budżet.'}
  if(wolne!==null&&bajty>wolne)return {wolno:false,powod:'Na urządzeniu brakuje miejsca: potrzeba '+opisRozmiaru(bajty)+', jest '+opisRozmiaru(wolne)+'.'}
  return {wolno:true,powod:null}
}
// Jaka część śladu leży w ramce regionu. Poza ramką podkładu nie ma i widać samą trasę.
export function pokrycieSladu(ramka,punkty){
  const p=punkty.filter(x=>x.lat!==undefined&&x.lon!==undefined)
  return p.length?p.filter(x=>x.lon>=ramka.zachod&&x.lon<=ramka.wschod&&x.lat>=ramka.poludnie&&x.lat<=ramka.polnoc).length/p.length:null
}
// Który pobrany region najlepiej obejmuje ślad: najpierw pokrycie, przy równym większa szczegółowość.
export function regionDlaSladu(regiony,punkty){
  const k=regiony.map(r=>({region:r,pokrycie:pokrycieSladu(r.ramka,punkty)})).filter(x=>x.pokrycie>0).sort((a,b)=>b.pokrycie-a.pokrycie||b.region.zoom.do-a.region.zoom.do)
  return k[0]??null
}
// Opis podkładu w kształcie, którego oczekuje podklad.mjs. Adresy mają własny protokół i własny host strony, więc nie wychodzą do sieci.
export function dostawcaOffline(region,katalog,host){
  return {nazwa:'Mapa offline: '+region.nazwa,offline:true,host,zrodlo:PROTOKOL+'://'+host+'/'+region.id,glify:PROTOKOL+'://'+host+'/czcionki/{fontstack}/{range}',czcionki:{zwykla:'Noto Sans Regular',gruba:'Noto Sans Bold'},
    maksZoom:region.zoom.do,podpis:katalog.podpis,licencjaDanych:'ODbL',koszt:'bez połączeń; '+opisRozmiaru(region.bajty)+' na urządzeniu'}
}
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')

// Magazyn regionów w OPFS. Pliki: <id>.pmtiles (gotowy), <id>.czesc (pobieranie w toku albo urwane), czcionki/<krój>/<zakres>.pbf.
export async function magazyn(nazwa='mapy-offline'){
  const korzen=await (await navigator.storage.getDirectory()).getDirectoryHandle(nazwa,{create:true})
  const uchwyt=async (plik,tworz=false)=>{try{return await korzen.getFileHandle(plik,{create:tworz})}catch{return null}}
  const zapisz=async (plik,dane)=>{const z=await (await uchwyt(plik,true)).createWritable();await z.write(dane);await z.close()}
  const M={
    async lista(){const w=[];for await(const [n,h] of korzen.entries())if(h.kind==='file'&&/\.(pmtiles|czesc)$/.test(n))w.push({id:n.replace(/\.(pmtiles|czesc)$/,''),czesc:n.endsWith('.czesc'),bajty:(await h.getFile()).size});return w},
    async zajete(){return (await M.lista()).reduce((n,x)=>n+x.bajty,0)},
    async plik(id){return (await uchwyt(id+'.pmtiles'))?.getFile()??null},
    // Stan regionu na urządzeniu wobec katalogu. pelna: liczy sumę kontrolną całego pliku (wolniejsze, na żądanie i po pobraniu).
    async stan(region,{pelna=false}={}){
      const czesc=await uchwyt(region.id+'.czesc'),gotowy=await uchwyt(region.id+'.pmtiles')
      if(!gotowy)return czesc?{stan:'niekompletne',powod:'Pobieranie zostało przerwane ('+opisRozmiaru((await czesc.getFile()).size)+' z '+opisRozmiaru(region.bajty)+').',bajty:(await czesc.getFile()).size}:{stan:'brak',powod:null,bajty:0}
      const f=await gotowy.getFile(),poczatek=new Uint8Array(await f.slice(0,127).arrayBuffer())
      return {...sprawdzArchiwum({poczatek,rozmiar:f.size,oczekiwane:region,sha256:pelna?hex(await crypto.subtle.digest('SHA-256',await f.arrayBuffer())):null}),bajty:f.size}
    },
    // Pobiera region z własnego serwera aplikacji. Zapis idzie do pliku .czesc; nazwę gotowego dostaje dopiero po kontroli rozmiaru i sumy.
    async pobierz(region,adres,{naPostep,sygnal,urwijPo=null}={}){
      const o=await fetch(adres,{signal:sygnal,credentials:'omit'})
      if(!o.ok)throw Error('Serwer nie oddał regionu ('+o.status+').')
      const z=await (await uchwyt(region.id+'.czesc',true)).createWritable(),czytnik=o.body.getReader()
      let ile=0
      try{
        for(;;){const {done,value}=await czytnik.read();if(done)break
          // urwijPo służy tylko laboratorium: udaje zerwane połączenie w połowie pliku.
          if(urwijPo!==null&&ile+value.length>urwijPo){await z.write(value.subarray(0,urwijPo-ile));ile=urwijPo;await czytnik.cancel();throw Error('Połączenie zerwane w trakcie pobierania.')}
          await z.write(value);ile+=value.length;naPostep?.(ile,region.bajty)}
      }finally{await z.close()}
      const f=await (await uchwyt(region.id+'.czesc')).getFile(),k=sprawdzArchiwum({poczatek:new Uint8Array(await f.slice(0,127).arrayBuffer()),rozmiar:f.size,oczekiwane:region,sha256:hex(await crypto.subtle.digest('SHA-256',await f.arrayBuffer()))})
      if(k.stan!=='dobre'){if(k.stan==='uszkodzone')await korzen.removeEntry(region.id+'.czesc');throw Error(k.powod)}
      await zapisz(region.id+'.pmtiles',f);await korzen.removeEntry(region.id+'.czesc')
      return k
    },
    async usun(id){let n=0;for(const p of [id+'.pmtiles',id+'.czesc'])try{await korzen.removeEntry(p);n++}catch{}return n>0},
    async usunWszystko(){for(const x of await M.lista())await M.usun(x.id);try{await korzen.removeEntry('czcionki',{recursive:true})}catch{}},
    async czcionki(katalog,baza,{sygnal}={}){
      const k=await korzen.getDirectoryHandle('czcionki',{create:true})
      for(const c of katalog.czcionki){const [kroj,plik]=c.plik.split('/'),d=await k.getDirectoryHandle(kroj,{create:true})
        try{if((await (await d.getFileHandle(plik)).getFile()).size===c.bajty)continue}catch{}
        const o=await fetch(baza+encodeURIComponent(kroj)+'/'+plik,{signal:sygnal,credentials:'omit'});if(!o.ok)throw Error('Serwer nie oddał czcionek mapy.')
        const z=await (await d.getFileHandle(plik,{create:true})).createWritable();await z.write(await o.arrayBuffer());await z.close()}
    },
    async czcionka(kroj,zakres){try{return await (await (await (await (await korzen.getDirectoryHandle('czcionki')).getDirectoryHandle(kroj)).getFileHandle(zakres+'.pbf')).getFile()).arrayBuffer()}catch{return null}},
    // Tylko laboratorium: psuje bajty w środku gotowego archiwum, żeby pokazać wykrycie uszkodzenia.
    async uszkodz(id,{od=null,ile=4096}={}){const f=await M.plik(id);if(!f)return false;const b=new Uint8Array(await f.arrayBuffer()),p=od??Math.floor(b.length/2);b.fill(0x5a,p,Math.min(b.length,p+ile));await zapisz(id+'.pmtiles',b);return true}
  }
  return M
}
// Podłącza magazyn do MapLibre jako własny protokół. Każdy adres mapa-offline:// jest obsługiwany z pliku; nic nie idzie do sieci.
// biblioteka: globalny maplibregl. czytnik: globalny pmtiles (klasa PMTiles). naBlad: wołane przy pierwszym nieczytelnym kaflu regionu.
export function podlacz(biblioteka,czytnik,sklad,{naBlad}={}){
  const otwarte=new Map,licznik={kafli:0,pustych:0,bledow:0,czcionek:0,bajtow:0}
  const archiwum=id=>{
    if(!otwarte.has(id))otwarte.set(id,new czytnik.PMTiles({getKey:()=>PROTOKOL+':'+id,async getBytes(od,dlugosc){const f=await sklad.plik(id);if(!f)throw Error('Regionu '+id+' nie ma na urządzeniu.');return {data:await f.slice(od,od+dlugosc).arrayBuffer()}}}))
    return otwarte.get(id)
  }
  biblioteka.addProtocol(PROTOKOL,async zadanie=>{
    const u=new URL(zadanie.url),cz=u.pathname.split('/').filter(Boolean).map(decodeURIComponent)
    if(cz[0]==='czcionki'){licznik.czcionek++;return {data:await sklad.czcionka(cz[1],cz[2])??new ArrayBuffer(0)}}
    const a=archiwum(cz[0])
    try{
      if(cz.length===1){const n=await a.getHeader(),m=await a.getMetadata()
        return {data:{tilejson:'3.0.0',tiles:[PROTOKOL+'://'+u.host+'/'+encodeURIComponent(cz[0])+'/{z}/{x}/{y}'],minzoom:n.minZoom,maxzoom:n.maxZoom,bounds:[n.minLon,n.minLat,n.maxLon,n.maxLat],vector_layers:m.vector_layers??[],attribution:m.attribution??''}}}
      const k=await a.getZxy(Number(cz[1]),Number(cz[2]),Number(cz[3]))
      if(!k?.data){licznik.pustych++;return {data:new ArrayBuffer(0)}}
      licznik.kafli++;licznik.bajtow+=k.data.byteLength
      return {data:k.data}
    }catch(e){licznik.bledow++;if(licznik.bledow===1)naBlad?.(cz[0],e);throw e}
  })
  return {licznik,zamknij(id){otwarte.delete(id)},odlacz(){biblioteka.removeProtocol(PROTOKOL);otwarte.clear()}}
}
