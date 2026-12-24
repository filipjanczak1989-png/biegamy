import './bramka-mutacji.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {przebieg,sprawdz} from './genesis/przebieg.mjs'

// Celowe usterki w tym, co doszło po Feature Parity II: rozmowa pod treningiem, dziennik aktywności, wykonanie planu, warsztat trenera,
// forma, żywienie i styki między nimi. Testy muszą wykryć każdą. Czwarty element wskazuje plik testów uruchamiany najpierw.
const A='beta-odczucia.test.mjs',D='beta-dziennik.test.mjs',E='beta-plan-wykonanie.test.mjs',C='coach-pro.test.mjs',P='beta-jeden-plan.test.mjs',B='beta-prawda.test.mjs',W='wspolne-one.test.mjs',G='wspolne-granice.test.mjs',V='migracja-powrot.test.mjs',Z='convergence-zdrowie.test.mjs',U='convergence-usuwanie.test.mjs',F='forma-analiza.test.mjs',J='dziennik-jedzenia.test.mjs',S='samodzielny.test.mjs',K='komunikacja.test.mjs',Y='zawody.test.mjs'
const lista=[
  // Rozmowa pod treningiem: kto co widzi i czego nie da się zapisać.
  ["rozmowa-treningu.mjs","widoczna=!!z.odbiorca&&n?.dla===z.odbiorca","widoczna=!!n",A],
  ["rozmowa-treningu.mjs","if(!widoczna||z.ukryte)return","if(!widoczna)return",Z],
  ["rozmowa-treningu.mjs",".filter(w=>!trener||!!odbiorca&&w.odbiorca===odbiorca)","",D],
  ["rozmowa-treningu.mjs","const odbiorca=zakresy.treningi===true?p.odbiorcaOceny(s,konto):null","const odbiorca=p.odbiorcaOceny(s,konto)",A],
  ["rozmowa-treningu.mjs","wpisy:[...biegi,...inne.filter(w=>w.aktywna)]","wpisy:[...biegi,...inne]",D],
  ["rozmowa-treningu.mjs","      const z=strona(p,s),w=znajdz(z,q)\n      wymagaj(!przyOdcinkach(z,w),409)\n","      const z=strona(p,s),w=znajdz(z,q)\n",A],
  ["rozmowa-treningu.mjs","r=rozmowa(z,w)\n      wymagaj(!przyOdcinkach(z,w),409)\n","r=rozmowa(z,w)\n",G],
  ["rozmowa-treningu.mjs","      wymagaj(r.ocena,403)\n","",G],
  ["rozmowa-treningu.mjs","      wymagaj(znacznik(kl,n)===q.znacznik,409)\n","",A],
  ["rozmowa-treningu.mjs","wymagaj(jest.tekst===tekst&&jest.trener===z.k.konto,409)","wymagaj(true)",A],
  ["rozmowa-treningu.mjs","q.tekst.length<=500&&","",G],
  ["rozmowa-treningu.mjs","&&bezSterujacych(q.tekst)","",A],
  ["rozmowa-treningu.mjs","    if(nowy&&stary?.dlaTrenera)p.zmienionoOcene(s)\n","",G],
  ["rozmowa-treningu.mjs","nr<=? AND odczyt IS NULL","nr<=?",G],
  ["rozmowa-treningu.mjs","nowy.dlaTrenera?z.odbiorca:null","z.odbiorca",A],
  ["rozmowa-treningu.mjs","w.dostawca==='fit'&&w.trener===z.relacja&&jednostka","w.dostawca==='fit'&&jednostka",G],
  ["rozmowa-treningu.mjs","wymagaj(trener?typeof cel==='string':cel===undefined,403)","",A],
  ["rozmowa-treningu.mjs","aktualna:widoczna&&x.wersja===n?.wersja","aktualna:x.wersja===n?.wersja",G],
  ["rozmowa-treningu.mjs","odpowiedzi:odpowiedzi.all(...klucz(z,w)).map(({tekst,czas})=>({tekst,czas}))","odpowiedzi:[]",W],
  ["rozmowa-treningu.mjs",".filter(w=>!przyOdcinkach(z,w)&&rozmowa(z,w).znacznik).map(({dostawca",".filter(w=>!przyOdcinkach(z,w)).map(({dostawca",C],
  // Dziennik innych aktywności i rodzaj biegu.
  ["dziennik-aktywnosci.mjs","wymagaj(k.rola==='zawodnik'&&!k.zablokowane,403)","wymagaj(!k.zablokowane,403)",G],
  ["dziennik-aktywnosci.mjs","&&q.dzien<=dzis())",")",D],
  ["dziennik-aktywnosci.mjs","wymagaj((stara?.wersja??0)===wersja&&(!stara||stara.aktywna===1),409)","wymagaj(!stara||stara.aktywna===1,409)",D],
  ["dziennik-aktywnosci.mjs","wymagaj((stara?.wersja??0)===wersja&&(!stara||stara.aktywna===1),409)","wymagaj((stara?.wersja??0)===wersja,409)",G],
  ["dziennik-aktywnosci.mjs","if(jest)return {id:jest.id,nowy:false}\n","",D],
  ["dziennik-aktywnosci.mjs","AND stan='inna' AND brak IS NULL","AND stan='inna'",G],
  ["dziennik-aktywnosci.mjs","AND stan='inna' AND brak IS NULL","AND brak IS NULL",G],
  ["dziennik-aktywnosci.mjs",".filter(w=>!wziete.has(w.id))","",D],
  ["dziennik-aktywnosci.mjs","AKTYWNOSCI[q.rodzaj].metry===true&&","",D],
  ["dziennik-aktywnosci.mjs","wymagaj(p.wykonaj(s,'porownaj',{}).wpisy.some(w=>w.dostawca===q.dostawca&&w.id===q.id),404)","",D],
  ["dziennik-aktywnosci.mjs","wymagaj((byl?.rewizja??0)===q.wersja,409)","",D],
  ["dziennik-aktywnosci.mjs","wymagaj(w.wersja===q.wersja&&(w.aktywna===1)!==q.aktywna,409)","",G],
  ["dziennik-aktywnosci.mjs","Math.round(stara.czas/60)===q.minuty?stara.czas:q.minuty*60","false?stara.czas:q.minuty*60",G],
  ["dziennik-aktywnosci.mjs","stara?stara.odbiorca:p.odbiorcaOceny(s,k.konto)","p.odbiorcaOceny(s,k.konto)",G],
  ["dziennik-aktywnosci.mjs","w.metry??null,stara?.zegarek??w.zegarek??null,1,","w.metry??null,w.zegarek??null,1,",G],
  // Jeden plan.
  ["platforma.mjs","      wymagaj(!jedenPlan)\n","",P],
  ["platforma.mjs","...(siatka&&a.zgoda&&a.trener?siatka(","...(siatka&&a.trener?siatka(",G],
  ["platforma.mjs","const jedenPlan=zewnetrzna&&!probki","const jedenPlan=false",P],
  ["platforma.mjs","const trener=s.rola==='trener'?s.konto:rozmowa(id,cel)","const trener=s.konto",A],
  // Kalendarz: plan trenera, własny plan zawodnika, przesuwanie.
  ["terminy.mjs","if(plan[i]&&w.typ!=='Mobilność')continue","if(plan[i])continue",G],
  ["terminy.mjs","||x.typ==='Mobilność'&&w.typ==='Mobilność')",")",P],
  ["terminy.mjs","widoczne=aktywne.all(...klucz).filter(w=>!trener||odbiorca&&dla.get(w.wersja)===odbiorca)","widoczne=aktywne.all(...klucz)",E],
  ["terminy.mjs","wymagaj(Math.abs(Date.parse(q.data)-Date.parse(w.data))<=31*86400000)","",E],
  ["terminy.mjs","wymagaj(powtorka||!wykonany(q.id),409)","",E],
  ["terminy.mjs","return trener&&p.zakresyRaportu(s,konto).plan===true?JSON.stringify","return trener?JSON.stringify",G],
  ["terminy.mjs","AND trener<>konto AND trener<>? AND","AND trener<>? AND",E],
  ["terminy.mjs","    if(p.rozmowa(s,konto)===konto)return {wersja:0,plan:[],odwolane:[]}\n","",E],
  ["terminy.mjs","if(klucz?.[2]!==konto)for(","for(",E],
  ["terminy.mjs","&&!k.zablokowane&&p.rozmowa(s,k.konto)!==k.konto,403)","&&!k.zablokowane,403)",E],
  // Wykonanie planu.
  ["wykonanie.mjs","&&odleglosc(j.data,w.dzien)<=DNI_WYBORU)lacz(j,w,'wybór')",")lacz(j,w,'wybór')",G],
  ["wykonanie.mjs","wolneJ.filter(x=>x.data===w.dzien&&moze(x,w)).length===1)","true)",E],
  ["wykonanie.mjs",".filter(([,k])=>k.length===1)",".filter(([,k])=>k.length>=1)",E],
  ["wykonanie.mjs","if(pozabiegowa(j)||!j.metry||wiarygodneWykonanie(j.metry/1000,(w.metry??0)/1000))lacz","if(true)lacz",E],
  ["wykonanie.mjs","x.id===r.jednostka&&x.wersja===r.wersja","x.id===r.jednostka",E],
  ["wykonanie.mjs","&&!bezPlanu.has(para(w))","",G],
  ["wykonanie.mjs","j.data>=dzis?'zaplanowany':'brak danych'","j.data>=dzis?'zaplanowany':'niewykonany'",E],
  ["wykonanie.mjs","&&!zostawia(j,w)","",W],
  // Decyzje zawodnika i to, co z nich widzi trener.
  ["plan-zawodnika.mjs","const zPlanem=!z.trener||p.zakresyRaportu(s,z.konto).plan===true","const zPlanem=true",E],
  ["plan-zawodnika.mjs","filter(r=>r.stan!=='cofnij'&&(!z.trener||odbiorca&&r.odbiorca===odbiorca))","filter(r=>r.stan!=='cofnij')",G],
  ["plan-zawodnika.mjs",".filter(v=>!z.trener||!WLASNE(j)||v.odbiorca===terminy.odbiorcaPlanu(p,s,z.konto))","",E],
  ["plan-zawodnika.mjs","wymagaj((byla?.nr??0)===q.nr,409)","",E],
  ["plan-zawodnika.mjs","if(q.stan==='niewykonany')wymagaj(j.data<=dzis(),409)","",E],
  ["plan-zawodnika.mjs","          wymagaj(moze(j,w))\n","",E],
  ["plan-zawodnika.mjs","po.wykonanie?.dostawca===q.dostawca&&po.wykonanie.id===q.wpis:po.stan==='niewykonany'),409)","true:true),409)",G],
  ["plan-zawodnika.mjs","...(j?.stan==='niewykonany'?{niewykonany:true}:{}),","",W],
  ["plan-zawodnika.mjs","wykonanie:w&&!r.sekundy?","wykonanie:w?",W],
  // Serwer.
  ["serwer.mjs","          if(e.kod!==403)throw e\n          zapis=false\n","          throw e\n",B],
  ["serwer.mjs","if(zapis)try{portFit.prawo(sesja)}","if(false)try{portFit.prawo(sesja)}",B],
  ["serwer.mjs","wynik.realizacja=wiersze&&tozsamosc?uslugi.plan.realizacja(p,sesja,q.cel,wiersze):wiersze","wynik.realizacja=wiersze",W],
  ["serwer.mjs","if(uslugi.trener&&Object.hasOwn(uslugi.trener,typ)||['tydzienPlanu',","if(['tydzienPlanu',",G],
  ["serwer.mjs","||['tydzienPlanu','wlasnyTrening','decyzjaWlasna','przesunTrening','wykonanieTreningu','raportTreningow','zapiszAktywnosc',","||['zapiszAktywnosc',",G],
  // Polecenie podpięte bez decyzji o danych zdrowotnych.
  ["klub.mjs","trener:{...szkice.polecenia","trener:{poleceniePodpieteBezDecyzji:()=>({}),...szkice.polecenia",Z],
  // Warsztat trenera: szkice, zatwierdzanie, cofanie.
  ["warsztat.mjs","(w.data===teraz||zajete.some(dotkniety))","w.data===teraz",W],
  ["warsztat.mjs","!v.aktualna||dotkniety(x)||","!v.aktualna||x.data<dzis()||",W],
  ["warsztat.mjs","treningi!==true)return x=>x.data<=dzis()","treningi!==true)return x=>x.data<dzis()",W],
  ["warsztat.mjs","wymagaj(k.rola==='trener'&&!k.zablokowane,403)","wymagaj(!k.zablokowane,403)",C],
  ["warsztat.mjs","p.rozmowa(s,konto)===k.konto&&p.zakresyRaportu(s,konto).plan===true,403)","p.rozmowa(s,konto)===k.konto,403)",C],
  ["warsztat.mjs","wymagaj(liczba(q.wersja,1,1e9)&&w.wersja===q.wersja,409)","wymagaj(liczba(q.wersja,1,1e9),409)",C],
  ["warsztat.mjs","    wymagaj(!naDni.some(j=>kolizjaDnia(naDni,j)),409)\n","",C],
  ["warsztat.mjs","...(j.odcinki||procent===100?{}:","...(procent===100?{}:",C],
  ["warsztat.mjs","{wymagaj(byl.podpis===podpis,409);return","{return",C],
  ["warsztat.mjs","wymagaj(w.wersja===q.wersja&&w.jednostki.length,409)","wymagaj(w.jednostki.length,409)",G],
  ["warsztat.mjs","        wymagaj(przed===o.wersja,409)\n","",C],
  ["warsztat.mjs","        wymagaj(!u.twarde.length,409)\n","",C],
  ["warsztat.mjs","if(!v.aktualna||","if(",C],
  ["warsztat.mjs","        if(w.cofnieto)continue\n","",C],
  ["warsztat.mjs","try{klucz=kluczOsoby(p,s,k,w.konto)}catch(e){if(e.kod!==403)throw e;continue}","klucz=[k.org,w.konto,k.konto]",G],
  ["warsztat.mjs","try{kluczOsoby(p,s,k,w.konto);nazwa=p.nazwaPodopiecznego(s,w.konto)}","try{nazwa=p.nazwaPodopiecznego(s,w.konto)}",C],
  ["warsztat.mjs","return {nazwa:q.nazwa,zrodlo:'zawodnik',jednostki:l.map((w,i)=>({nr:i+1,","return {nazwa:q.nazwa,zrodlo:'zawodnik',jednostki:l.map((w,i)=>({nr:i+1,dla:q.cel,",C],
  // Zespół, notatki, grupy, bloki.
  ["zespol-trenera.mjs","if(!w.zakresy.plan||!w.zakresy.treningi){","if(!w.zakresy.plan){",C],
  ["zespol-trenera.mjs","      wymagaj((byl?.wersja??0)===q.wersja,409)\n","",C],
  ["zespol-trenera.mjs","        wymagaj(byl.wersja===q.wersja,409)\n","",C],
  ["zespol-trenera.mjs","    wymagaj(!inne.some(b=>b.od<=q.do&&b.do>=q.od),409)\n","",C],
  ["zespol-trenera.mjs","FROM notatki_trenera WHERE org=? AND konto=? AND trener=? ORDER","FROM notatki_trenera WHERE org=? AND konto=? AND trener<>'' AND ?<>'' ORDER",C],
  ["zespol-trenera.mjs","FROM bloki_planu WHERE org=? AND konto=? AND trener=? ORDER","FROM bloki_planu WHERE org=? AND konto=? AND ?<>'' ORDER",C],
  ["zespol-trenera.mjs","grupy.all(k.org,k.konto),pon=","db.prepare('SELECT konto,grupa FROM grupy_trenera').all(),pon=",G],
  // Forma, obciążenie, rekordy, regeneracja.
  ["forma.mjs","  if(braki.length)return wynik({stan:'braki'})\n","",F],
  ["forma.mjs","  return k===null||!(s>0)?null:Math.round(s/60*WAGI[k])","  return !(s>0)?null:Math.round(s/60*(WAGI[k]??1.5))",F],
  ["forma.mjs","if(dni(ostatni,doDnia)>CISZA)return wynik({stan:'cisza',ostatni})","",F],
  ["forma.mjs","w.metry>=m&&w.metry<=m*ZAPAS","w.metry>=m*.98&&w.metry<=m*ZAPAS",F],
  ["forma.mjs","dni(w.dzien,dzis)<=SWIEZY","true",F],
  ["analiza.mjs","byl.czas===q.czas&&byl.dzien===q.dzien)return {wersja:byl.wersja,ponowienie:true}\n      wymagaj((byl?.wersja??0)===q.wersja,409)\n","byl.czas===q.czas&&byl.dzien===q.dzien)return {wersja:byl.wersja,ponowienie:true}\n",F],
  ["analiza.mjs","pola.every(n=>byl[n]===q[n]))return {wersja:byl.wersja,ponowienie:true}\n      wymagaj((byl?.wersja??0)===q.wersja,409)\n","pola.every(n=>byl[n]===q[n]))return {wersja:byl.wersja,ponowienie:true}\n",F],
  ["analiza.mjs","wymagaj(k.rola==='zawodnik'&&!k.zablokowane,403)","wymagaj(!k.zablokowane,403)",F],
  ["analiza.mjs","const przed=trwa?[dodaj(pop,dni),popKoniec].sort()[0]:popKoniec","const przed=popKoniec",F],
  // Dziennik żywieniowy.
  ["dziennik-jedzenia.mjs","dzienZOpisem(k.org,konto,d,!t)","dzienZOpisem(k.org,konto,d,true)",J],
  ["dziennik-jedzenia.mjs","    mozna(q.data)\n","",J],
  ["dziennik-jedzenia.mjs","wymagaj(w&&w.data===q.data&&opis(w.tresc).wersja===q.wersja,409)","wymagaj(w&&w.data===q.data,409)",J],
  ["dziennik-jedzenia.mjs","      wymagaj(opis(w.tresc).wersja===q.wersja,409)\n      usunWiersz","      usunWiersz",J],
  ["dziennik-jedzenia.mjs","      usunEtykiete.run(k.org,k.konto,autorEtykiety(q.klucz))\n      return {usunieto:true}","      return {usunieto:true}",G],
  ["mikro.mjs","filter(n=>l.every(x=>x.mikro[n]!==undefined))","filter(n=>l.some(x=>x.mikro[n]!==undefined))",J],
  // Rodzaj biegu a odznaki.
  ["heritage/one.mjs","  const e=etykiety?.get(para)\n  if(e)return","  const e=null\n  if(e)return",E],
  ["heritage/one.mjs","if((dostawca==='fit'||etykiety)&&z.typTreningu===undefined)","if(dostawca==='fit'&&z.typTreningu===undefined)",G],
  // Dane o zdrowiu.
  ["convergence/zdrowie.mjs","  ocenaTreningu:q=>q?.feel===null&&q.comment===''?null:'odczucia',\n","  ocenaTreningu:()=>null,\n",A],
  ["convergence/zdrowie.mjs","  wpisPosilku:()=>'zywienie',\n","",Z],
  ["convergence/zdrowie.mjs","  zapiszRegeneracje:()=>'regeneracja',\n","",Z],
  ["convergence/tozsamosc.mjs","&&zdrowie.zapowiedziane(zakres)","",Z],
  ["convergence/mapa-danych.mjs","    {tabela:'odpowiedzi_treningu',gdzie:'konto=:k'},\n","",A],
  ["convergence/mapa-danych.mjs","    {tabela:'odczucia_treningu',gdzie:'konto=:k'},\n","",A],
  // Powrót do starej aplikacji.
  ["migracja/powrot.mjs"," AND id=a.id) AND aktywna=1 AND zegarek IS NULL"," AND id=a.id) AND zegarek IS NULL",V],
  ["migracja/powrot.mjs","    Object.assign(dec,tylkoWOne(czytaj,org,osoba))\n","",V],
  ["migracja/powrot.mjs","FROM warsztat_trenera WHERE org=? AND aktywny=1","FROM warsztat_trenera WHERE org=?",V],
  ["migracja/powrot.mjs","FROM rekordy_osobiste WHERE org=? AND czas IS NOT NULL","FROM rekordy_osobiste WHERE org=? AND czas IS NULL",V],
  ["migracja/biegi.mjs","isRunType(t)?t:'Wybieganie'","t",V],
  ["migracja/biegi.mjs","rodzajStary(nazwane.get(klucz)??x.typTreningu)","rodzajStary(x.typTreningu)",V],
  ["migracja/biegi.mjs","    if(t.nazwany)w.innyRodzaj.push(...rekordy.filter(s=>s.training_type!==wiersz.training_type).map(s=>s.id))\n","",V],
  // Plan bez trenera i cele startowe.
  ["samodzielny.mjs","return x=>x.data<dzis()||l.has(x.id+WLASNE)","return x=>x.data<dzis()",S],
  ["samodzielny.mjs","kolizje==='pomin'?jednostki.filter","false?jednostki.filter",S],
  ["samodzielny.mjs","if(byl){wymagaj(byl.podpis===podpis,409);return","if(byl){return",S],
  ["samodzielny.mjs","      wymagaj(T.wersja(klucz)===wersja,409)\n","",S],
  ["samodzielny.mjs","wymagaj(u.wstaw.length&&!u.twarde.length,409)","wymagaj(u.wstaw.length,409)",S],
  ["samodzielny.mjs","wymagaj(g.ok&&g.podpis===q.podpis,409)","wymagaj(g.ok,409)",S],
  ["samodzielny.mjs",".filter(w=>!z.trener||odbiorca&&w.odbiorca===odbiorca)","",S],
  ["samodzielny.mjs","wykonano:od>t?null:","wykonano:",S],
  ["samodzielny.mjs","wymagaj(!byl||byl.wersja===q.wersja,409)","",S],
  ["samodzielny.mjs","TRESC.every(n=>byl[n]===q[n]))return {wersja:byl.wersja,ponowienie:true}\n      wymagaj((byl?.wersja??0)===q.wersja,409)\n","TRESC.every(n=>byl[n]===q[n]))return {wersja:byl.wersja,ponowienie:true}\n",S],
  ["terminy.mjs","warsztat.dopisz(klucz,w,decyzja),null,odbiorca)","warsztat.dopisz(klucz,w,decyzja),null,null)",S],
  ["convergence/zdrowie.mjs","  zapiszPlan:q=>q?.bol===null?null:'odczucia',\n","",Z],
  ["convergence/zdrowie.mjs","  podgladPlanu:q=>q?.bol===null?null:'odczucia',\n","",Z],
  // Rozmowy, zdjęcia, ustawienia i nieaktywny telefon.
  ["heritage/znajomi.mjs","AND NOT EXISTS(SELECT 1 FROM hv_relacje b","AND EXISTS(SELECT 1 WHERE 1) OR EXISTS(SELECT 1 FROM hv_relacje b",K],
  ["heritage/znajomi.mjs"," AND json_extract(ja.dane,'$.widok') IN ('publiczny','znajomi')","",K],
  ["rozmowy.mjs","    wymagaj(st.watek===z.watek&&","    wymagaj(",K],
  ["rozmowy.mjs","wymagaj(byla.relacja===st.watek&&byla.tekst===tekst,409)","",K],
  ["rozmowy.mjs","wymagaj(w&&w.relacja===o.relacja&&w.autor===k.konto,404)","wymagaj(w&&w.relacja===o.relacja,404)",K],
  ["rozmowy.mjs","        wymagaj(!z||z.decyzja,423)\n","",K],
  ["rozmowy.mjs","zmienStan.run('wycofana','',k.org,w.nr)","zmienStan.run('wycofana',w.tekst,k.org,w.nr)",K],
  ["rozmowy.mjs","    wymagaj(![w.autor,w.adresat].includes(u.konto),403)\n","",K],
  ["rozmowy.mjs","wymagaj(u&&!u.tylkoFoto,403)","wymagaj(u,403)",K],
  ["rozmowy.mjs","        wymagaj(z.autor===k.konto,403)\n","",K],
  ["rozmowy.mjs","if(b)wymagaj(b.skrot===skrot&&b.watek===st.watek,409)","",K],
  ["ustawienia-powiadomien.mjs","dozwolone.includes(x)&&!STALE.includes(x)","dozwolone.includes(x)",K],
  ["ustawienia-powiadomien.mjs","z.nowa&&!w.has(kategoria(z.typ))","z.nowa",K],
  ["push.mjs","!u.port&&","",K],
  ["push.mjs","      wymagaj(port,503)\n","",K],
  ["push.mjs","!port||wyciszona(org,konto,rodzaj)","!port",K],
  ["push.mjs","        db.prepare('DELETE FROM urzadzenia_push WHERE skrot=?').run(skrot)\n","        db.prepare('UPDATE urzadzenia_push SET skrot=id WHERE skrot=?').run(skrot)\n",K],
  ["serwer.mjs","if(uslugi.telefon)pliki.set('/powiadomienia-sw.js'","if(true)pliki.set('/powiadomienia-sw.js'",K],
  ["convergence/mapa-danych.mjs","tekst,czas,odczyt,stan',usun:'autor=:k OR adresat=:k'","tekst,czas,odczyt,stan',usun:'autor=:k'",U],
  // Zawody, wyniki i statystyki.
  ["zawody.mjs","wymagaj(k.rola==='trener'&&!k.zablokowane,403)","wymagaj(!k.zablokowane,403)",Y],
  ["zawody.mjs","w.zawody&&w.odbiorca===odbiorca)","w.zawody)",Y],
  ["zawody.mjs","&&!moje.some(w=>w.zawody===q.zawody)","",Y],
  ["zawody.mjs","z.stan==='ogłoszone'&&z.dzien>=dzis()&&","z.dzien>=dzis()&&",Y],
  ["zawody.mjs","      wymagaj(!PO_STARCIE.includes(q.stan)||byl.dzien<=dzis(),409)\n","",Y],
  ["zawody.mjs","      wymagaj(q.wynik===null||tempoOk(byl.metry,q.wynik))\n","",Y],
  ["zawody.mjs","a!==b&&a.metry===b.metry&&","",Y],
  ["zawody.mjs","pierwszy&&pierwszy<=start?","pierwszy?",Y],
  ["zawody.mjs","      if(b<pierwszy)return null\n","",Y],
  ["zawody.mjs","d.oficjalny>0&&","",Y],
  ["zawody.mjs","u.protocol==='https:'&&","",Y],
  ["analiza.mjs","w.stan==='ukończony'&&w.wynik","w.wynik||w.stan==='DNF'",Y],
  ["analiza.mjs","v.metry>=Math.floor(m)&&","",Y],
  ["samodzielny.mjs","!z.trener||odbiorca&&w.odbiorca===odbiorca","true",Y]
]
// Świadomie poza listą, bo zepsuty kod zachowuje się tak samo. To drugi zamek za innym albo warunek, którego nic dziś nie spełnia:
// - autor i okres zgody przy odpowiedziach trenera (treningu z innej współpracy trener i tak nie dostaje),
// - stan „odwołano” przy rozmowie pod odcinkami (plik wskazuje wersję, a odwołanie jest nową wersją),
// - pole `zablokowane` (kontekst One go nie zwraca, konto zawieszone traci sesję),
// - wersja jednostki przy zapisie decyzji i rola przy tej samej operacji (powtarzają odmowę projekcji i strony dziennika),
// - relacja z trenerem w terminy.wlasne, okresPlanu i kluczOsoby (wcześniej odmawia zakres zgody),
// - zgoda na plan przy liście odbiorców szkicu (lista osób trenera już ją uwzględnia) i grupa wpisu przy jednostce innej niż bieg,
// - zakres „żywienie” w dziennik-jedzenia.mjs (wcześniej odmawia bramka Genesis).
const testy=[A,D,E,C,P,B,W,G,V,Z,U,F,J,S,K,Y],adresTestu=n=>fileURLToPath(new URL(n,import.meta.url))
const [od,po]=/^\d+-\d+$/.test(process.argv[2]??'')?process.argv[2].split('-').map(Number):[1,Infinity],wybrane=lista.slice(od-1,po===Infinity?undefined:po)
for(const n of testy)if(!(await przebieg([adresTestu(n)])).czysty)throw Error('Test nie przechodzi na kodzie bez mutacji: '+n)
let przezyly=0
for(const [i,[plik,z,na,najpierw]] of wybrane.entries()){
  const adres=new URL(plik,import.meta.url),oryginal=readFileSync(adres,'utf8')
  if(oryginal.split(z).length!==2)throw Error('Wzorzec mutacji niejednoznaczny: '+plik+' '+z.slice(0,60))
  writeFileSync(adres,oryginal.replace(z,()=>na))
  let w
  try{w=await sprawdz([najpierw,...testy.filter(x=>x!==najpierw)].map(n=>()=>przebieg([adresTestu(n)])))}
  finally{writeFileSync(adres,oryginal)}
  if(!w.wykryta)przezyly++
  console.log(od+i,w.opis,plik,z.slice(0,80).replace(/\n/g,' '))
}
console.log(przezyly?'Niewykryte mutacje: '+przezyly:'Wykryto wszystkie '+wybrane.length+(wybrane.length<lista.length?' z wybranych (całość: '+lista.length+')':''))
process.exitCode=przezyly?1:0
