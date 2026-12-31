// Dziennik One dla dziesięciu lat: te same decyzje co bramka-fit.mjs (telefon, zrodlo, reczny, przejmij, popraw), ale w pamięci, bo bramka przy każdym zapisie czyta całą historię.
// Porównanie biegów, wybór pomiaru i korekta to prawdziwe funkcje One. Zgodność z prawdziwą bramką sprawdza odbior/dziesiec-lat-bramka.mjs.
import {fileURLToPath,pathToFileURL} from 'node:url'
import {przesuniecie} from './dziesiec-lat-dane.mjs'
import {join} from 'node:path'
const ONE=process.env.ONE?pathToFileURL(join(process.env.ONE,'/')).href:new URL('../../',import.meta.url).href,z=n=>import(new URL(n,ONE).href)
export const [{porownaj,nakladanie},{dataLokalna,poKorekcie,podsumujImporty},{najlepszy,koniec},rekordy,akcje,trendy,odznaki]=await Promise.all(['ten-sam-bieg.mjs','dziennik.mjs','sport-science/zasady-wysilku.mjs','rekordy.mjs','akcje.mjs','nauka-okresow.mjs','sport-science/odznaki-okresy.mjs'].map(z))
export const SCIEZKA=fileURLToPath(ONE)
// Decyzja Dyrektora z 31.12.2026 (łatka 03). Gdy silnik ma już tę zasadę, ten warunek niczego nie dodaje.
const telefon=w=>w.zrodlo==='gps'
// Jak zgodnyCzas w One: wystarczy zgoda którejkolwiek z miar (czas całkowity, czas w ruchu) jednego zapisu z którąkolwiek drugiego.
const miary=w=>[w.czas,w.ruch].filter(x=>x>0),czasZgodny=(a,b)=>miary(a).some(x=>miary(b).some(y=>Math.abs(x-y)<=Math.max(10,.01*Math.max(x,y))))
export const przestawiony=(a,b)=>{const d=Math.abs(a.utc-b.utc),g=Math.round(d/36e5);return !(telefon(a)&&telefon(b))&&[a,b].every(w=>w.dostawca!=='reczny')&&a.rodzaj===b.rodzaj&&g>=1&&g<=3&&Math.abs(d-g*36e5)<=12e4&&Math.abs(a.metry-b.metry)<=Math.max(300,.05*Math.max(a.metry,b.metry))&&czasZgodny(a,b)}
// Propozycja (łatka 04): w podróży zegarek zostaje przy godzinie z domu, więc przesunięcie jest dokładnie różnicą stref, a nie od 1 do 3 godzin. Pozostałe warunki są te same.
export const zeStrefyDomowej=(a,b)=>{const d=Math.abs(a.utc-b.utc);return d>3*36e5+12e4&&!(telefon(a)&&telefon(b))&&[a,b].every(w=>w.dostawca!=='reczny')&&a.rodzaj===b.rodzaj&&[a,b].some(w=>w.strefa&&w.strefa!=='Europe/Warsaw'&&Math.abs(d-Math.abs(przesuniecie(w.utc,w.strefa)-przesuniecie(w.utc,'Europe/Warsaw')))<=12e4)&&Math.abs(a.metry-b.metry)<=Math.max(300,.05*Math.max(a.metry,b.metry))&&czasZgodny(a,b)}
const klasa=w=>w.pomiarZ?.zrodlo??w.zrodlo,ref=w=>({dostawca:w.dostawca,wpis:w.id})
const osobne=(a,b)=>!!a.decyzja?.kolizje.some(x=>x.dostawca===b.dostawca&&x.wpis===b.id)
export function podpowiedz(stary,nowy){
  const p=(w,id)=>({id,utc:w.utc,czas:w.czas,luki:(w.lukaMs??0)/1000,metry:w.metry,zrodlo:klasa(w)}),a=p(stary,'a'+stary.dostawca+stary.id),b=p(nowy,'a'+nowy.dostawca+nowy.id)
  return najlepszy([a,b])===b?'nowy':'duplikat'
}
// odpowiedz(nowy, kolizje, podpowiedź): 'osobny' | 'duplikat' | 'nowy'. Domyślnie osoba mówi prawdę i bierze podpowiedziany pomiar.
export const prawdomowny=(nowy,kolizje,rada)=>kolizje.some(x=>x.nr===nowy.nr)?rada??'duplikat':'osobny'
export function dziennikOsoby(pomiary,{zegar=true,podroz=false,odpowiedz=prawdomowny,polecenia=null}={}){
  const wpisy=new Map(),dni=new Map(),pytania=[],odrzucone=[],jazdy=[],zd=[]
  // Jazda z zegarka nie trafia do dziennika biegów (convergence/intervals.mjs, stan „inna”), więc One nie porównuje z nią biegu z telefonu.
  for(const p of pomiary){if(p.rodzaj==='Rower'){jazdy.push(p);continue}zd.push([p.zapisano,0,p]);for(const k of p.poprawki)zd.push([k.zapisano,1,p,k])}
  zd.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  const pyta=(a,b)=>porownaj(a,b)!=='inny'||zegar&&przestawiony(a,b)||podroz&&zeStrefyDomowej(a,b)
  const kub=t=>Math.floor(t/864e5),wloz=w=>{const k=kub(w.utc);dni.get(k)?.push(w)??dni.set(k,[w])}
  const wPoblizu=w=>{const l=[];for(let k=kub(w.utc)-3;k<=kub(w.utc+w.czas*1000)+3;k++)for(const x of dni.get(k)??[])if(x!==w&&x.aktywny)l.push(x);return l}
  const rewizja=(w,typ,zmiana,dod={})=>{const s=w.wersje.at(-1),n={...poKorekcie({wersja:s.wersja,typ:s.typ,metry:s.metry,czas:s.czas,ruch:s.ruch,nazwa:s.nazwa,aktywny:s.aktywny},typ,...zmiana),zapisano:dod.zapisano??0,...(s.pomiarZ?{pomiarZ:s.pomiarZ}:{}),...dod};w.wersje.push(n);Object.assign(w,{metry:n.metry,czas:n.czas,ruch:n.ruch,aktywny:n.aktywny,...(n.pomiarZ?{pomiarZ:n.pomiarZ}:{})})}
  for(const [kiedy,co,p,k] of zd){
    if(!co){
      const {poprawki,skaza,...dane}=p,w={...dane,dzien:dataLokalna(p.utc,p.strefa),aktywny:true,nazwa:''}
      const kolizje=wPoblizu(w).filter(x=>pyta(w,x)).sort((a,b)=>a.nrw-b.nrw)
      let dec=null
      if(kolizje.length){
        const rada=kolizje.length===1?podpowiedz(kolizje[0],w):null;dec=odpowiedz(w,kolizje,rada)
        const zZegara=kolizje.every(x=>porownaj(w,x)==='inny'),takie=kolizje.some(x=>x.nr===w.nr)
        // Bramka nie przyjmie dłuższego pomiaru, który zaszedłby na inny bieg. Osoba zostawia wtedy dotychczasowy.
        if(dec==='nowy'&&(kolizje.length>1||w.metry<=0||wPoblizu(kolizje[0]).some(x=>x!==w&&nakladanie({...kolizje[0],czas:w.czas},x)&&!osobne(kolizje[0],x)&&!osobne(x,kolizje[0]))))dec='duplikat'
        pytania.push({id:w.id,z:kolizje.map(x=>x.id),odpowiedz:dec,naprawdeTenSam:takie,zZegara,utc:w.utc,kiedy})
        polecenia?.push({co:'pytanie',id:w.id,odpowiedz:dec})
        if(dec==='nowy'){const s=kolizje[0],z={dostawca:w.dostawca,id:w.id,zrodlo:klasa(w)};if(w.metry!==s.metry)rewizja(s,'dystans',[w.metry],{pomiarZ:z,zapisano:kiedy});if(w.czas!==s.czas||w.ruch!==s.ruch)rewizja(s,'opis',[undefined,{nazwa:'',czas:w.czas,ruch:w.ruch}],{pomiarZ:z,zapisano:kiedy});s.metryNr=w.nr}
        if(dec!=='osobny'){odrzucone.push({...ref(w),nr:w.nr,do:ref(kolizje[0]),przejety:dec==='nowy'});continue}
      }
      w.nrw=wpisy.size;w.wersje=[{wersja:1,typ:'import',metry:w.metry,czas:w.czas,ruch:w.ruch,nazwa:'',aktywny:true,zapisano:kiedy}];if(dec)w.decyzja={wybor:'osobny',kolizje:kolizje.map(ref)}
      wpisy.set(w.dostawca+'/'+w.id,w);wloz(w)
    }else{
      const w=wpisy.get(p.dostawca+'/'+p.id);if(!w)continue
      if(k.operacja==='dystans'&&w.aktywny&&k.metry!==w.metry)rewizja(w,'dystans',[k.metry],{zapisano:kiedy})
      else if(k.operacja==='czas'&&w.aktywny&&k.czas!==w.czas&&!wPoblizu(w).some(x=>nakladanie({...w,czas:k.czas},x)&&!osobne(w,x)&&!osobne(x,w)))rewizja(w,'opis',[undefined,{nazwa:'',czas:k.czas,ruch:w.ruch!==null&&w.ruch>k.czas?null:w.ruch}],{zapisano:kiedy})
      else if(k.operacja==='wycofaj'&&w.aktywny)rewizja(w,'wycofaj',[],{zapisano:kiedy})
      else if(k.operacja==='przywroc'&&!w.aktywny){const kol=wPoblizu(w).filter(x=>pyta(w,x)&&!osobne(w,x)&&!osobne(x,w));if(kol.length&&kol.some(x=>x.nr===w.nr))continue;if(kol.length)w.decyzja={wybor:'osobny',kolizje:[...(w.decyzja?.kolizje??[]),...kol.map(ref)]};rewizja(w,'przywroc',[],{zapisano:kiedy})}
    }
  }
  const wszystkie=[...wpisy.values()];return {wszystkie,wpisy:wszystkie.filter(w=>w.aktywny),pytania,odrzucone,jazdy}
}
// Wpis w kształcie, który czytają trendy, rekordy i trener: rodzaj podaje osoba, grupa rozdziela bieg i rower.
export const doTrenera=w=>({...w,grupa:'bieg',rodzaj:w.typ==='Wybieganie'?'Długi':w.typ})
export const doOdznak=(wpisy,jazdy=[])=>odznaki.jedenWysilek(wpisy.map(w=>({id:w.dostawca+'/'+w.id,utc:w.utc,metry:w.metry,sekundy:w.czas,typ:w.typ,zrodlo:w.zrodlo,nr:w.nr})),jazdy.map(w=>({utc:w.utc,czas:w.czas})))
export const doAkcji=wpisy=>wpisy.map((w,i)=>({id:'o'+(i+1),wersja:1,metry:w.metry,aktywna:true,typ:'Spokojny',ext:null,zrodlo:w.zrodlo,utc:w.utc}))
