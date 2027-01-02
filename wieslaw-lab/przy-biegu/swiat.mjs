// Próby bez przeglądarki: prawdziwe moduły wskazanego One i zmyślone treningi Cloud II. Ścieżki /sport-science i /wiechu działają jak w One.
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import {join,resolve} from 'node:path'
export const ONE=resolve(process.env.ONE??'')
if(!process.env.ONE)throw Error('Podaj ONE=katalog z One 1.4.11 (w środku one/)')
const plik=s=>s.startsWith('/sport-science/')?'one'+s:s.startsWith('/wiechu/')?'one/czeslaw/'+s.slice(8):null
registerHooks({resolve(s,k,dalej){const p=plik(s);return p?{url:pathToFileURL(join(ONE,p)).href,shortCircuit:true}:dalej(s,k)}})
const z=p=>import(pathToFileURL(join(ONE,'one',p)).href)
export const {PRZYKLADY,zbudujPrzyklad,dziennikProbny}=await z('sport-science/przyklady-biegu.mjs')
export const {wersjeZPlanu}=await z('sport-science/panel-biegu.mjs')
export const M=await import('./mysl.mjs')
export const przyklad=id=>{const p=PRZYKLADY.find(x=>x.id.startsWith(id));return zbudujPrzyklad(p)}
// Dane w kształcie, jaki daje okno: dziennik bez klucza, wersja przy wpisie. krotki: drugi bieg tego samego dnia.
export function dane(x,{krotki=true,...o}={}){
  const bez=({klucz,...w})=>w,drugi={dostawca:'reczny',id:'rozruch',wersja:1,utc:x.wpis.utc+8*36e5,dzien:x.wpis.dzien,grupa:'bieg',rodzaj:'Spokojny',metry:4000,czas:1500}
  const s={kto:{osoba:'bm/ania',relacja:'1'},wpisy:[...x.dziennik.map(bez),...(krotki?[drugi]:[])],ochrona:{wstrzymane:false},slad:[]}
  return {s,ref:{dostawca:x.wpis.dostawca,id:x.wpis.id},kto:async()=>({...s.kto}),naWpis:w=>w,wpis:async r=>{s.slad.push('wpis');return s.wpisy.find(w=>w.dostawca===r.dostawca&&w.id===r.id)??null},
    przebieg:async r=>r.id===x.wpis.id?x.przebieg:null,dziennik:async()=>({wpisy:s.wpisy,od:null}),plan:async w=>w.id===x.wpis.id?x.wersjePlanu:[],ochrona:async()=>s.ochrona,planDnia:async d=>d>x.wpis.dzien?[{typ:'Spokojny bieg',metry:6000,stan:'plan'}]:[],
    okres:d=>Object.assign(async(_,r)=>{const [od,ko]=r.split('/'),l=s.wpisy.filter(w=>w.dzien>=od&&w.dzien<=ko),n=l.reduce((a,w)=>a+w.metry,0);return {okres:{bieg:{ile:l.length,metry:n,czas:l.reduce((a,w)=>a+w.czas,0)}},poprzedni:null}},{dzis:d}),...o}
}
