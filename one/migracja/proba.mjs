import assert from 'node:assert/strict'
import {cpSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {czytajRejestr,odtworz as odtworzOneZKopii,plikiW,przedStartem,zrobKopie} from '../hosting/kopie.mjs'
import {glowa} from '../hosting/usuniecia.mjs'
import {postgres} from '../supabase-test/postgres.mjs'
import {licznik} from './licznik.mjs'
import {KUBELKI,otworzObrazy,spakujObrazy} from './obrazy.mjs'
import {czytajPaczke,eksport,odtworz,porownajPaczki,sprawdzPaczke,sprawdzZrodlo} from './paczka.mjs'
import {powrot} from './powrot.mjs'
import {opis,rozlicz} from './rozliczenie.mjs'
import {OSOBY,schemat,staraBaza,uid} from './stara-probna.mjs'
import {otworzOne,wczytaj} from './wczytaj.mjs'

// Całe przejście tam i z powrotem na wymyślonych danych, w kolejności dnia przejścia. Każdy krok sprawdza się sam. Pierwszy błąd kończy próbę.
const DOBA=86400000,MIN=60000,ath=n=>uid(OSOBY[n])
// Scena zaczyna się trzy dni temu, bo próba przechodzi przez trzy dni, a One nie przyjmuje biegów z przyszłości.
export async function proba({osob=20,teraz=Date.now()-3*DOBA,pisz=()=>{}}={}){
  const dir=mkdtempSync(join(tmpdir(),'przejscie-proba-')),kroki=[],start=performance.now()
  const pg=staraBaza({teraz,zwyklych:Math.max(0,osob-Object.keys(OSOBY).length)})
  const krok=async(nazwa,fn)=>{
    const od=performance.now(),szczegol=await fn(),ms=Math.round(performance.now()-od)
    kroki.push({nazwa,ms})
    pisz('ok  '+nazwa+(szczegol?' · '+szczegol:'')+' · '+(ms<1000?ms+' ms':(ms/1000).toFixed(1)+' s'))
  }
  let nr=0
  const eksportuj=ms=>{const katalog=join(dir,'paczka-'+(++nr));eksport({polaczenie:pg.polaczenie,katalog,zegar:()=>ms});return {katalog,paczka:czytajPaczke(katalog)}}
  const sql=(katalog,plik,q,...a)=>{const db=new DatabaseSync(plikiW(katalog)[plik],{readOnly:true});try{return db.prepare(q).all(...a)}finally{db.close()}}
  const zgodne=(paczka,katalog,fala)=>{const r=rozlicz({paczka,katalog,fala});assert.ok(r.ok,opis(r));return r}
  const dopisz=(id,kto,km,kiedy,zegarek=false)=>pg.zapytaj(`insert into public.training_logs(id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source,external_id,external_type)
    values('${uid(id)}','${ath(kto)}','Spokojny',${km},'50:00','${new Date(kiedy).toISOString()}','${new Date(kiedy+(zegarek?70*MIN:0)).toISOString()}',${zegarek?`'intervals','intervals','i${id}','Run'`:"'manual',null,null,null"})`)
  const sumaKm=async kto=>pg.zapytaj(`select suma from public.suma_biegowa('${ath(kto)}','-infinity','infinity')`)[0]?.suma??0
  const bazy=join(dir,'one'),kopie=join(dir,'kopie'),wlasciciel=ath('trener')
  let A,r,koniec=null
  try{
    await krok('mapa zna każdą tabelę i kolumnę starej bazy',()=>{const s=sprawdzZrodlo(pg.polaczenie);assert.deepEqual(s.roznice,[]);return Object.values(s.liczby).reduce((a,n)=>a+Number(n),0)+' rekordów'})
    await krok('eksport jednej migawki i kontrola sum',()=>{A=eksportuj(teraz);assert.ok(sprawdzPaczke(A.katalog).ok)})
    await krok('zmieniony bajt w paczce zatrzymuje wczytanie',()=>{
      const zla=join(dir,'zla'),plik=join(zla,'dane','training_logs.ndjson')
      cpSync(A.katalog,zla,{recursive:true})
      writeFileSync(plik,readFileSync(plik,'utf8').replace(/"distance_km":\d/,'"distance_km":9'))
      assert.equal(sprawdzPaczke(zla).ok,false)
    })
    await krok('stara baza odtworzona z paczki do pustej bazy, identyczna co do bajta',()=>{
      const pusta=postgres()
      try{
        pusta.zapytaj(schemat())
        odtworz({katalog:A.katalog,polaczenie:pusta.polaczenie})
        const drugi=join(dir,'odtworzona')
        eksport({polaczenie:pusta.polaczenie,katalog:drugi,zegar:()=>teraz})
        assert.deepEqual(porownajPaczki(A.katalog,drugi),[])
      }finally{pusta.zamknij()}
    })
    await krok('rejestr usunięć przy pustych bazach One',()=>{przedStartem({katalog:bazy,kopie})})
    await krok('pierwsza fala: trener i dwie osoby',async()=>{
      const fala=new Set([wlasciciel,ath('ala'),ath('bartek')]),w=await wczytaj({paczka:A.paczka,katalog:bazy,wlasciciel,fala,zegar:()=>teraz+MIN})
      assert.equal(w.osoby.nowe,3)
      zgodne(A.paczka,bazy,fala)
    })
    await krok('pozostałe osoby i rozliczenie każdej z nich',async()=>{
      const w=await wczytaj({paczka:A.paczka,katalog:bazy,zegar:()=>teraz+2*MIN})
      r=zgodne(A.paczka,bazy)
      return 'osób '+r.liczby.osoby.wOne+', treningów '+r.liczby.treningi.wPaczce+', nowych biegów '+w.dziennik.zapisane
    })
    await krok('drugie wczytanie tej samej paczki niczego nie zmienia',async()=>{
      const w=await wczytaj({paczka:A.paczka,katalog:bazy,zegar:()=>teraz+3*MIN})
      assert.deepEqual([w.osoby.nowe,w.historia.nowe,w.historia.zmienione,w.dziennik.zapisane,w.ksiega.nowych,w.ksiega.zmienionych],[0,0,0,0,0,0])
    })
    await krok('zdjęcia i awatary: tylko zatwierdzone, a awatar czeka na moderatora',async()=>{
      const pobrane=join(dir,'pobrane'),jpeg=readFileSync(new URL('../widoki/konta.jpg',import.meta.url)),z=A.paczka.dane.wpisy.find(w=>w.zdjecie_sciezka)
      const pobierz=(kubelek,sciezka)=>{const f=join(pobrane,kubelek,sciezka);mkdirSync(dirname(f),{recursive:true});writeFileSync(f,jpeg)}
      pobierz(KUBELKI.zdjecia,z.zdjecie_sciezka)
      pobierz(KUBELKI.zdjecia,ath('ala')+'/'+uid(78)+'.jpg')
      for(const kto of ['ala','darek'])pobierz(KUBELKI.awatary,'avatars/'+ath(kto)+'.jpg')
      const cel=join(dir,'obrazy'),w=spakujObrazy({paczka:A.paczka,pobrane,cel})
      assert.deepEqual(w,{zdjecia:1,awatary:1,brakZdjec:0,odrzucone:0},'bez zdjęcia spoza wpisów i bez osoby, która usunęła konto')
      const wczytane=async ms=>(await wczytaj({paczka:A.paczka,katalog:bazy,odczytajMedia:otworzObrazy(cel),zegar:()=>ms})).uwagi.obrazy
      assert.deepEqual([(await wczytane(teraz+3*MIN+1000)),(await wczytane(teraz+3*MIN+2000))].map(o=>[o.zdjecia,o.awatary]),[[1,1],[0,0]])
      assert.deepEqual(sql(bazy,'heritage','SELECT stan FROM hv_media ORDER BY stan').map(m=>m.stan),['oczekuje','zatwierdzone'])
      zgodne(A.paczka,bazy)
    })
    await krok('kopia One odtworzona w innym miejscu, rozliczenie zgodne także tam',()=>{
      const k=zrobKopie({pliki:plikiW(bazy),cel:kopie,powod:'proba',zegar:()=>teraz+4*MIN}),obok=join(dir,'one-odtworzone'),rejestr=czytajRejestr(kopie)
      odtworzOneZKopii({kopia:k.katalog,cel:obok,rejestr,dowod:glowa(rejestr),zegar:()=>teraz+5*MIN})
      zgodne(A.paczka,obok)
    })
    const ala=sql(bazy,'klub','SELECT konto FROM dawne_osoby WHERE zrodlo=?',ath('ala'))[0].konto
    await krok('dogrywka: nowy bieg ze starej aplikacji wchodzi raz',async()=>{
      dopisz(790001,'ala',7.7,teraz+DOBA-6*3600000)
      const B=eksportuj(teraz+DOBA),w=await wczytaj({paczka:B.paczka,katalog:bazy,zegar:()=>teraz+DOBA+MIN})
      assert.equal(w.dziennik.zapisane,1)
      zgodne(B.paczka,bazy)
    })
    await krok('licznik akcji: bieg z One dochodzi raz, ten, który stara baza zna z zegarka, wcale, a podobny wpis z ręki czeka na zawodnika',async()=>{
      const czas=teraz+DOBA+5*MIN,naLiczniku=()=>Number(pg.zapytaj("select public.akcja_km_okna(id,start,(now() at time zone 'Europe/Warsaw')::date) km from public.akcje where slug='dla-fabianka'")[0].km)
      const o=otworzOne(bazy,{zegar:()=>czas}),id=o.p.otworz(ala,'biegamy','zawodnik')
      try{for(const [nr,ile,metry,s] of [['licznik-1',3,6130,2100],['licznik-2',9,8800,3000]])o.uslugi.importy.telefon(o.p,id,{id:nr,utc:czas-ile*3600000,strefa:'Europe/Warsaw',metry,czas:s,ruch:s})}
      finally{o.p.zamknij(id);o.zamknij()}
      dopisz(790002,'ala',8.8,czas-9*3600000)
      const zReki=licznik({paczka:eksportuj(czas).paczka,katalog:bazy,zegar:()=>czas}).raport
      assert.deepEqual([zReki.dopisane,zReki.juzLiczone,zReki.doDecyzji.podobne.length,zReki.czekaKm],[1,0,1,8.8])
      pg.zapytaj(`delete from public.training_logs where id='${uid(790002)}'`)
      dopisz(790002,'ala',8.8,czas-9*3600000,true)
      const przed=naLiczniku(),L=eksportuj(czas+MIN),{sql:plik,raport}=licznik({paczka:L.paczka,katalog:bazy,zegar:()=>czas+MIN})
      assert.deepEqual([raport.dopisane,raport.juzLiczone,raport.doDecyzji.podobne.length],[1,1,0])
      pg.zapytaj(plik)
      const po=naLiczniku()
      assert.equal(Math.round((po-przed)*100),613)
      pg.zapytaj(plik)
      assert.equal(naLiczniku(),po,'drugie uruchomienie niczego nie dopisuje')
      return po.toLocaleString('pl-PL',{maximumFractionDigits:2})+' km'
    })
    await krok('powrót: bieg i wpis z One trafiają do starej bazy dokładnie raz',async()=>{
      const czas=teraz+DOBA+10*MIN,przed=await sumaKm('ala'),o=otworzOne(bazy,{zegar:()=>czas}),id=o.p.otworz(ala,'biegamy','zawodnik')
      try{
        o.uslugi.importy.telefon(o.p,id,{id:'proba-1',utc:czas-3600000,strefa:'Europe/Warsaw',metry:5150,czas:1900,ruch:1880})
        await o.spolecznosc({id,rewizja:o.p.kontekst(id).rewizja},{typ:'post',tresc:'Wpis z One',widok:'publiczny',klucz:'proba'})
      }finally{o.p.zamknij(id);o.zamknij()}
      const C=eksportuj(czas+MIN),{sql:plik,raport}=powrot({paczka:C.paczka,katalog:bazy,zegar:()=>czas+MIN})
      assert.deepEqual([raport.dopisane.training_logs,raport.dopisane.wpisy],[1,1])
      pg.zapytaj(plik)
      const po=await sumaKm('ala')
      assert.equal(Math.round((po-przed)*100),515)
      pg.zapytaj(plik)
      assert.equal(await sumaKm('ala'),po,'drugie uruchomienie niczego nie dopisuje')
      return raport.dopisane.training_logs+' bieg, '+raport.dopisane.wpisy+' wpis'
    })
    await krok('ponowne przejście po powrocie: te same osoby i biegi, bez powtórek',async()=>{
      const D=eksportuj(teraz+2*DOBA),ile=()=>sql(bazy,'klub','SELECT count(DISTINCT dostawca||id) n FROM przyjete_importy')[0].n,bylo=ile()
      await wczytaj({paczka:D.paczka,katalog:bazy,zegar:()=>teraz+2*DOBA+MIN})
      assert.equal(ile(),bylo)
      zgodne(D.paczka,bazy)
    })
    await krok('brakujący i powtórzony bieg w One są wykrywane',()=>{
      const D=czytajPaczke(join(dir,'paczka-'+nr))
      for(const [nazwa,zepsuj] of [['brak',"DELETE FROM przyjete_importy WHERE rowid=(SELECT max(rowid) FROM przyjete_importy WHERE dostawca='biegamy')"],
        ['powtórka',"INSERT INTO przyjete_importy(org,konto,dostawca,id,wersja,zapis) SELECT org,konto,dostawca,id||'-x',wersja,json_set(zapis,'$.id',id||'-x') FROM przyjete_importy WHERE dostawca='biegamy' LIMIT 1"]]){
        const zle=join(dir,'zepsute-'+nazwa)
        cpSync(bazy,zle,{recursive:true})
        const db=new DatabaseSync(plikiW(zle).klub)
        try{assert.equal(db.prepare(zepsuj).run().changes,1)}finally{db.close()}
        assert.equal(rozlicz({paczka:D,katalog:zle}).ok,false,nazwa)
      }
    })
  }catch(e){koniec=e}finally{pg.zamknij();rmSync(dir,{recursive:true,force:true})}
  const sekundy=((performance.now()-start)/1000).toFixed(1),razem=15
  return {ok:!koniec&&kroki.length===razem,kroki,rozliczenie:r,
    podsumowanie:koniec?'PRZEJŚCIE: zatrzymane po '+kroki.length+' krokach. '+koniec.message:'PRZEJŚCIE: '+kroki.length+' z '+razem+' kroków, osób '+r.liczby.osoby.wOne+', '+sekundy+' s\n'+opis(r)}
}
