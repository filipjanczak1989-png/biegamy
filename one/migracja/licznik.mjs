import {DatabaseSync} from 'node:sqlite'
import {plikiW} from '../hosting/kopie.mjs'
import {POWTORZENIE,doAkcji,wylaczony,zeZnacznikiem,ostateczna,osobyZOne,treningiZOne,zamknieteAkcje} from './biegi.mjs'
import {zapiszSql} from './powrot.mjs'
import {dzienW} from './przeklad.mjs'

// Licznik trwającej akcji prowadzi stara baza, do końca akcji i według swojej funkcji. One nie liczy drugi raz ani osobno.
// Zegarek połączony w starej aplikacji zasila go sam, także wtedy, gdy pod biegamy.run stoi One: intervals.icu zgłasza trening wprost funkcji
// starej bazy. Brakuje więc tylko tego, co zna samo One. To narzędzie wypisuje te biegi i marsze do pliku SQL i niczego nie wykonuje.
// Ten sam bieg zapisany w starej bazie dwa razy (zegarek i wpis z ręki) liczy się w niej dwa razy, także wtedy, gdy dziennik One ma go już raz.
// Raport podaje tę nadwyżkę osobno. Plik usuwa ją z sumy tylko przy powtorzenia:'wylacz', czyli po decyzji dyrektora, tylko dla zapisów, które
// potwierdził zawodnik, i nigdy w dniach akcji, której wynik jest już ogłoszony. Wiersz zostaje, zmienia się znacznik. Gdy zawodnik zmieni potem odpowiedź,
// następny plik sam oddaje zapis do sumy, w obu trybach. Plik uruchamia dyrektor, więc i tak nic nie dzieje się bez niego.
// Trening, o którym nie wiadomo, czy stara baza już go ma, czeka na odpowiedź zawodnika. W raporcie widać, ile to kilometrów.
// Dopisany wiersz nie ma czasu. Stara aplikacja scala trening z zegarka z wpisem człowieka z tego samego dnia o równym dystansie i czasie, więc
// poranny bieg z One mógłby pochłonąć wieczorny. Bez czasu wchodzą oba, a powtórzenie rozpozna następne uruchomienie licznika.
export function licznik({paczka,katalog,org='biegamy',akcja=null,godziny=null,powtorzenia='zostaw',zegar=Date.now}){
  if(!['zostaw','wylacz'].includes(powtorzenia))throw Error('Powtórzenia: zostaw albo wylacz')
  const d=paczka.dane,teraz=zegar(),dzis=dzienW(teraz)
  const trwa=d.akcje.filter(a=>a.wystartowala_at&&a.testowa!==true&&String(a.start)<=dzis&&(akcja===null?!a.koniec||String(a.koniec)>=dzis:a.slug===akcja))
  if(trwa.length!==1)throw Error(trwa.length?'Trwa więcej niż jedna akcja. Podaj skrót po --akcja: '+trwa.map(a=>a.slug).join(', '):akcja===null?'Żadna akcja teraz nie trwa':'Nie ma takiej akcji: '+akcja)
  const [a]=trwa,ostatni=a.koniec&&String(a.koniec)<dzis?String(a.koniec):dzis
  if(ostateczna(a,dzis))throw Error('Akcja '+a.slug+' skończyła się '+a.koniec+' i jej wynik jest ostateczny. Dopisanie czegokolwiek zmieniłoby historię.')
  const liczySie=(typ,chwila)=>{const dzien=dzienW(Date.parse(chwila));return dzien>=String(a.start)&&dzien<=ostatni&&doAkcji(typ)}
  const pliki=plikiW(katalog),bazy=Object.fromEntries(['genesis','klub'].map(n=>[n,new DatabaseSync(pliki[n],{readOnly:true,timeout:5000})]))
  try{
    const czytaj=(n,sql,...x)=>bazy[n].prepare(sql).all(...x),{osoby}=osobyZOne({d,czytaj,org}),t=treningiZOne({d,czytaj,osoby,org,teraz,godziny}),zamkniete=zamknieteAkcje(d,dzis)
    // Dzień, który należy też do zakończonej akcji: dopisanie biegu zmieniłoby jej ogłoszony wynik, więc rozstrzyga dyrektor.
    const wAkcji=t.nowe.filter(x=>x.distance_km>0&&liczySie(x.training_type,x.logged_at)),nowe=wAkcji.filter(x=>!zamkniete(x.logged_at).length)
    const wOkresie=t.zmiany.filter(z=>liczySie(z.typ,z.kiedy)),zmiany=wOkresie.filter(z=>!zamkniete(z.kiedy).length).map(z=>z.wlasny?{...z,pola:{distance_km:z.pola.distance_km}}:z),stare=new Map(d.training_logs.map(l=>[l.id,l]))
    // W metrach, bez zaokrąglania po drodze: dwie kopie po 4257 m to 8,514 km, a nie 8,52 (PREC4 z odbioru Astry I).
    const suma=l=>l.reduce((s,x)=>s+Math.round(x.distance_km*1000),0)/1000,niepewne=t.podobne.filter(x=>x.distance_km>0&&liczySie(x.training_type,x.logged_at)),stary=id=>liczySie(stare.get(id).training_type,stare.get(id).logged_at)
    const km=ids=>suma(ids.map(id=>stare.get(id))),potwierdzone=t.potwierdzone.filter(id=>stary(id)&&!zamkniete(stare.get(id).logged_at).length)
    // Wpis zgodny z zegarkiem co do metra i sekundy, o który osoba jeszcze nie odpowiedziała: w One czeka, a stara baza już go policzyła.
    const czekaja=czytaj('klub',"SELECT id FROM dawne WHERE org=? AND rodzaj='trening' AND stan='pytanie'",org).map(r=>r.id).filter(id=>stare.has(id)&&stare.get(id).distance_km>0&&stary(id)&&!t.znane.includes(id))
    if(powtorzenia==='wylacz')for(const id of potwierdzone){
      const l=stare.get(id)
      if(wylaczony(l.external_type))continue
      zmiany.push({tabela:'training_logs',id,pola:{external_type:zeZnacznikiem(l.external_type)},gdy:{external_type:l.external_type??null},zgodne:true,kiedy:l.logged_at,typ:l.training_type,znacznik:POWTORZENIE})
    }
    // Pytanie powstaje przy wczytaniu. Czego zawodnik jeszcze nie widzi, na to nie odpowie.
    const zadane=new Set(czytaj('klub',"SELECT 1 FROM sqlite_master WHERE type='table' AND name='dawne_pytania'").length?czytaj('klub',"SELECT konto,zapisy FROM dawne_pytania WHERE org=? AND stan='czeka'",org).flatMap(r=>JSON.parse(r.zapisy).flatMap(z=>z.klucze.map(k=>r.konto+' '+k))):[])
    const bezPytania=new Set(t.pytania.filter(p=>!zadane.has(p.konto+' '+p.one.klucz)||!zadane.has(p.konto+' '+p.stary.klucze[0])).map(p=>p.one.wiersz.id))
    // Spacer wpisany w One z ręki zna tylko dzień, a czy stara aplikacja też go ma, wie sama osoba. Plik go nie dopisuje, ale nikt nie może myśleć,
    // że licznik ma już wszystko.
    const zReki=czytaj('klub',"SELECT 1 FROM sqlite_master WHERE type='table' AND name='aktywnosci'").length?czytaj('klub',`SELECT konto,rodzaj,dzien,metry FROM aktywnosci AS x WHERE org=? AND aktywna=1 AND zegarek IS NULL AND metry>0
      AND wersja=(SELECT max(wersja) FROM aktywnosci WHERE org=x.org AND konto=x.konto AND id=x.id)`,org).filter(x=>osoby.has(x.konto)&&liczySie(x.rodzaj,x.dzien+'T12:00:00Z')):[]
    const w={akcja:a.slug,nazwa:a.nazwa,koniec:a.koniec??null,licznikKm:Number(paczka.wyliczenia.akcje.find(x=>x.akcja===a.id)?.km??0),dopisane:nowe.length,osoby:new Set(nowe.map(x=>x.athlete_id)).size,
      dopisaneKm:suma(nowe),wylaczone:zmiany.filter(z=>z.znacznik).length,wlaczone:zmiany.filter(z=>z.znacznik===null).length,poprawione:zmiany.filter(z=>z.zgodne&&z.znacznik===undefined).length,juzLiczone:t.polaczone,czekaKm:suma(niepewne),czekaOsob:new Set(niepewne.map(x=>x.athlete_id)).size,bezPytania:niepewne.filter(x=>bezPytania.has(x.id)).length,
      nadwyzka:{potwierdzone:potwierdzone.length,potwierdzoneKm:km(potwierdzone),juzWylaczone:potwierdzone.filter(id=>wylaczony(stare.get(id).external_type)).length,czekaja:czekaja.length,czekajaKm:km(czekaja),wylaczana:powtorzenia==='wylacz'},
      spaceryZReki:{ile:zReki.length,osob:new Set(zReki.map(x=>x.konto)).size,km:zReki.reduce((n,x)=>n+Math.round(x.metry/10),0)/100},
      doDecyzji:{podobne:niepewne.map(x=>x.id),zmienioneWObuMiejscach:zmiany.filter(z=>!z.zgodne).map(z=>z.id),innaSuma:t.innaSuma.filter(stary),ukryteWOne:t.ukryte.filter(id=>stary(id)&&!(powtorzenia==='wylacz'&&potwierdzone.includes(id))),
        zakonczonaAkcja:[...wAkcji,...wOkresie].filter(x=>zamkniete(x.logged_at??x.kiedy).length).map(x=>x.id)}}
    // Ostatnie zdanie pliku pokazuje licznik po dopisaniu, policzony funkcją starej bazy.
    return {raport:w,sql:zapiszSql({training_logs:nowe.map(x=>x.external_source==='one'?{...x,duration:null,pace:null}:x)},zmiany.filter(z=>z.zgodne),{teraz,paczka},'Licznik akcji '+a.slug+': biegi i marsze, które zna samo One')+
      `select slug, round(public.akcja_km_okna(id, start, (now() at time zone 'Europe/Warsaw')::date), 2) as licznik_km from public.akcje where slug = '${a.slug.replace(/[^a-z0-9-]/g,'')}';\n`}
  }finally{for(const b of Object.values(bazy))b.close()}
}
