// Most do najnowszego Sports Brain Cloud II (kopia tylko do odczytu w sports-brain-8, SHA w MANIFEST.json). To jest obowiązujący most; most–most4 zostają do regresji.
// Nowe względem most4: pytania o sam wynik (skąd, z kiedy, czego nie wiadomo, dlaczego dwa wyniki się różnią: o-wyniku.mjs) i warunek źródła liczby (zrodlo-liczby.mjs).
// Niczego nie liczy: liczby daje krok() i kalkulator Cloud II, granice okresów okresy.mjs. Tu są: rejestr obok rozmowy, pamięć wyników, poprawki okresów,
// zdania o latach (mowa-lat.mjs), stan wiedzy oraz kontrola zgód przed odczytem, po obliczeniu i przy budowie historii.
import {readFileSync} from 'node:fs'
import {kalkulatorOneButton} from '../sports-brain-8/one/sport-science/one-button.mjs'
import {KONTRAKT_DANYCH} from '../sports-brain-8/one/sport-science/dane-wieslawa.mjs'
import {nowyRejestr,odpowiedzRozmowy,rozpoznaj,krok,zapiszObliczenie,wskaz,narzedziaRozmowy} from '../sports-brain-8/one/sport-science/rozmowa.mjs'
import {odpowiedzSportowa,sladOdpowiedzi,sprawdzSlad,pulaLiczb,zrodlaWyniku} from '../sports-brain-8/one/sport-science/poziomy.mjs'
import {stanWiedzy,skrotStanu} from '../sports-brain-8/one/sport-science/stan-wiedzy.mjs'
import {NARZEDZIA_LAT,okresLatZeSlow,skalaZeSlow} from '../sports-brain-8/one/sport-science/lata.mjs'
import {rokKalendarzowy,sezonSportowy,ostatnie} from '../sports-brain-8/one/sport-science/okresy.mjs'
import {nowaPamiec,zPamieci,wycofanoZgode,zakonczonoRelacje,odciskDanych} from '../sports-brain-8/one/sport-science/pamiec-wynikow.mjs'
import {pakietDlaModelu,filtrujHistorie,filtrujRejestr,kontrolaWysylki,narzedziaDlaModelu,fragment,zakresWyniku,zakresLaczny,wolno,INSTRUKCJA,POMINIETE} from '../sports-brain-8/one/sport-science/pakiet.mjs'
import {wybierzNarzedzia} from '../sports-brain-8/one/sport-science/dobor-model.mjs'
import {ZDARZENIA,skutki,rejestrPo} from '../sports-brain-8/one/sport-science/zdarzenia-danych.mjs'
import {daneKonta,zdanieDlaczego,faktyDlaczego} from './most.mjs'
import {mowaLat,dataSlowem} from './mowa-lat.mjs'
import {zrodloLiczby} from '../sports-brain-8/one/sport-science/zrodlo-liczby.mjs'
import {oWyniku} from './o-wyniku.mjs'
export const SPORTS_BRAIN_8=Object.freeze({kontrakt:KONTRAKT_DANYCH,sha:JSON.parse(readFileSync(new URL('../sports-brain-8/MANIFEST.json',import.meta.url))).sha})
export {INSTRUKCJA,POMINIETE,fragment,filtrujHistorie}
const ZRODLO='Sports Brain VIII Cloud II'
const LATA=new Set(NARZEDZIA_LAT.map(n=>n.nazwa))
// Wyniki tych narzędzi zależą tylko od danych i argumentów, nie od rejestru, więc wolno je pamiętać.
const PAMIETANE=n=>LATA.has(n)||/^sezon_/.test(n)||n==='statystyki'
const golaNazwa=n=>String(n).replace(/^rozmowa_|^kalkulator_/,'')
const O_DANYCH=/\b(jakie|co) (masz|macie|wiesz|widzisz)\b.*\b(dan\w+|bieg\w*|trening\w*|sportow\w*)\b|\bczego (ci|wam) brakuje\b|\bjakich danych (nie masz|brakuje)\b/i
function zdanieStanu(s){
  const k=skrotStanu(s),cz=[]
  if(k.jest.length)cz.push('Mam w One: '+k.jest.join(', ')+'.')
  if(k.czesciowo.length)cz.push('Częściowo: '+k.czesciowo.map(([o])=>o).join(', ')+'.')
  if(k.brak?.length)cz.push('Nie mam: '+k.brak.map(x=>Array.isArray(x)?x[0]:x).join(', ')+'.')
  cz.push('Czego nie ma w zapisach, tego nie dopowiadam.')
  return cz.join(' ')
}
// Sformułowania lat i sezonów, których port tekstowy Cloud II nie nazywa. Granice dat daje okresy.mjs; okres bieżący kończy się dzisiaj.
const O_ILOSC=/\b(ile|jak\w*)\b.*\b(przebieg\w*|biega\w*|kilometr\w*|km|wybiega\w*|nabiega\w*)\b/i
export function okresRoczny(tekst,dzis){
  const t=String(tekst).toLowerCase(),rok=+dzis.slice(0,4),do_=o=>({od:o.od,do:o.do>dzis?dzis:o.do}),s=sezonSportowy(dzis)
  let m
  if(/\bw (zeszłym|ubiegłym|poprzednim|minionym) roku\b/.test(t))return {...do_(rokKalendarzowy(rok-1)),nazwa:'rok '+(rok-1)}
  if(/\bw tym roku\b|\bod początku roku\b|\bod nowego roku\b/.test(t))return {...do_(rokKalendarzowy(rok)),nazwa:'rok '+rok+' do dziś'}
  if((m=/\bw (20\d\d)\b/.exec(t))&&+m[1]<=rok)return {...do_(rokKalendarzowy(+m[1])),nazwa:'rok '+m[1]+(+m[1]===rok?' do dziś':'')}
  if(/(?<!\p{L})(ostatni\p{L}* (365 dni|12 miesi\p{L}+|rok\p{L}*)|przez (ostatni )?rok)(?!\p{L})/u.test(t))return {...do_(ostatnie(dzis,365)),nazwa:'ostatnie 365 dni'}
  if(/\bw (zeszłym|ubiegłym|poprzednim|minionym) sezonie\b/.test(t)){const w=new Date(Date.parse(s.od+'T12:00:00Z')-864e5).toISOString().slice(0,10);return {...do_(sezonSportowy(w)),nazwa:'poprzedni sezon (liczony od 1 listopada)'}}
  if(/\bw tym sezonie\b|\bod początku sezonu\b/.test(t))return {...do_(s),nazwa:'ten sezon (liczony od 1 listopada) do dziś'}
  return null
}
const KOREKTA_REKORDU=/rekord|życiów/i,KOREKTA_SLOWA=/^\s*(nie[, ]|pomyłka|poprawka|popraw|źle|błąd|to nie tak)|tak naprawdę|powinno być|ma być|miało być|jest błędn|jest zł|nie zgadza się|popraw|pomyli/i
// Poprawka okresu po odpowiedzi o latach: „nie, chodziło mi o sezon”, „pomyłka, o zeszły rok”. Poprzednie obliczenie przestaje być ważne (rozmowa_popraw).
const KOREKTA_OKRESU=/^\s*(nie[, ]|pomyłka|poprawka)|chodziło mi o|miałem na myśli|miałam na myśli|pomyli/i
const lista=z=>typeof z==='function'?z()??{}:z??{}
// pamiec: wspólna pamięć wyników (klucz zawiera osobę i zgody). licznik.odczyty: ile razy most sięgnął po dziennik konta.
// Pakiet Cloud II jako zdania dla rozmowy. Rodzaje twierdzeń zostają rozdzielone; model ma mówić hipotezę jako możliwość, a braku nie wypełniać.
export function liniePakietu(p){
  const t=r=>(p.t??[]).filter(([k])=>k===r).map(([,x])=>x).join('; '),l=['Ostatnie obliczenie One'+(p.w?' ('+p.w+')':'')+': '+(p.l??[]).map(([n,z])=>n+' '+z).join('; ')+'.']
  if(t('f'))l.push('Fakty z zapisów: '+t('f')+'.')
  if(t('o'))l.push('Wynika z obliczeń: '+t('o')+'.')
  if(t('h'))l.push('Tylko możliwe wyjaśnienia, nie przyczyny: '+t('h')+'.')
  if(t('b')||p.n?.length)l.push('Tego nie wiadomo i nie zgaduj: '+[t('b'),...(p.n??[])].filter(Boolean).join('; ')+'.')
  return l
}
export function portySportsBrain8(source,{pamiec=nowaPamiec()}={}){
  const licznik={odczyty:0}
  const ports=konto=>{
    let rejestr=nowyRejestr(),watek=null,ostatni=null,tura=0,bylaZgoda=false,odcisk=null,dzien=null,uprzedz=null,wycofane=[],slady=[]
    // Gospodarz, który ma pełny dziennik (wersje, pomiary, starty, niedostępności), podaje go przez source.dziennik(konto); inaczej powstaje z odczytów One.
    const dane=()=>{licznik.odczyty++;return typeof source.dziennik==='function'?source.dziennik(konto):daneKonta(source,konto)},k=kalkulatorOneButton({dane})
    const zapamietaj=(wynik,zakres)=>{ostatni={wynik,zakres,tura};slady.push({wynik,zakres,odcisk});if(slady.length>4)slady.shift()}
    // Wywołanie bez podanych zgód (samo liczenie lokalne) nie jest cofnięciem. Zgoda sportowa, która była i zniknęła, czyści pamięć wyników tej osoby także wtedy, gdy gospodarz nie zawołał cofnietoZgode().
    const biezace=z=>{const x=lista(z),podana=z&&(typeof z==='function'||'sport' in z||'model' in z),jest=x.model===true&&x.sport===true;if(!podana)return x;if(bylaZgoda&&!jest)cofnij('sport');bylaZgoda=jest;return x}
    // Po cofnięciu zgody obliczeń nie da się już wskazać ani użyć, ale ich liczby muszą zostać rozpoznawalne: wysylka() zatrzymuje je także wtedy, gdy stoją
    // w starej wypowiedzi. Dlatego wpisy przechodzą na osobną listę, z której nikt nie odpowiada.
    function cofnij(zgoda){
      const po=rejestrPo(rejestr,{typ:'wycofana zgoda',zgoda}),zostaje=new Set(po.wpisy.map(w=>w.id))
      wycofane.push(...rejestr.wpisy.filter(w=>!zostaje.has(w.id)));rejestr=po;ostatni=null;watek=null;uprzedz=null;slady=slady.filter(x=>x.zakres==='pytanie')
      return wycofanoZgode(pamiec,konto)
    }
    function zmianaDanych(z,dzis){
      const byly=rejestr.wpisy.some(w=>w.wazne!==false&&w.zakres!=='pytanie'),s=skutki(z,{dzis})
      rejestr=rejestrPo(rejestr,z);if(ostatni?.zakres!=='pytanie')ostatni=null;watek=null
      if(byly&&s.powiedz)uprzedz=s.powiedz
      return s
    }
    // Gospodarz powinien zgłaszać zdarzenia. Gdy tego nie zrobi, zmianę widać po odcisku dziennika, zanim ktoś policzy coś od starego wyniku.
    function swieze(d){
      if(!d)return d
      const o=odciskDanych({...d,dzis:''})
      if(dzien!==null&&d.dzis!==dzien)zmianaDanych({typ:'nowy dzień'},d.dzis)
      if(odcisk!==null&&o!==odcisk)zmianaDanych({typ:'korekta pomiaru'},d.dzis)
      odcisk=o;dzien=d.dzis;return d
    }
    const probuj=f=>{try{return f()}catch{return null}}
    // Zakres wyniku to najszerszy z: własnego, wpisu w rejestrze i obliczenia, od którego liczono. Tempo „na kilometr” z dziennika jest danymi sportowymi.
    const zakres=(w,id=w?.obliczenie)=>zakresLaczny([zakresWyniku(w),...[id,w?.odniesienie?.obliczenie].filter(Boolean).map(i=>rejestr.wpisy.find(x=>x.id===i)?.zakres??'sport')])
    function policz(nazwa,argumenty,{d,zgody={}}){
      if(!PAMIETANE(nazwa)||!d){const o=krok(rejestr,nazwa,argumenty,{dane:d,zgody:{zdrowie:false}});rejestr=o.rejestr;zapamietaj(o.wynik,zakres(o.wynik,o.id));return o.wynik}
      const p=zPamieci(pamiec,{osoba:konto,narzedzie:nazwa,argumenty,odbiorca:'wlasciciel',zgody:{sport:zgody.sport===true,zdrowie:false},dane:d},()=>krok(nowyRejestr(),nazwa,argumenty,{dane:d,zgody:{zdrowie:false}}).wynik)
      const z=zapiszObliczenie(rejestr,p.wynik);rejestr=z.rejestr
      const w={...p.wynik,obliczenie:z.id};zapamietaj(w,zakres(w,z.id));return w
    }
    const zdanie=(w,glos)=>{
      const m=mowaLat(w,{glos});if(m&&sprawdzSlad(m,pulaLiczb(zrodlaWyniku(w),JSON.stringify([w.twierdzenia,w.wejscie]).match(/\d{4}-\d{2}-\d{2}/g)?.map(dataSlowem)??[],w.wejscie)).zgodne)return m
      const odp=odpowiedzSportowa(w,{poziom:glos?'krotka':'normalna'});return sladOdpowiedzi(odp,w).zgodne?odp.tekst:null
    }
    const oddaj=(w,glos,przed='')=>{const t=zdanie(w,glos);return t?{tresc:przed+t,zrodlo:ZRODLO+' • '+w.funkcja,stan:w.stan,obliczenie:w.obliczenie??null,zakres:zakres(w),...(w.twierdzenia?{twierdzenia:w.twierdzenia}:{})}:null}
    function policzTekst(tekst,{glos=false,zgody={},poOne=false}={}){
        tura++
        if(O_DANYCH.test(tekst)&&!/\d/.test(tekst)){const s=probuj(()=>stanWiedzy(dane()));if(s)return {tresc:zdanieStanu(s),zrodlo:ZRODLO+' • stan wiedzy',stan:'policzone',zakres:'sport'}}
        const z=biezace(zgody),d=swieze(probuj(dane))
        const pyt=oWyniku(tekst,{slady,poOne:poOne&&ostatni?.tura!==tura-1,odcisk,d,meta:probuj(()=>source.pochodzenie?.(konto))??null})
        if(pyt)return {tresc:pyt,zrodlo:ZRODLO+' • pochodzenie wyniku',stan:'policzone',zakres:ostatni?.zakres??'sport'}
        if(KOREKTA_REKORDU.test(tekst)&&KOREKTA_SLOWA.test(tekst)&&/\d/.test(tekst))
          return {tresc:'Rekordów z rozmowy nie zmieniam: biorę je z zapisów biegów w One. Jeśli któryś zapis jest błędny, popraw ten bieg w dzienniku One, a rekord przeliczy się sam. Zapytaj potem o rekord, to powiem, co stoi w One.',zrodlo:ZRODLO+' • granica',stan:'odmowa',zakres:'pytanie'}
        const poprzednie=wskaz(rejestr).wpis
        if(d&&poprzednie&&LATA.has(poprzednie.funkcja)&&KOREKTA_OKRESU.test(tekst)&&(okresLatZeSlow(tekst,d.dzis)||skalaZeSlow(tekst))){
          const o=probuj(()=>krok(rejestr,'popraw',{okres:String(tekst)},{dane:d,zgody:{zdrowie:false}}))
          if(o){rejestr=o.rejestr;zapamietaj(o.wynik,zakres(o.wynik,o.id));const r=oddaj(o.wynik,glos,['policzone','czesciowe'].includes(o.wynik.stan)?'Racja, poprawiam. ':'');if(r)return r}
        }
        const okres=d&&O_ILOSC.test(tekst)&&!/\b(tygod|tydz)/i.test(tekst)?okresRoczny(tekst,d.dzis):null
        if(okres){
          const w=probuj(()=>policz('okres_podsumowanie',{okres:{od:okres.od,do:okres.do}},{d,zgody:z})),r=w&&oddaj(w,true)
          if(r){
            const pierwszy=d.zapisy.reduce((a,x)=>x.dzien<a?x.dzien:a,'9999-12-31'),masz=r.tresc.replace(/^Od .*? do \d+ \S+ \d{4} wyszło/,'Wyszło')
            const krotko='Okres: '+okres.nazwa+', od '+dataSlowem(okres.od)+' do '+dataSlowem(okres.do)+'. '+masz
            return {...r,tresc:krotko+(pierwszy>okres.od&&pierwszy<'9999'?' Dziennik w One zaczyna się '+dataSlowem(pierwszy)+'; wcześniejszych biegów nie widzę.':'')}
          }
        }
        // Hipoteza bez liczb („a gdybym pobiegł szybciej?”) nie jest prośbą o ostatni bieg: nie wolno po cichu podstawić liczb z dziennika.
        const skad=zrodloLiczby(tekst,{poprzednie:ostatni?.zakres==='pytanie'?'pytanie':null}),bezLiczb=skad.powod==='hipoteza bez liczb'
        const co=rozpoznaj(tekst,{rejestr,dane:d})
        // „Dlaczego akurat to?” zostaje przy dotychczasowej drodze (why), która pilnuje zgód i granicy wiedzy.
        if(co?.nazwa==='dlaczego')return null
        if(co&&d&&PAMIETANE(co.nazwa)){const w=probuj(()=>policz(co.nazwa,co.argumenty,{d,zgody:z})),r=w&&oddaj(w,glos);if(r)return r}
        const o=probuj(()=>odpowiedzRozmowy(tekst,{rejestr,dane:d}))
        if(o&&o.stan!=='nie moje'){
          let tresc=typeof o.tresc==='string'&&o.tresc.trim()&&!glos?o.tresc:null
          if(!tresc&&o.wynik){const odp=odpowiedzSportowa(o.wynik,{poziom:glos?'krotka':'normalna'});tresc=sladOdpowiedzi(odp,o.wynik).zgodne?odp.tekst:typeof o.tresc==='string'?o.tresc:null}
          if(tresc){rejestr=o.rejestr;const zk=o.wynik?zakres(o.wynik,o.id):'pytanie';if(o.wynik)zapamietaj(o.wynik,zk);return {tresc,zrodlo:ZRODLO+(o.narzedzie?' • '+o.narzedzie:''),stan:o.stan,obliczenie:o.id,zakres:zk}}
        }
        if(bezLiczb&&/\b(tempo|tempie|km|kilometr\w*|minut\w*|czas\w*|szybciej|wolniej|dystans\w*)\b/i.test(tekst))return {tresc:'Podaj liczby, od których mam liczyć, na przykład dystans i czas. Sam nie podstawię ostatniego biegu.',zrodlo:ZRODLO+' • dopytanie',stan:'dopytanie',zakres:'pytanie'}
        const p=probuj(()=>k.odpowiedz(tekst,{watek}))
        if(!p||p.stan==='nie moje'||typeof p.tresc!=='string')return null
        watek=p.watek
        return {tresc:p.tresc,zrodlo:ZRODLO+' • kalkulator',stan:p.stan,zakres:'sport'}
      }
    return {
      // Odpowiedź lokalna dla właściciela danych: nie wymaga zgody na model, bo nic nie wychodzi. zgody służą tylko do klucza pamięci wyników.
      calc(tekst,o={}){
        const r=policzTekst(tekst,o)
        if(!r||!uprzedz||r.zakres==='pytanie')return r
        const u=uprzedz;uprzedz=null;return {...r,tresc:u+' '+r.tresc,poZmianieDanych:true}
      },
      why({dzien,przesuniecie,dzienTygodnia}={}){
        const dz=Date.parse(source.dzis+'T12:00:00Z'),iso=n=>new Date(dz+n*864e5).toISOString().slice(0,10)
        let d=dzien??(Number.isInteger(przesuniecie)?iso(przesuniecie):null)
        if(!d&&Number.isInteger(dzienTygodnia)){
          const dzis=new Date(dz).getUTCDay(),naprzod=(dzienTygodnia-dzis+7)%7,plan=new Set(source.plan(konto,{od:iso(-7),do:iso(7)}).map(j=>j.data))
          d=plan.has(iso(naprzod))?iso(naprzod):plan.has(iso(naprzod-7))?iso(naprzod-7):iso(naprzod)
        }
        const w=probuj(()=>k.wywolaj('kalkulator_wyjasnij_jednostke',d?{dzien:d}:{}))
        return w?.stan==='policzone'&&w.wejscie?.jednostka?{wynik:w,zdanie:zdanieDlaczego(w),fakty:faktyDlaczego(w),dzien:w.wejscie.jednostka.dzien,zrodlo:ZRODLO+' • wyjasnij_jednostke'}:null
      },
      check:(wypowiedz,wynik)=>k.sprawdzWypowiedz(wypowiedz,wynik),
      // Wywołanie narzędzia przez model. Zgoda jest sprawdzana trzy razy: przed odczytem dziennika, po obliczeniu (mogła zniknąć w trakcie) i przy budowie pakietu.
      // zgody: obiekt albo funkcja zwracająca bieżące zgody.
      krok(nazwa,argumenty,{zgody={},poziom='normalna'}={}){
        const n=golaNazwa(nazwa),odmowa=(z,powod)=>({id:null,pakiet:{pakiet:null,zakres:z,powod}}),przed=biezace(zgody),BRAK='brak zgody na przekazywanie modelowi danych sportowych: odpowiedź układa się lokalnie'
        if(przed.model!==true)return odmowa('pytanie','brak zgody na rozmowę z modelem')
        const wolne=new Set(narzedziaDlaModelu({zgody:przed}).map(x=>golaNazwa(x.name)))
        if(!wolne.has(n))return odmowa('sport',BRAK)
        const wzor=argumenty?.obliczenie??'ostatnie',zr=['na_kilometr','na_stadionie','co_gdyby','popraw','do_celu'].includes(n)?wskaz(rejestr,wzor).wpis:null
        if(zr&&!wolno(zr.zakres,przed))return odmowa(zr.zakres,BRAK)
        const d=przed.sport===true?swieze(probuj(dane)):null,w=policz(n,argumenty??{},{d,zgody:przed}),zk=zakres(w)
        return {id:w.obliczenie??null,pakiet:pakietDlaModelu(w,{zgody:biezace(zgody),poziom,zakres:zk})}
      },
      // Ostatni wynik z tej rozmowy (najwyżej dwie tury wstecz) dla modelu, gdy rozmówca chce o nim pogadać. Bez aktualnej zgody na jego zakres: nic.
      ostatni(zgody={}){
        const z=biezace(zgody);if(!ostatni||tura-ostatni.tura>2||!['policzone','czesciowe'].includes(ostatni.wynik.stan)||!wolno(ostatni.zakres,z))return null
        const {pakiet}=pakietDlaModelu(ostatni.wynik,{zgody:z,zakres:ostatni.zakres});return pakiet?{pakiet,linie:liniePakietu(pakiet)}:null
      },
      narzedzia:(tekst,zgody={})=>{const z=lista(zgody),s=z.sport===true?probuj(()=>stanWiedzy(dane())):null;return wybierzNarzedzia(tekst,{zgody:z,stan:s,rejestr:filtrujRejestr(rejestr,z)})},
      stan:()=>probuj(()=>skrotStanu(stanWiedzy(dane()))),
      rejestr:(zgody={})=>filtrujRejestr(rejestr,lista(zgody)),
      wysylka:(zadanie,zgody={})=>kontrolaWysylki(zadanie,{...rejestr,wpisy:[...wycofane,...rejestr.wpisy]},lista(zgody)),
      // Cofnięcie zgody: z pamięci wyników znika wszystko tej osoby. Rejestr zostaje, bo dzięki niemu wysylka() rozpoznaje liczby, których nie wolno już wysłać.
      cofnietoZgode(zgoda='sport'){return cofnij(zgoda)},
      // Zdarzenie z One: {typ,dzien?,dzienPrzed?,zapisano?,relacja?,zgoda?} według kontraktu Cloud II. Zwraca, co straciło ważność. Nieznany typ to błąd gospodarza.
      zdarzenie(z){
        const dzis=probuj(()=>dane().dzis)??source.dzis,o=ZDARZENIA[z?.typ]
        if(!o)throw new RangeError('Nieznane zdarzenie: '+z?.typ)
        if(z.typ==='wycofana zgoda'){cofnij(z.zgoda);return skutki(z,{dzis})}
        if(o.relacja){zakonczonoRelacje(pamiec,konto,z.relacja);return skutki(z,{dzis})}
        if(!o.dane)return skutki(z,{dzis})
        const s=zmianaDanych(z,dzis),d=probuj(dane);if(d){odcisk=odciskDanych({...d,dzis:''});dzien=d.dzis}
        return s
      },
      wyczysc(){slady=[];rejestr=nowyRejestr();wycofane.length=0;uprzedz=null;watek=null;ostatni=null;wycofanoZgode(pamiec,konto)}
    }
  }
  return {ports,kalkulator:true,kontrakt:SPORTS_BRAIN_8,narzedzia:[...narzedziaRozmowy().map(n=>n.name),...LATA],pamiec,licznik}
}
