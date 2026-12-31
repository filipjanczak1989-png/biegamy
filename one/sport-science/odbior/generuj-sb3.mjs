// Generuje pliki Sports Brain III z kodu: kontrakt (JSON) i pomiar ograniczenia pakietu narzędzi. node one/sport-science/odbior/generuj-sb3.mjs zapisuje pliki.
// Test (sports-brain-3.test.mjs) sprawdza, że pliki w repozytorium są równe temu, co daje kod.
import {writeFileSync} from 'node:fs'
import {kontraktSezonu,NARZEDZIA_SEZONU} from '../sezon.mjs'
import {kontraktDoboru,ograniczNarzedzia,rozmiarDoboru,katalogNarzedzi,LIMIT} from '../dobor.mjs'
import {narzedziaDlaModelu,dobierzNarzedzia,pakietDlaModelu,rozmiar} from '../pakiet.mjs'
import {krok,nowyRejestr} from '../rozmowa.mjs'
import {PROFILE_SEZONU,PRZYPADKI_GRANICZNE,opisSezonu,sezon,START_SEZONU,DZIS_SEZONU} from '../profile-sezon.mjs'
import {PYTANIA_DOBORU} from './pytania-sb3.mjs'
import {metodyDla} from '../metody.mjs'
const P=p=>new URL(p,import.meta.url),ZGODA={model:true,sport:true,zdrowie:false},TRWA={kontrakt:'biegamy-rejestr-obliczen-v1',wpisy:[{id:'o1'}]}
export function ekonomia(){
  const pelne=rozmiar(narzedziaDlaModelu({zgody:ZGODA})).tokeny,zwiezle=rozmiar(narzedziaDlaModelu({zgody:ZGODA,zwiezle:true})).tokeny,katalog=rozmiar(katalogNarzedzi({zgody:ZGODA})).tokeny
  const w=PYTANIA_DOBORU.map(([t,ocz,trwa])=>{const d=ograniczNarzedzia(t,{zgody:ZGODA,rejestr:trwa?TRWA:null}),g=dobierzNarzedzia(t,{zgody:ZGODA,rejestr:trwa?TRWA:null})
    return {pytanie:t,oczekiwane:ocz,tryb:d.tryb,narzedzi:d.narzedzia.length,tokeny:rozmiarDoboru(d).narzedzia,zKatalogiem:rozmiarDoboru(d).narzedzia+rozmiarDoboru(d).katalog,trafione:ocz==='(katalog)'?d.tryb==='katalog':d.narzedzia.some(n=>n.name===ocz),wKatalogu:d.katalog.some(n=>n.name===ocz),grupy:{narzedzi:g.narzedzia.length,tokeny:rozmiar(g.narzedzia).tokeny,trafione:ocz==='(katalog)'?g.wszystkie:g.narzedzia.some(n=>n.name===ocz)}}}),sr=l=>Math.round(l.reduce((a,b)=>a+b,0)/l.length)
  const wyniki=PROFILE_SEZONU.slice(0,6).flatMap(k=>NARZEDZIA_SEZONU.map(n=>krok(nowyRejestr(),n.nazwa,n.nazwa==='sezon_gdyby'?{wariant:'wykonane'}:{},{dane:sezon(k)}).wynik))
  return {opis:'Ograniczenie pakietu narzędzi dla modelu. Tokeny są szacunkiem z długości tekstu (2,2 znaku na token), nie pomiarem tokenizera. Modelu nie uruchamiano.',narzedziDostepnych:narzedziaDlaModelu({zgody:ZGODA}).length,limit:LIMIT,
    definicje:{wszystkiePelne:pelne,wszystkieZwiezle:zwiezle,samKatalog:katalog,doborGrupamiSB2:sr(w.map(x=>x.grupy.tokeny)),doborZLimitemSB3:sr(w.map(x=>x.tokeny)),doborZLimitemIKatalogiemReszty:sr(w.map(x=>x.zKatalogiem))},
    pytania:{ile:w.length,uwaga:'pytania napisano po regułach; słownika reguł po pierwszym pomiarze nie zmieniano. Po drugim zestawie pytań (ekonomia-sb3-lata.json) zmieniono podział wolnych miejsc między pasujące grupy; wynik tego zestawu się nie zmienił (37 z 44)',trafioneOdRazu:w.filter(x=>x.trafione).length,chybioneAleWKatalogu:w.filter(x=>!x.trafione&&x.wKatalogu).length,nieosiagalne:w.filter(x=>!x.trafione&&!x.wKatalogu&&x.oczekiwane!=='(katalog)').length,
      trafioneDoboremGrupamiSB2:w.filter(x=>x.grupy.trafione).length,srednioNarzedzi:Math.round(w.reduce((a,x)=>a+x.narzedzi,0)/w.length*10)/10,chybione:w.filter(x=>!x.trafione).map(x=>({pytanie:x.pytanie,oczekiwane:x.oczekiwane,tryb:x.tryb}))},
    wynikNarzedziaSezonu:{pelnyWynik:sr(wyniki.map(x=>rozmiar(x).tokeny)),pakietNormalny:sr(wyniki.map(x=>rozmiar(pakietDlaModelu(x,{zgody:ZGODA})).tokeny)),pakietKrotki:sr(wyniki.map(x=>rozmiar(pakietDlaModelu(x,{zgody:ZGODA,poziom:'krotka'})).tokeny))}}
}
export const kontrakt=()=>({kontrakt:'biegamy-sports-brain-3-v1',uwaga:'Kontrakty Sports Brain III: analiza sezonu i ograniczenie pakietu narzędzi. Dane w profilach są syntetyczne. Moduł nie jest głosem, pamięcią ani osobowością Wiesława, nie podejmuje decyzji medycznych i nie zmienia planu.',
  sezon:kontraktSezonu(),dobor:kontraktDoboru(),metody:Object.fromEntries(NARZEDZIA_SEZONU.map(n=>[n.nazwa,metodyDla(n.nazwa).map(m=>m.id)])),
  wywolanie:{funkcja:'krok(rejestr, nazwa, argumenty, {dane, odbiorca, zgody})',odbiorca:['wlasciciel','trener'],zgody:'{zdrowie:true} włącza zgłoszenia w sezon_odchylenia; wynik dostaje wtedy zakres zdrowie',korekta:'rozmowa_popraw z okresem albo zmianami (start, wariant, biegowNaTydzien, a, b) przelicza wynik sezonu i unieważnia poprzedni',
    odpowiedz:'odpowiedzSportowa(wynik, {poziom}) i pakietDlaModelu(wynik, {zgody, poziom}) działają dla narzędzi sezonu bez zmian'},
  profile:{okres:{od:START_SEZONU,do:DZIS_SEZONU},sezony:PROFILE_SEZONU.map(k=>({klucz:k,...opisSezonu(k)})),graniczne:PRZYPADKI_GRANICZNE.map(k=>({klucz:k,opis:sezon(k).opis}))}})
if(import.meta.url==='file://'+process.argv[1]){
  writeFileSync(P('../kontrakt-sports-brain-3.json'),JSON.stringify(kontrakt(),null,1)+'\n');writeFileSync(P('./ekonomia-sb3.json'),JSON.stringify(ekonomia(),null,1)+'\n')
  const e=ekonomia();console.log(JSON.stringify({definicje:e.definicje,pytania:{...e.pytania,chybione:e.pytania.chybione.length},wynik:e.wynikNarzedziaSezonu},null,1))
}
