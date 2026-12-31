import './bramka-mutacji.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {przebieg,usterka} from './genesis/przebieg.mjs'
import {samWzorce} from './wzorce-usterek.mjs'

// Celowe usterki w tym, czego nie widać na ekranie: dziennik błędów serwera, jego awarie i praca przy padającym serwerze. Testy muszą wykryć każdą.
// Czwarty element wskazuje plik testów uruchamiany najpierw.
const D='diagnostyka.test.mjs',H='hosting-diagnostyka.test.mjs',N='niezawodnosc.test.mjs',S='alpha/mobile/szkic.test.mjs',M='alpha/mobile/mobile.test.mjs',R='koordynacja/wydanie.test.mjs',DP='koordynacja/dopuszczenie.test.mjs',T='zywe/parowanie.test.mjs'
const SW='swiadek.test.mjs',KP='kop01-kopia.test.mjs',SP='swiadek-planow.test.mjs',ZP='zasady-pomiaru.test.mjs'
const lista=[
  // KOP-01: świadek decyzji i zapas ochrony poza katalogiem danych.
  ["genesis/genesis.mjs","      db.exec('COMMIT')\n      odnotujUSwiadka()\n","      db.exec('COMMIT')\n",SW],
  ["genesis/genesis.mjs","    if(brakuje.length)transakcja(()=>{","    if(false)transakcja(()=>{",SW],
  ["genesis/genesis.mjs","    wymagaj(rozjazd===undefined,503,ODMOWY.rozjazd)\n","",SW],
  ["genesis/genesis.mjs","    wymagaj(luka===undefined,503,ODMOWY.luka)\n","",SW],
  ["genesis/genesis.mjs","    wymagaj(jestSwiadek(swiadek,id)||!dawniej||przejmij(dawniej,swiadek,id)&&jestSwiadek(swiadek,id),503,ODMOWY.zaginal)\n","",SW],
  ["genesis/genesis.mjs","      for(const k of konta)q('UPDATE g_usuniecia SET mapa=NULL,wyczyszczone=NULL WHERE konto=?').run(k)\n","",SW],
  ["genesis/genesis.mjs","        if(z.typ==='konto.usuniete')log.wymaz(z.podmiot,z.nr)\n","",SW],
  ["swiadek.mjs","for(const {nr} of dotyczace.all(wpis.nr,wpis.podmiot))bezTresci.run(nr)","{}",SW],
  ["swiadek.mjs","        p('DELETE FROM decyzje WHERE czas<? AND nr<(SELECT max(nr) FROM decyzje)').run(zegar()-PAMIEC_SWIADKA*DOBA)\n","",SW],
  ["swiadek.mjs","z.autor==='system'&&ODBIERA.has(z.typ)&&","ODBIERA.has(z.typ)&&",SW],
  ["swiadek.mjs","(!SKUTEK.has(z.typ)||zna.has(kogo(z))||konta.has(z.podmiot))","true",SW],
  ["klub.mjs","zapasOchrony(plik,{gdzie:swiadek})","zapasOchrony(plik)",SW],
  ["hosting/kopie.mjs","    odSwiadka(plikiW(obok),swiadek,zegar)\n","",KP],
  ["hosting/kopie.mjs","  if(konta)odSwiadka(pliki,swiadek,zegar)\n","",KP],
  ["hosting/kopie.mjs",".baza))ochronaDoBazy(",".baza))void(",KP],
  ["ochrona/zapas.mjs","  if(!gosc&&polacz()){","  if(polacz()){",'ochrona-trwala.test.mjs'],
  ["sprzet.mjs","&&naMiejscu(x,szczegoly?.teren)","",'sprzet.test.mjs'],
  // Zasady pomiaru (Dyrektor, 31.12.2026).
  ["bramka-fit.mjs","{co:n===b?'nowy':'duplikat'","{co:'duplikat'",ZP],
  ["bramka-fit.mjs","luki:(w.lukaMs??0)/1000,metry:w.metry,zrodlo:klasa(w)","luki:0,metry:w.metry,zrodlo:'gps'",ZP],
  ["bramka-fit.mjs","inne.length===1&&inne[0].dostawca!=='fit'","inne.length>0",ZP],
  ["bramka-fit.mjs","if(nowy.metry!==z.metry)zapisz(","if(false)zapisz(",ZP],
  ["bramka-fit.mjs","if(nowy.czas!==z.czas||nowy.ruch!==z.ruch)zapisz(k,z=","if(false)zapisz(k,z=",ZP],
  ["bramka-fit.mjs","            przejmij(k,m,w,inne)\n","",ZP],
  ["wybor-pomiaru.mjs","podpowiedz.co==='nowy'?[inny,stary,osobny]:","false?[]:",ZP],
  ["heritage/ulica-one.mjs",":zmiany.filter(z=>!odpada.has(z.id))",":zmiany",'ulica.test.mjs'],
  ["heritage/ulica-one.mjs","czeka:k?.konto===konto?","czeka:false?",'ulica.test.mjs'],
  ["heritage/most.mjs","    return {...b,one:z}","    return {...b,stan:z.status==='unieważniona'?z.status:b.stan,one:z}",'heritage-most.test.mjs'],
  // XXXVII-01: plan po cofnięciu bazy.
  ["swiadek-planow.mjs","      if(nr<s.nr)dopisz.push([k,nr])\n      else if","      if",SP],
  ["swiadek-planow.mjs","{spor.push([k,nr]);continue}\n      if(nr<s.nr)","{continue}\n      if(nr<s.nr)",SP],
  ["swiadek-planow.mjs","if(zginal)spor.push([k,nr]);else zapisano(k)","zapisano(k)",SP],
  ["swiadek-planow.mjs","        pewny.run(...k)\n","",SP],
  ["swiadek-planow.mjs","if((ostatniBol(konto)??-1)<kiedy)poBolu(konto)","{}",SP],
  ["swiadek-planow.mjs","      for(const t of ['plany','niepotwierdzone','okresy_planu'])w.prepare('DELETE FROM '+t+' WHERE konto=?').run(konto)\n","",SP],
  ["terminy.mjs","dopisz={run(...w){zapisano(w.slice(0,3));return nowaWersja.run(...w)}}","dopisz=nowaWersja",SP],
  // „||planNiepewny(konto)” w treningWstrzymany (klub.mjs) działa tylko w klubie bez Wiesława. Serwer zakłada straż od razu, więc żadna próba serwera nie odróżni jej braku.
  ["ochrona/straz.mjs","planNiepewny(osoba))return","false)return",SP],
  // Czego dziennik nie może znać.
  ["diagnostyka.mjs","opis:OPISY.find(o=>o[0].test(tresc))?.[1]??INNY","opis:OPISY.find(o=>o[0].test(tresc))?.[1]??tresc",D],
  ["diagnostyka.mjs","  if(!pola||!pola.every(p=>WZORY[p](w[p])))return null\n","  if(!pola)return null\n",D],
  ["diagnostyka.mjs","  return Object.fromEntries(pola.map(p=>[p,Array.isArray(w[p])?[...w[p]]:w[p]]))","  return {...w}",D],
  ["diagnostyka.mjs","  opis:x=>x===INNY||OPISY.some(o=>o[1]===x),","  opis:x=>typeof x==='string',",D],
  ["diagnostyka.mjs","  operacja:x=>x===NIEZNANE||PRACE.includes(x)||znane().has(x),","  operacja:x=>typeof x==='string',",D],
  ["diagnostyka.mjs","  modul:x=>MODULY_DZIENNIKA.includes(x),","  modul:x=>typeof x==='string',",D],
  ["diagnostyka.mjs","const RAMKA=/^[a-z0-9_\\-./]{1,90}\\.m?js:\\d{1,6}( [A-Za-z_$][\\w$.]{0,80})?$/i","const RAMKA=/./",D],
  ["diagnostyka.mjs","rodzaj:RODZAJE.has(nazwa)?nazwa:'Inny'","rodzaj:nazwa",D],
  ["diagnostyka.mjs","znak:znakBledu(znak)?znak:null,","znak,",D],
  ["diagnostyka.mjs","(ZNAKI.has(x)||/^(UND_)?ERR_[A-Z0-9_]{1,50}$/.test(x))","/^[A-Z0-9_]+$/.test(x)",D],
  ["diagnostyka.mjs","reszta=i>=0?caly.slice(i+tresc.length):caly","reszta=caly",D],
  ["diagnostyka.mjs","const pewny=!tresc||i>=0,","const pewny=true,",D],
  ["diagnostyka.mjs","    if(!m||!m[2].startsWith(KORZEN.href))continue\n","    if(!m)continue\n",D],
  ["diagnostyka.mjs","||plik.includes('..')||!existsSync(new URL(plik,KORZEN)))continue","||plik.includes('..'))continue",D],
  ["diagnostyka.mjs","  return pelna&&znane().has(pelna)?pelna:znane().has(typ)?typ:NIEZNANE\n","  return pelna??typ\n",D],
  ["diagnostyka.mjs","operacja:PRACE.includes(praca)?praca:operacjaZadania(typ,podtyp)","operacja:praca??operacjaZadania(typ,podtyp)",D],
  ["diagnostyka.mjs","        try{w=l&&sito(JSON.parse(l))}catch{}\n","        try{w=l&&JSON.parse(l)}catch{}\n",D],
  ["diagnostyka.mjs","powod:znakBledu(znak)?znak:'odmowa'","powod:tekst(pole(e,'message'))",D],
  // Co jest błędem, a co odmową.
  ["diagnostyka.mjs","      if(!nieoczekiwany(e))return null\n","",D],
  ["diagnostyka.mjs","return !(Number.isInteger(k)&&k>=400&&k<500)&&pole(e,'odmowa')!==true}","return !Number.isInteger(k)}",D],
  ["diagnostyka.mjs","&&pole(e,'odmowa')!==true}","}",D],
  ["diagnostyka.mjs","return Number.isInteger(k)&&k>=400&&k<600?k:","return k??",D],
  ["diagnostyka.mjs","?400:500\n}","?500:500\n}",D],
  ["diagnostyka.mjs","      if(kod>=500)r.awarie++\n","      r.awarie++\n",D],
  // Rodzaj, częstotliwość, granice.
  ["diagnostyka.mjs","slad.find(r=>!POMOCNIK.test(r))??slad[0]??''","slad[0]??''",D],
  ["diagnostyka.mjs","JSON.stringify([w.rodzaj,w.znak,w.opis,miejsce])","JSON.stringify([w.rodzaj,w.znak,w.opis])",D],
  ["diagnostyka.mjs","      if(r.wpisow>=WPISOW_NA_GODZINE){r.pominiete++;return w.blad}\n","",D],
  ["diagnostyka.mjs","{r.pominiete++;return w.blad}","{return w.blad}",D],
  ["diagnostyka.mjs","new Date(Math.min(zegar(),(r.godzina+1)*H-1000))","new Date(zegar())",D],
  ["diagnostyka.mjs","      r.pominiete=0\n","",D],
  ["diagnostyka.mjs","(r.godzina===teraz?r.awarie:0)","r.awarie",D],
  ["diagnostyka.mjs","  for(const w of wczytaj())dolicz(w,w.ile??1)\n","",D],
  ["diagnostyka.mjs","for(const w of wczytaj())dolicz(w,w.ile??1)","for(const w of wczytaj())dolicz(w)",D],
  ["diagnostyka.mjs","      const ile=w.ile??1\n      g.ile+=ile\n","      const ile=1\n      g.ile+=ile\n",D],
  ["diagnostyka.mjs","ROZMIAR_DNIA*(w.co==='seria'?1.1:1)","Infinity",D],
  ["diagnostyka.mjs","ROZMIAR_DNIA*(w.co==='seria'?1.1:1)","ROZMIAR_DNIA",D],
  ["diagnostyka.mjs","-(dni-1)*DOBA)dysk.rmSync(join(katalog,n))","-(dni+30)*DOBA)dysk.rmSync(join(katalog,n))",D],
  ["diagnostyka.mjs","PLIK.exec(n)?.[1]??PACZKA.exec(n)?.slice(1).join('-')","PLIK.exec(n)?.[1]",D],
  ["diagnostyka.mjs","for(const d of Object.keys(r.dni))if(d<granica){r.ile-=r.dni[d];delete r.dni[d]}","",D],
  ["diagnostyka.mjs","      if(!Object.keys(r.dni).length)rodzaje.delete(blad)\n","",D],
  // Awaria samego dziennika.
  ["diagnostyka.mjs","      kolejka.shift()\n      odNowej=false\n","      odNowej=false\n      break\n",D],
  ["diagnostyka.mjs","    while(kolejka.length>200){kolejka.shift();zgubione++}\n","",D],
  ["diagnostyka.mjs","{kolejka.shift();zgubione++}","{kolejka.shift()}",D],
  ["diagnostyka.mjs","      odNowej=true\n      const znak=","      const znak=",D],
  ["diagnostyka.mjs","sprzatano=null,odNowej=true","sprzatano=null,odNowej=false",D],
  ["diagnostyka.mjs","      awaria=null\n    }catch(e){","    }catch(e){",D],
  ["diagnostyka.mjs","      if(zegar()-ostrzezono>=H){","      if(true){",D],
  ["diagnostyka.mjs","    try{serie(true);zapisz()}catch{zgubione++}","    try{serie(true)}catch{zgubione++}",D],
  ["diagnostyka.mjs","  // Dziennik, który nie zapisuje, ma być widać od startu, a nie dopiero przy pierwszym błędzie.\n  zapisz()\n","",D],
  ["diagnostyka.mjs","    }catch{\n      zgubione++\n      return null\n    }\n  }\n  const stan=","    }catch(x){\n      throw x\n    }\n  }\n  const stan=",D],
  ["diagnostyka.mjs","      try{pisz('blad-serwera',{numer:w.numer,blad:w.blad,modul:w.modul,operacja:w.operacja,opis:w.opis})}catch{}","      pisz('blad-serwera',{numer:w.numer,blad:w.blad,modul:w.modul,operacja:w.operacja,opis:w.opis})",D],
  ["diagnostyka.mjs","const pole=(e,n)=>{try{return e?.[n]}catch{return undefined}}","const pole=(e,n)=>e?.[n]",D],
  ["diagnostyka.mjs","const wpisy=[...wczytaj(),...kolejka]","const wpisy=wczytaj()",D],
  ["diagnostyka.mjs","dysk.writeFileSync(plik,JSON.stringify(paczka(dodatek),null,1)+'\\n',{mode:0o600})","dysk.writeFileSync(plik,JSON.stringify(paczka(dodatek),null,1)+'\\n')",D],
  // Serwer.
  ["serwer.mjs","numer=diagnostyka?.zglos(e,{...polecenie,kod})","numer=null",D],
  ["serwer.mjs","numer=diagnostyka?.zglos(e,{...polecenie,kod})","numer=diagnostyka.zglos(e,{...polecenie,kod})",D],
  ["serwer.mjs",":numer?{numer}:{}",":numer?{numer,powod:e.message}:{}",D],
  ["serwer.mjs","      polecenie={typ:q.q?'genesis':typ,podtyp:q.q?.typ??q.typ}\n","",D],
  ["serwer.mjs","if(tekst.length>(req.url==='/v1/foto'?1400000:4096)) return res.writeHead(413).end()\n      }}catch{return res.destroy()}","if(tekst.length>(req.url==='/v1/foto'?1400000:4096)) return res.writeHead(413).end()\n      }}finally{}",D],
  ["serwer.mjs","      try{zadanie=JSON.parse(tekst)}catch{}\n","      zadanie=JSON.parse(tekst)\n",D],
  ["serwer.mjs","    diagnostyka?.zglos(e,{praca:'plik strony'})\n    if(res.headersSent)return res.destroy()\n","    if(res.headersSent)return res.destroy()\n",D],
  ["serwer.mjs","    if(res.headersSent)return res.destroy()\n    res.writeHead(500).end()\n","    res.writeHead(500).end()\n",D],
  // Gospodarz, nadzór, polecenie obsługi.
  ["hosting/gospodarz.mjs","null,{wylaczone,wieslaw,diagnostyka:bledy,sekretSzkicow:zalozKlucz(katalog)})","null,{wylaczone})",H],
  ["hosting/gospodarz.mjs","dziennikBledow=join(dirname(kopie),'diagnostyka')","dziennikBledow=join(kopie,'diagnostyka')",H],
  ["hosting/gospodarz.mjs","    await trwa\n    bledy.zrzut()\n","    await trwa\n",H],
  ["hosting/gospodarz.mjs","dziennik:()=>g.stan().nr,bledy:bledy.stan,","dziennik:()=>g.stan().nr,",H],
  ["hosting/nadzor.mjs","      if(!b.dziala)return 'dziennik błędów nie zapisuje: '+b.powod\n","",H],
  ["hosting/nadzor.mjs","return b.godzina>p.bledy?","return b.godzina>p.bledy*2?",H],
  ["hosting/start.mjs","  process.on('uncaughtExceptionMonitor',e=>usluga.diagnostyka.zglos(e,{praca:'proces'}))\n","",H],
  ["hosting/polecenie.mjs","  }catch{return {stan:'nie odpowiada'}}\n","  }finally{}\n",H],
  // Ta sama rzecz wysłana dwa razy po urwanym połączeniu, miejsce wydane dwa razy i punkty liczone od nowa.
  ["klub.mjs","wiadomosc.run(org,konto,stan.data,autor,q.klucz,tekst,watek)","wiadomosc.run(org,konto,stan.data,autor,q.klucz+Math.random(),tekst,watek)",N],
  ["bramka-fit.mjs","JSON.stringify([utc,metry,czas])","JSON.stringify([utc,metry,czas,wersja])",N],
  ["studio/karnety.mjs","        if(juz){wymagaj(juz.konto===konto&&juz.stanowisko===st.id,409);return {id}}\n","",N],
  ["platforma.mjs","wymagaj(pokryte&&z.lista.length<z.limit&&!z.lista.includes(k.id),409)","wymagaj(pokryte&&!z.lista.includes(k.id),409)",N],
  ["dziennik-aktywnosci.mjs","&&pola(stara)===pola({...w,zegarek:stara.zegarek}))return {id,nowy:false}","&&false)return {id,nowy:false}",N],
  // Niezapisany bieg na telefonie, kanał wydań i rejestr, który mówi Centrum, co uruchamiać.
  ["alpha/mobile/klucz.mjs","||!['zawodnik','trener'].includes(k.rola)","",S],
  ["alpha/mobile/klucz.mjs","plik?readFileSync(plik):doZamkniecia","readFileSync(plik)",S],
  ["alpha/mobile/szkic.mjs","if(wspolne(store)||!jakas(store))return null","if(!jakas(store))return null",S],
  ["alpha/mobile/szkic.mjs","doKiedy<=czas()||","",S],
  ["alpha/mobile/szkic.mjs","      if(wspolne(store))throw Error('Wspólne')\n","",S],
  ["alpha/mobile/szkic.mjs","&&zapamietany.kto===(api.kto?.()??null)","",S],
  ["alpha/mobile/szkic.mjs","    if(!bezSieci(e)){zapamietany=null;throw e}\n","",S],
  ["koordynacja/dopuszczenie.mjs","  if(w.blokady?.length)return nie('Otwarte blokady: '+w.blokady.join(', ')+'.')\n","",DP],
  ["koordynacja/dopuszczenie.mjs","z?.kto!=='Dyrektor'||","",DP],
  ["koordynacja/dopuszczenie.mjs","  if(w.stan!=='dopuszczone')return nie(","  if(false)return nie(",DP],
  ["alpha/mobile/serwer.mjs","'Cache-Control':pamiec","'Cache-Control':'no-store'",M],
  ["alpha/mobile/serwer.mjs","['/alpha/release','/alpha/numer'].includes(req.url)","req.url==='/alpha/release'",M],
  // Połączone telefony: jedno użycie, właściciel, odwołanie i zgadywanie.
  ["zywe/parowanie.mjs","    kody.delete(klucz)\n","",T],
  ["zywe/parowanie.mjs","||id!==undefined&&wpis.id!==id","",T],
  ["zywe/parowanie.mjs","if(nieudane.length>=PROB_NA_MINUTE)kody.clear()","",T],
  ["zywe/parowanie.mjs","if(ile!==urzadzenia.size)zapisz()","",T],
  ["zywe/parowanie.mjs","if(x&&x.do>teraz())return x","if(x)return x",T],
  ["zywe/parowanie.mjs","kiedy:u.od","kiedy:teraz()",T],
  ["zywe/parowanie.mjs","usun(u=>u.nr===nr)===1","usun(()=>true)>0",T],
  ["koordynacja/wydanie.mjs","&&w.odbior.kto!==w.integrator","",R],
  ["koordynacja/wydanie.mjs","w.wersja===dzialajace.version&&w.sekwencja===dzialajace.sequence","true",R],
  // Jeden raport naraz i pierwszeństwo zwykłych poleceń (XXIX-01), wiarygodność pliku FIT (F15, F16, F20).
  ["kolejka-raportow.mjs","    if(zajete||!czekaja.length)return\n","    if(!czekaja.length)return\n",'kolejka-raportow.test.mjs'],
  ["kolejka-raportow.mjs","    while(zwykle>0&&zegar()-od<ustepuje)await chwila()\n","",'kolejka-raportow.test.mjs'],
  ["kolejka-raportow.mjs","while(zwykle>0&&zegar()-od<ustepuje)","while(zwykle>0)",'kolejka-raportow.test.mjs'],
  ["kolejka-raportow.mjs","      if(czekaja.length>=miejsc)throw","      if(false)throw",'kolejka-raportow.test.mjs'],
  // Poza listą: sprawdzenie sesji przed wejściem do kolejki. Bez niego odmowa jest taka sama, tylko później.
  ["serwer.mjs","    finally{zwolnij();for(","    finally{for(",'kolejka-raportow.test.mjs'],
  ["lapy.mjs","const slad=cofniecia.length||luki.length?null:","const slad=",'fit-wiarygodnosc.test.mjs'],
  ["lapy.mjs","roznica>=JAKOSC.sladM&&roznica>=","roznica>=",'fit-wiarygodnosc.test.mjs'],
  ["lapy.mjs","l[l.length>>1]>JAKOSC.kadencja?","l.at(-1)>JAKOSC.kadencja?",'fit-wiarygodnosc.test.mjs'],
  ["przebieg.mjs","    for(const x of l)if(x.kad>JAKOSC.kadencja){delete x.kad;delete x.krok}\n","",'fit-wiarygodnosc.test.mjs'],
  // INDEPENDENT ONE: Wiesław jest opcjonalny, a ochrona działa bez niego.
  ["moduly.mjs","m.pomocnik&&wieslaw!==true?","m.pomocnik&&wieslaw===false&&false?","niezalezne-one.test.mjs"],
  ["moduly.mjs","m.pomocnik&&wieslaw!==true?","m.pomocnik&&!wieslaw?","niezalezne-one.test.mjs"],
  ["moduly.mjs","polityka=null,wieslaw=false}","polityka=null,wieslaw=true}","niezalezne-one.test.mjs"],
  ["serwer.mjs","||!czeslaw&&String(typ).startsWith('czeslaw')","","niezalezne-one.test.mjs"],
  ["serwer.mjs","  catch(e){diagnostyka?.zglos(e,{praca:'start Wiesława'})}\n","  catch(e){throw e}\n","niezalezne-one.test.mjs"],
  ["serwer.mjs","    try{if(czeslaw)return czeslaw.sprzataj()}catch(e){diagnostyka?.zglos(e,{praca:'pamięć Wiesława'})}","    if(czeslaw)return czeslaw.sprzataj()","niezalezne-one.test.mjs"],
  ["klub.mjs","    let sposobOsoby=()=>null\n","    let sposobOsoby=()=>null;wymagany('./czeslaw/silnik.mjs')\n","niezalezne-one.test.mjs"],
  ["klub.mjs","trener:{...ochronaOsoby,","trener:{","niezalezne-one.test.mjs"],
  ["ochrona/polecenia.mjs","wymagaj(k.rola==='zawodnik'&&!k.zablokowane,403)","wymagaj(!k.zablokowane,403)","niezalezne-one.test.mjs"],
  ["ochrona/polecenia.mjs","if(o&&o.dla===k.konto)","if(o)","niezalezne-one.test.mjs"],
  ["ochrona/polecenia.mjs","&&Object.hasOwn(POZIOMY,o.poziom)","","niezalezne-one.test.mjs"],
  ["ochrona/polecenia.mjs","Object.hasOwn(ZGLOSZENIA,q.poziom)","Object.hasOwn(POZIOMY,q.poziom)","niezalezne-one.test.mjs"],
  ["ochrona/polecenia.mjs","      czuwanie().zapisz(k.konto,q.poziom)\n","","niezalezne-one.test.mjs"],
  ["ochrona/polecenia.mjs","&&q.potwierdzam===true","","niezalezne-one.test.mjs"],
  ["ochrona/polecenia.mjs","      wymagaj(w!=='nieaktualne',409)\n","","niezalezne-one.test.mjs"],
  ["ochrona/polecenia.mjs","      wymagaj(w!=='zly-powod')\n","","niezalezne-one.test.mjs"],
  ["ochrona/polecenia.mjs","czuwanie().wyjasnij(k.konto,{nr:q.nr,","czuwanie().wyjasnij(k.konto,{nr:czuwanie().stan(k.konto)?.nr,","niezalezne-one.test.mjs"],
  ["ochrona/zgloszenia.mjs","  przerwij:'Mam inny","  dolegliwosc:'Mam inny","niezalezne-one.test.mjs"],
  ["ochrona/retencja.mjs","t30:teraz-30*DOBA","t30:teraz-31*DOBA","niezalezne-one.test.mjs"],
  ["ochrona/retencja.mjs","t60:teraz-60*DOBA","t60:teraz-59*DOBA","niezalezne-one.test.mjs"],
  ["ochrona/retencja.mjs","\"stan='czeka' AND utworzono<=:t1\"","\"stan='brak' AND utworzono<=:t1\"","niezalezne-one.test.mjs"],
  ["ochrona/retencja.mjs","return n+ochrona()","return n","niezalezne-one.test.mjs"],
  ["ochrona/retencja.mjs","if(teraz>=ostatnio&&teraz-ostatnio<60000)","if(teraz-ostatnio<60000)","niezalezne-one.test.mjs"],
  ["convergence/bez-internetu.html","tel:112","tel:","niezalezne-one.test.mjs"],
  // RC XXXVIII-01 i RC XXXIX: co po 30 dniach od zgłoszenia, świadek wpisów, zegar przestawiony o równe godziny.
  ["swiadek-wpisow.mjs","        const w0=znane.get(x.wersja)\n        if(w0){","        const w0=null\n        if(w0){","swiadek-wpisow.test.mjs"],
  ["swiadek-wpisow.mjs","else if(m.wersja){sporne++;pomin=true}","else if(m.wersja){sporne++}","swiadek-wpisow.test.mjs"],
  ["swiadek-wpisow.mjs","filter(k=>usuniete(k))","filter(()=>false)","swiadek-wpisow.test.mjs"],
  ["swiadek-wpisow.mjs","if(w0.stan==='jest'&&n.stan!=='jest')","if(false)","swiadek-wpisow.test.mjs"],
  ["swiadek-wpisow.mjs","        CREATE TEMP TRIGGER swiadek_${t}_u AFTER UPDATE ON main.${t} ${nowy} BEGIN SELECT one_swiadek_wpisu('${t}',NEW.rowid); END;\n","","swiadek-wpisow.test.mjs"],
  ["swiadek-wpisow.mjs","if(s?.ostatni===ostatni&&s.ile===ile&&s.odcisk===odcisk)continue","continue","swiadek-wpisow.test.mjs"],
  ["swiadek-wpisow.mjs","w.prepare('DELETE FROM wpisy WHERE kiedy<?').run(zegar()-PAMIEC_WPISOW*DOBA)","","swiadek-wpisow.test.mjs"],
  ["swiadek-wpisow.mjs","      if(!kolejka){kolejka=true;queueMicrotask(oproznij)}\n      return null","      return null","swiadek-wpisow.test.mjs"],
  ["klub.mjs","catch(e){try{wpisy?.zamknij()}catch{};wpisy=null;wrociloWpisow={blad:e}}","catch(e){throw e}","swiadek-wpisow.test.mjs"],
  ["convergence/dane-osobowe.mjs","  wymagaj(odswiezWpisy(swiadek,pliki.klub,konto),503,'Nie da się usunąć wpisów od świadka')\n","","swiadek-wpisow.test.mjs"],
  ["ochrona/straz.mjs","if(potwierdzany&&POZIOMY[r]==='blokada')zapas.zapamietajPowrot(osoba)","","niezalezne-one.test.mjs"],
  ["ochrona/straz.mjs","        if(potwierdzany)for(const konto of new Set","        if(false)for(const konto of new Set","niezalezne-one.test.mjs"],
  ["ochrona/straz.mjs","potwierdzany=poTerminie==='potwierdz'&&!!zapas","potwierdzany=!!zapas","niezalezne-one.test.mjs"],
  ["ochrona/straz.mjs","return powod!=='wracam'?'zly-powod':zapas.wrocil(osoba)?","return zapas.wrocil(osoba)?","niezalezne-one.test.mjs"],
  ["ten-sam-bieg.mjs","godziny>=1&&godziny<=3","godziny>=1&&godziny<=2","jeden-bieg.test.mjs"],
  ["analiza.mjs","&&!w.doWyjasnienia).map",").map","fit-calosc.test.mjs"],
  ["bramka-fit.mjs","      if(q.operacja==='dystans')delete nowy.doWyjasnienia\n","","fit-calosc.test.mjs"],
  ["bramka-fit.mjs","slad===undefined||zrodlo==='fit'&&slad===true","slad===undefined||slad===true","fit-calosc.test.mjs"],
]
samWzorce(lista.map(([plik,z])=>[new URL(plik,import.meta.url),z]))
// Świadomie poza listą, bo zepsuty kod zachowuje się tak samo:
// porównanie właściciela klucza w szkic.mjs (konto wchodzi też do nazwy i do sumy kontrolnej kopii, więc cudzy klucz niczego nie otwiera),
// wzory pól numer, blad, czas, wydanie i kod (przy zapisie powstają z kodu, a obcy wiersz odpada już na jednym innym polu).
const testy=['sprzet.test.mjs',SW,KP,SP,ZP,'ulica.test.mjs','heritage-most.test.mjs',D,H,N,S,M,R,'kolejka-raportow.test.mjs','fit-wiarygodnosc.test.mjs','niezalezne-one.test.mjs','swiadek-wpisow.test.mjs','jeden-bieg.test.mjs','fit-calosc.test.mjs'],adresTestu=n=>fileURLToPath(new URL(n,import.meta.url))
const [od,po]=/^\d+-\d+$/.test(process.argv[2]??'')?process.argv[2].split('-').map(Number):[1,Infinity],wybrane=lista.slice(od-1,po===Infinity?undefined:po)
for(const n of testy){const w=await przebieg([adresTestu(n)]);if(!w.czysty)throw Error('Test nie przechodzi na kodzie bez mutacji: '+n+' '+JSON.stringify(w.powod))}
let przezyly=0
for(const [i,[plik,z,na,najpierw]] of wybrane.entries()){
  const adres=new URL(plik,import.meta.url),oryginal=readFileSync(adres,'utf8')
  if(oryginal.split(z).length!==2)throw Error('Wzorzec mutacji niejednoznaczny: '+plik+' '+z.slice(0,60))
  const w=await usterka(adres,oryginal,oryginal.replace(z,()=>na),[najpierw,...testy.filter(x=>x!==najpierw)].map(n=>()=>przebieg([adresTestu(n)])))
  if(!w.wykryta)przezyly++
  console.log(od+i,w.opis,plik,z.slice(0,80).replace(/\n/g,' '))
}
console.log(przezyly?'Niewykryte mutacje: '+przezyly:'Wykryto wszystkie '+wybrane.length+(wybrane.length<lista.length?' z wybranych (całość: '+lista.length+')':''))
process.exitCode=przezyly?1:0
