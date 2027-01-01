import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {serwer} from '../serwer.mjs'
import {kodOdpowiedzi,sladBledu} from '../diagnostyka.mjs'
import {klub} from '../klub.mjs'
import {obokDanych} from '../swiadek.mjs'
import {decyzjaImportu} from '../genesis/most-fit.mjs'
import {archiwum} from '../archiwum.mjs'
import {seriaSQLite} from '../seria-sqlite.mjs'
import {dane} from '../dane.mjs'
import {genesis} from '../genesis/genesis.mjs'
import {tozsamosc} from './tozsamosc.mjs'
import {przydzialProfili} from './profile.mjs'
import {wygaszanie} from './wygaszanie.mjs'
import {pakietyOrganizacji} from './pakiety.mjs'
import {dostawcaOperatora} from './wejscie.mjs'
import {bilety} from '../bilety.mjs'
import {nadzor} from '../heritage/publikacje.mjs'
import {daneOsobowe} from './dane-osobowe.mjs'
import {odlozOdwolanie,zegarekIntervals} from './intervals.mjs'
import {biegZTelefonu} from './bieg-z-telefonu.mjs'
import {sesje,dostawcaTestowy,nowyNumer} from '../genesis/uwierzytelnienie.mjs'

// Cel tygodnia i tempo nowej osoby podstawia próba. Poza nią osoba zaczyna bez nich i sama ustala cel poleceniem celTygodnia.
export const WZORZEC={...dane,nowaOsoba:{cel:30000,tempo:300}}
// Jeden proces HTTP z rzeczywistymi modułami i plikami SQLite w katalogu tymczasowym.
// moderujeFoto: przydział podstawiony przez zestaw odbiorowy Heritage. Poza próbą osobę wyznacza Genesis.
// zegarek: {ustawienia, zegar?} próbnego intervals.icu. Bez niego połączenia z zegarkiem nie ma.
// decyzjaFit: podmiana decyzji o bramce FIT, wyłącznie do prób błędnych odpowiedzi.
// trybFit: na jakich danych pracuje środowisko. Bez niego: syntetyczne.
// dokumenty: regulamin i polityka, jak poza laboratorium. Może być funkcją, gdy próba zmienia ich treść między startami.
// wylaczone: moduły niezależne wyłączone na tym serwerze (moduly.mjs). Może być funkcją, gdy próba zmienia je między startami.
// wieslaw: opcjonalny pomocnik. W próbach jest włączony, a BM_BEZ_WIESLAWA=1 puszcza ten sam zestaw na podstawowym One (INDEPENDENT ONE).
// silnikWieslawa: podmiana jego silnika, wyłącznie do prób awarii.
// dziala: odpowiedź na pytanie o pliki modułów przypiętych. Bramka ról podaje „tak”, bo w CI nikt nie pobiera silnika World.
// ulica: opis ulicy Miasta Dobra liczonej z dzienników (heritage/ulica-one.mjs). Znak usunięcia podaje próba.
// zBledami: próba celowo wywołuje błąd serwera. Bez tego każdy wyjątek, którego kod nie przewidział, kończy próbę niepowodzeniem.
// wzorzec: dane One bez wartości podstawionych, gdy próba ma zobaczyć osobę taką, jaka będzie poza laboratorium.
export function srodowisko(t,{wieslaw=process.env.BM_BEZ_WIESLAWA!=='1',silnikWieslawa=null,poTerminieOchrony,przedZgoda,niepewnyPomiar,director=false,beta=null,tryby,docelowy=false,kody=false,moderujeFoto,zegarek,telefonBiegu=null,decyzjaFit=decyzjaImportu,trybFit,dokumenty=null,wzorzec=WZORZEC,przedUsunieciem=null,wylaczone,dziala,ulica=null,zBledami=false,bezPuli=false,katalogProby=null,swiadekProby=null}={}){
  const bramka=kody?bilety():undefined
  // Dostawca testowy żyje dłużej niż serwer: dowody działają także po restarcie.
  const dostawca=dostawcaTestowy()
  const dir=katalogProby??mkdtempSync(join(tmpdir(),'convergence-'))
  // Wyjątek bez kodu to błąd w kodzie, a nie odmowa. Złe dane Heritage mają swoją treść i odpowiedź 400.
  const nieprzewidziane=[],dziennikProby={zglos(e,{typ,podtyp,praca}={}){
    if(!Number.isInteger(e?.kod)&&kodOdpowiedzi(e)!==400)nieprzewidziane.push([e?.name,e?.message,praca??[typ,podtyp].filter(Boolean).join(':'),sladBledu(e).slice(0,3)])
    return null
  }}
  const pliki=Object.fromEntries(['klub','heritage','proba','serie'].map(n=>[n,join(dir,n+'.sqlite')]))
  const zgloszenia=[]
  let http,origin,g,straznik=null
  // Numer konta nadaje Genesis. Próba może podać czytelny numer dla następnej rejestracji.
  const numery=[]
  async function start(przygotuj){
    // Świadek leży poza katalogiem danych, tak jak na serwerze. Próba, która podaje własny katalog, może go cofnąć w całości i dostanie dalszy ciąg od świadka.
    g=genesis(join(dir,'genesis.sqlite'),{swiadek:swiadekProby??(katalogProby?obokDanych(dir):join(dir,'swiadek-one'))})
    przygotuj?.(g)
    const heritage=new DatabaseSync(join(dir,'heritage.sqlite'),{timeout:5000})
    const uslugi=klub(join(dir,'klub.sqlite'),{swiadek:g.swiadek,poTerminieOchrony,przedZgoda,niepewnyPomiar,dopuszczona:k=>decyzjaFit(g,k).ok,...(telefonBiegu?{biegZTelefonu:biegZTelefonu(telefonBiegu)}:{}),
      ...(zegarek?{zegarek:host=>straznik=zegarekIntervals(zegarek.ustawienia,{laboratorium:true,zegar:zegarek.zegar,zglos:x=>zgloszenia.push(x)})(host)}:{})})
    if(silnikWieslawa)uslugi.czeslaw=silnikWieslawa(uslugi.czeslaw)
    const zapis=archiwum(join(dir,'proba.sqlite')),serie=seriaSQLite(join(dir,'serie.sqlite'))
    const wspolna=tozsamosc(g,wzorzec,{beta,trybFit,dokumenty:typeof dokumenty==='function'?dokumenty():dokumenty,numer:przydzialProfili(heritage),wygaszanie:wygaszanie(tryby),
      osobowe:daneOsobowe(g,{pliki,zglos:x=>zgloszenia.push(x),przedUsunieciem:k=>{przedUsunieciem?.(k,{pliki:{genesis:join(dir,'genesis.sqlite'),...pliki}});return zegarek&&odlozOdwolanie(pliki.klub,zegarek.ustawienia.klucz,k,zegarek.zegar?.())}}),pakiety:pakietyOrganizacji(heritage,dane.katalog),uwierzytelnienie:sesje(g,{dostawcy:kody?[dostawca,dostawcaOperatora(bramka)]:[dostawca],laboratorium:!docelowy,numer:()=>numery.shift()??nowyNumer()})})
    const zamknij=()=>{heritage.close();serie.zamknij();zapis.zamknij();g.zamknij()}
    try{
      http=serwer(zapis,serie,undefined,bramka,uslugi,null,heritage,moderujeFoto?nadzor(g,wspolna,moderujeFoto,true):wspolna,null,{director,wylaczone:typeof wylaczone==='function'?wylaczone():wylaczone,wieslaw:typeof wieslaw==='function'?wieslaw():wieslaw,dziala,diagnostyka:dziennikProby,ulica:ulica&&{opis:ulica,znak:k=>'znak-usuniecia-'+createHash('sha256').update('proba:'+k).digest('hex')}})
    }catch(e){
      uslugi.zamknij()
      zamknij()
      throw e
    }
    http.once('close',zamknij)
    http.listen(0,'127.0.0.1')
    await once(http,'listening')
    origin='http://127.0.0.1:'+http.address().port
    return g
  }
  async function stop(){
    await straznik?.zatrzymaj()
    http.closeAllConnections()
    http.close()
    await once(http,'close')
  }
  t.after(async()=>{
    if(http?.listening)await stop()
    if(!katalogProby)rmSync(dir,{recursive:true,force:true})
    if(!zBledami)assert.deepEqual(nieprzewidziane,[],'serwer rzucił wyjątek, którego kod nie przewidział')
  })
  async function surowe(typ,q,sesja,rewizja){
    const r=await fetch(origin+'/v1',{method:'POST',headers:{origin,...(bezPuli?{connection:'close'}:{}),'content-type':'application/json'},body:JSON.stringify({typ,q,sesja,rewizja})})
    let j=null
    try{j=await r.json()}catch{}
    return {s:r.status,j}
  }
  async function post(typ,q,sesja){
    const k=sesja?await surowe('kontekst',{},sesja):null
    return surowe(typ,q,sesja,k?.j?.rewizja)
  }
  const ok=async(...a)=>{
    const r=await post(...a)
    assert.equal(r.s,200,a[0]+' '+JSON.stringify(a[1])+' → '+r.s)
    return r.j
  }
  const her=(sesja,q)=>ok('heritage',q,sesja)
  const zaloguj=async(konto,org,rola)=>{
    const id=await ok('demo',{konto})
    const k=await ok('kontekst',{},id)
    return k.org===org&&k.rola===rola?id:ok('zmien',{org,rola},id)
  }
  // Wejście docelowe: dowód od dostawcy, sesja tożsamości, potem wybór roli.
  const wejscie=async q=>(await surowe('wejscie',q))
  const dowod=(podmiot,opcje)=>dostawca.wystaw(podmiot,opcje)
  async function zetonDla(podmiot){
    const r=await wejscie({typ:'zaloguj',dostawca:'test',dowod:dowod(podmiot)})
    assert.equal(r.s,200,'logowanie '+podmiot+' → '+r.s)
    return r.j.zeton
  }
  async function toz(zeton,q){
    const r=await wejscie({...q,zeton})
    assert.equal(r.s,200,'wejscie '+q.typ+' '+JSON.stringify(q)+' → '+r.s)
    return r.j
  }
  async function zarejestruj(konto,nazwa,podmiot='sub-'+konto){
    numery.push(konto)
    const r=await wejscie({typ:'zarejestruj',dostawca:'test',dowod:dowod(podmiot),nazwa})
    assert.deepEqual([r.s,r.j?.konto],[200,konto],'rejestracja '+konto)
    return r.j.zeton
  }
  const cmd=(zeton,org,rola,q)=>toz(zeton,{typ:'polecenie',org,rola,q})
  // Nowe studio jest puste. Właściciel dodaje własne zajęcia, termin z datą i wejścia dla klientów, tak jak zrobi to na ekranie.
  async function termin(wlasciciel,klienci,{nazwa='Stabilizacja',godzina='17:00',limit=6,za=1,ile=4}={}){
    const data=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(Date.now()+za*86400000)
    const {zajecia}=await ok('noweZajecia',{nazwa,godzina,limit,miejsce:'a'},wlasciciel)
    await ok('cyklGrafiku',{wzor:zajecia,od:data,tygodnie:1,wyjatki:[]},wlasciciel)
    for(const klient of klienci)await ok('przyznajWejscia',{klient,ile,wejscia:0},wlasciciel)
    return zajecia+'-'+data
  }
  return {pliki,zgloszenia,nieprzewidziane,start,stop,post,ok,her,zaloguj,surowe,katalog:dir,adres:()=>origin,wejscie,dowod,zarejestruj,zetonDla,toz,cmd,termin,wydaj:konto=>bramka.wydaj(konto),zegarek:()=>straznik,wnetrze:()=>http.wnetrze}
}

