import '../bramka-mutacji.mjs'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {przebieg,usterka} from '../genesis/przebieg.mjs'
import {samWzorce} from '../wzorce-usterek.mjs'

// Mutacje zasady „ten sam trening” i wszystkiego, co z niej korzysta: dziennika, pytań do zawodnika, licznika akcji, powrotu i opisu migawki.
// Element: plik, wzorzec, zamiana, plik testów, wzór nazwy testu uruchamianego najpierw. Mutacja przeżywa dopiero po wszystkich plikach testów.
// Wymaga Postgresa: node one/migracja/mutacje-kilometrow.mjs [od-do]
const S='ten-sam-bieg.test.mjs',D='rc3-dziennik.test.mjs',R='rc3-kilometry.test.mjs',L='migracja-licznik.test.mjs',P='migracja-powrot.test.mjs',O='migracja-one.test.mjs',B='bramka-fit.test.mjs',A='migracja-audyt.test.mjs',G='migracja-godziny.test.mjs'
const zasada='../ten-sam-bieg.mjs',bramka='../bramka-fit.mjs',pytania='../convergence/powtorzenia.mjs',dawne='../convergence/dawne.mjs'
const lista=[
  // Zasada: co jest pewne, o co pytamy, czego nie łączymy.
  [zasada,"Math.abs(a.utc-b.utc)<=2*MIN||","",S],
  [zasada,"return x==='urzadzenie'&&y==='urzadzenie'&&","return ",S],
  [zasada,"&&zgodnaGodzina(a,b)","",S],
  [zasada,"&&zgodnaGodzina(b,a)","",S],
  [zasada,"czasMiejscowy(b.utc,b.strefa)===czasMiejscowy(b.utc,WARSZAWA)","b.strefa===WARSZAWA",S],
  [zasada,"&&tenSamDystans(a,b)&&krotszy>0","&&krotszy>0",S],
  [zasada,"&&wspolne>=krotszy/2","",S],
  [zasada,"&&Math.abs(a.utc-b.utc)<=Math.max(10*MIN,Math.min(dluzszy,2*krotszy)/10)","",S],
  [zasada,"Math.min(dluzszy,2*krotszy)/10","dluzszy/10",S],
  [zasada,"if(!podobnyDystans(a,b)||jaki(a)!==jaki(b))return 'inny'","if(!podobnyDystans(a,b))return 'inny'",S],
  [zasada,"if(!podobnyDystans(a,b)||jaki(a)!==jaki(b))return 'inny'","if(jaki(a)!==jaki(b))return 'inny'",S],
  [zasada,"!!a.bezStrefy!==!!b.bezStrefy?","false?",S],
  [zasada,"!!a.bezStrefy!==!!b.bezStrefy?","a.bezStrefy||b.bezStrefy?",S],
  [zasada,"some(d=>drugi.has(d))?'moze':'inny'","some(d=>drugi.has(d))?'ten sam':'inny'",S],
  [zasada,"some(d=>drugi.has(d))?'moze':'inny'","some(d=>drugi.has(d))?'inny':'inny'",S],
  [zasada,"if(x!==y&&podobnyDystans(a,b)&&","if(podobnyDystans(a,b)&&",S],
  [zasada,"-Math.min(koniec(a),koniec(b))<=H)","-Math.min(koniec(a),koniec(b))<=4*H)",S],
  [zasada,"if(przestawionyZegar(a,b))return 'moze'","",S],
  [zasada,"if(przestawionyZegar(a,b))return 'moze'","if(przestawionyZegar(a,b))return 'ten sam'",S],
  [zasada,"dalej=roznica>3*H+2*MIN","dalej=false",S],
  [zasada,"roznica<=14*H&&a.bezStrefy!==false&&b.bezStrefy!==false?[a,b].map(odDomu).find(h=>Math.abs(roznica-h*H)<=2*MIN)??0:0","0",S],
  [zasada,"&&a.bezStrefy!==false&&b.bezStrefy!==false","",S],
  [zasada,"!(a.dostawca==='telefon'&&b.dostawca==='telefon')&&","",S],
  [zasada,"Math.abs(roznica-godziny*H)<=2*MIN","true",S],
  [zasada,"&&tenSamDystans(a,b)&&zgodnyCzas(a,b,10,.01)","&&zgodnyCzas(a,b,10,.01)",S],
  [zasada,"&&zgodnyCzas(a,b,10,.01)","",S],
  [zasada,"&&jaki(a)===jaki(b)&&(dalej","&&(dalej",S],
  [bramka,"...(zegar?{zegar}:{})","",D],
  [zasada,"Math.min(zapas,2*MIN)","0",S],
  [zasada,"start(w)==='podany'?zapas:","",S],
  [zasada,"dni(b,H)","dni(b)",S],
  [zasada,"[...dni(a,H)]","[...dni(a)]",S],
  [zasada,"t=Math.min(t+DOBA/2,do_)","t=do_",S],
  [zasada,"for(const strefa of [w.strefa??WARSZAWA,WARSZAWA])","for(const strefa of [WARSZAWA])",S],
  [zasada,"for(const strefa of [w.strefa??WARSZAWA,WARSZAWA])","for(const strefa of [w.strefa??WARSZAWA])",S],
  [zasada,"w.start??(","(",S],
  [zasada,"w.dostawca==='biegamy'&&w.zrodlo==='recznie'?'dzien':","",S],
  [zasada,"zgodnyCzas(a,b,120,.1))||podobnyDystans(a,b)&&","true)||podobnyDystans(a,b)&&",S],
  [zasada,"zgodnyCzas(a,b,120,.2):Math","true:Math",S],
  [zasada,"Math.min(a.metry,b.metry)>=30000||","",S],
  [zasada,"!tenSamDystans(a,b)||Math","Math",S],
  [zasada,"start(w)==='dzien'||!!w.bezStrefy","start(w)==='dzien'",S],
  // Dziennik: podobny wpis to pytanie, odpowiedź zostaje przy treningu.
  [bramka,"kolizje.length&&osobny!==true","false",D],
  [bramka,"pokrycie(w,x)&&!osobne(w,x)&&!osobne(x,w)).map(opisPodobnego(w))","pokrycie(w,x)&&!osobne(x,w)).map(opisPodobnego(w))",D],
  [bramka,"kolizje:[...uznaneZaOsobne(w),...kolizje]","kolizje",D],
  [bramka,"Number.isSafeInteger(q.wersja)&&[undefined,true].includes(osobny))","Number.isSafeInteger(q.wersja))",D],
  [bramka,"(osobny===undefined||osobny===true&&q.operacja==='przywroc')","true",D],
  [bramka,"Object.assign(nowy,osobnyTrening(m,nowy,osobny))","void 0",D],
  [bramka,"[w,x].every(y=>start(y)!=='dzien')&&","",D],
  [bramka,"      if(kolizje.length>1)wybor={...wybor,kolizje:kolizje.map(opisWpisu)}\n","",D],
  [bramka,"wybor?.dostawca===x.dostawca&&wybor.wpis===x.id","wybor?.dostawca===x.dostawca",D],
  [bramka,"        if(znany)w.start=znany\n","",D],
  [bramka,"    return transakcja(p,s,(k,m)=>{\n      wymagaj(wersja===m.wersja,409)\n","    return transakcja(p,s,(k,m)=>{\n",R,'odpowiedź przyjmuje'],
  [bramka,"if(w.aktywny===(typ==='wycofaj'))zapisz","if(typ==='wycofaj'&&w.aktywny)zapisz",R,'schowany w One'],
  ['../serwer.mjs',"JSON.stringify(e.kolizje?{kolizje:e.kolizje}:numer?{numer}:{})","'{}'",D],
  // Pytania: komplet, świeżość, tylko własne, odwracalne.
  [pytania,"      wymagaj(w,409,'To pytanie jest już nieaktualne.')\n","      if(!w)continue\n",R,'odpowiedź przyjmuje'],
  [pytania,"!byly.has(o.nr)&&","",R,'odpowiedź przyjmuje'],
  [pytania,"licza.size===o.licza.length&&","",R,'odpowiedź przyjmuje'],
  [pytania,"o.licza.every(x=>zapisy.some(z=>glowny(z)===x))&&","",R,'odpowiedź przyjmuje'],
  [pytania,"&&(licza.size||zapisy.some(z=>jest(z)===false))","",R,'odpowiedź przyjmuje'],
  [pytania,"      wymagaj(zapisy.every(z=>!z.stoi||licza.has(glowny(z))===(jest(z)===true)),409,'O biegu połączonym z planem decyduje jego przypisanie do planu.')\n","",R,'połączony z planem'],
  [pytania,"if(!z.stoi)(liczy?","(liczy?",R,'połączony z planem'],
  [pytania,"(liczy?przywroc:wycofaj).push","if(!liczy)wycofaj.push",R,'schowany w One'],
  [pytania,"liczy?z.dawny??{}:{powod:'juz-w-one'}","liczy?{}:{powod:'juz-w-one'}",R,'schowany w One'],
  [pytania,"JSON.stringify({...dane,powod,duplikat,brawa,reakcje,bieg})","JSON.stringify({bieg,...dane,powod,duplikat,brawa,reakcje})",R,'pytanie żyje'],
  [pytania,"some(liczy=>!liczy)","every(liczy=>!liczy)",R,'próba losowa'],
  [pytania,"some(nr=>x.has(nr))}","some(nr=>false)}",R,'dwa treningi dziennie'],
  [pytania,"  for(const nr of stare.values())db.prepare('DELETE FROM dawne_pytania WHERE nr=?').run(nr)\n","",R,'pytanie żyje'],
  [pytania,"    if(stare.delete(tresc))continue\n","",R,'pytanie żyje'],
  [pytania,"    rodzic.set(korzen(glowny(p[0])),korzen(glowny(p[1])))\n","",R,'dwa równe biegi'],
  [pytania,"x.start==='dzien'&&wyrazne(x,z))","x.start==='dzien')",R,'pary'],
  [pytania,"...(teraz===false?{ukryty:true}:{})","",R,'schowany w One'],
  [dawne,"      wymagaj(sql.osoba.get(k.org,k.konto).stan==='gotowe',409,'Najpierw zdecyduj, czy trener ma widzieć Twoje treningi.')\n","",R,'odpowiedź przyjmuje'],
  // Wspólna lista biegów dla licznika i powrotu.
  ['biegi.mjs',"zZegarka===numer?undefined:zZegarka","undefined",L],
  ['biegi.mjs',"wlasny:stary===undefined?stare.get(numer):undefined","wlasny:undefined",R,'kolejność'],
  ['biegi.mjs',"wlasne.has(l.id)||","",R,'próba losowa'],
  ['biegi.mjs',"t.odpada=!t.x.aktywny&&","t.odpada=",R,'przywrócony później'],
  ['biegi.mjs',"const relacja=(t,z)=>t.wersje.reduce(","const relacja=(t,z)=>t.wersje.slice(-1).reduce(",L],
  ['biegi.mjs',"!z.wzial&&!z.odpada&&!z.wDzienniku","!z.odpada&&!z.wDzienniku",R,'pary'],
  ['biegi.mjs',"z.l.id!==t.stary&&!pytano(t,z))","z.l.id!==t.stary)",R,'próba losowa'],
  ['biegi.mjs',".sort((a,b)=>b.x.aktywny-a.x.aktywny)","",R,'pary'],
  ['biegi.mjs',"if(relacja(t,z)==='ten sam')polacz(t,z)","if(false)polacz(t,z)",R,'audyt K1'],
  ['biegi.mjs',"{z.wzial=true;znany(z);w.ukryte.push(z.l.id)}","{}",R,'pary'],
  ['biegi.mjs',"{z.wzial=true;znany(z);w.ukryte.push(z.l.id)}","{z.wzial=true;znany(z)}",R,'pary'],
  ['biegi.mjs',"z.odpada&&pytano(t,z)&&poszlaka(t,z)","z.odpada&&poszlaka(t,z)",R,'pary'],
  ['biegi.mjs',"z.odpada&&pytano(t,z)&&poszlaka(t,z)","z.odpada&&pytano(t,z)",R,'pary'],
  ['biegi.mjs',"(!przydzial.has(t)||przydziel(przydzial.get(t),byly))","!przydzial.has(t)",R,'pary'],
  ['biegi.mjs',"new Set(samotne.filter(t=>t.polaczone))","new Set()",R,'pary'],
  ['biegi.mjs',"/z.metry+Math.min(","/z.metry+0*Math.min(",R,'pary'],
  ['biegi.mjs',"{znany(z);if(!zajete.has(z.l.id))w.ukryte.push(z.l.id)}","znany(z)",R,'schowany w One|pary'],
  ['biegi.mjs',"&&relacja(t,z)==='moze')zapytaj(t,z)","&&false)zapytaj(t,z)",R,'audyt K3'],
  ['biegi.mjs',"if(z.watpliwy)t.poczeka=true;else zapytaj(t,z)","if(false)zapytaj(t,z)",R,'strefy'],
  ['biegi.mjs',"if(z.watpliwy)t.poczeka=true;else zapytaj(t,z)","zapytaj(t,z)",R,'sąsiedni dzień'],
  ['biegi.mjs',"if(z.watpliwy)t.poczeka=true;else zapytaj(t,z)","if(!z.watpliwy)zapytaj(t,z)",R,'sąsiedni dzień'],
  ['biegi.mjs',"...poOdpowiedzi(t)]","]",R,'sąsiedni dzień'],
  ['biegi.mjs',"(!t.polaczone||blizniaki.has(t))","!t.polaczone",R,'bliźniaki'],
  ['biegi.mjs',"    for(const b of blizniaki.get(t)??[])b.poczeka=true\n","",R,'bliźniaki'],
  ['biegi.mjs',"z.wDzienniku&&(z.pytany||t.pytany)&&","z.wDzienniku&&",R,'sąsiedni dzień'],
  ['biegi.mjs',"relacja(t,z)==='moze'&&wyrazne(t.x,z))zapytaj(t,z)","false)zapytaj(t,z)",R,'pary'],
  ['biegi.mjs',"relacja(t,z)==='moze'&&wyrazne(t.x,z))zapytaj(t,z)","relacja(t,z)==='moze')zapytaj(t,z)",R,'pary'],
  ['biegi.mjs',"ma=!x.aktywny?SCHOWANY:","ma=",R,'kolejność'],
  ['biegi.mjs',"t.polaczone?POWTORZENIE:t.watpliwy","t.watpliwy",R,'kolejność'],
  ['biegi.mjs',"t.watpliwy?DO_DECYZJI:null","null",R,'kolejność'],
  ['biegi.mjs',"jest!==PO_AKCJI:NASZE.includes(jest)","jest!==PO_AKCJI:false",R,'kolejność'],
  ['biegi.mjs',"&&wlasny.duration===null&&wiersz.duration)","&&false)",R,'uzupełnia czas'],
  ['przeklad.mjs',"pyta.has(l.id)||kopia.has(l.id)?","pyta.has(l.id)?",R,'RC1-DUP'],
  ['przeklad.mjs',"for(const obce of [false,true])szukaj","for(const obce of [false])szukaj",A,'trzy źródła'],
  ['biegi.mjs',"w.ukryte.filter(id=>odp.odpada(kontoOsoby.get(stare.get(id).athlete_id),['stary/'+id]))","[...w.ukryte]",A,'plik licznika'],
  ['licznik.mjs',"if(powtorzenia==='wylacz')for","for",A,'plik licznika'],
  ['../convergence/powtorzenia.mjs',"||g.every(x=>x===z||kopia(x))","",A,'trzy źródła'],
  ['przeklad.mjs',"&&!kopia.has(z.l.id)&&liczony(z))szukaj(z,true)","&&false)szukaj(z,true)",A,'wpis z ręki i ten sam'],
  ['przeklad.mjs',"&&Math.abs(x.czas-z.czas)<=2","",R,'RC1-DUP'],
  ['biegi.mjs',"if(t.watpliwy)w.podobne.push(wiersz)","if(t.watpliwy)w.nowe.push(wiersz)",R,'audyt K3'],
  ['biegi.mjs',".filter(id=>!przejete.has(id))","",R,'schowany w One'],
  ['biegi.mjs',"if(!tenSamDystans(x,{metry:suma}))w.innaSuma","if(false)w.innaSuma",R,'pary'],
  ['biegi.mjs',"if(!tenSamDystans(x,{metry:suma}))w.innaSuma","w.innaSuma",R,'ultra'],
  ['biegi.mjs',"    if(t.zeSlowa&&!tenSamDystans(x,{metry:suma})){zmiana(true);continue}\n","",R,'ultra'],
  ['biegi.mjs',"Math.abs(v.metry-1000*s.distance_km)<=10","km(v.metry)===Number(s.distance_km)",R,'pary'],
  ['biegi.mjs',"+DOBA).toISOString().slice(0,10)<dzis","+3*DOBA).toISOString().slice(0,10)<dzis",L],
  ['biegi.mjs',"&&a.testowa!==true&&ostateczna(a,dzis)","&&ostateczna(a,dzis)",R,'próba losowa'],
  ['przeklad.mjs',"pyta.has(l.id)||kopia.has(l.id)?'pytanie':'bieg'","'bieg'",R,'dwa treningi dziennie'],
  ['przeklad.mjs',"(wybor?wybor==='miejscowa':!niepewny)","(wybor?wybor==='miejscowa':true)",G],
  ['przeklad.mjs',"innyDzien&&!dowod&&!wybor","innyDzien&&!wybor",G],
  ['przeklad.mjs',"innyDzien&&!dowod&&!wybor","!dowod&&!wybor",G],
  ['przeklad.mjs',"...(niepewny&&ustalony===undefined?","...(false?",G],
  ['przeklad.mjs',"(wybor?wybor==='miejscowa':!niepewny)","!niepewny",G],
  ['przeklad.mjs',"bezStrefy:przesuniete&&zapisano<godz.granica+DOBA","bezStrefy:false",R,'próba losowa'],
  // Licznik akcji i powrót: raz, bez zmiany historii i bez pośpiechu.
  ['licznik.mjs',"  if(ostateczna(a,dzis))throw","  if(false)throw",L],
  ['licznik.mjs',"nowe=wAkcji.filter(x=>!zamkniete(x.logged_at).length)","nowe=wAkcji",R,'zakończonej akcji'],
  ['licznik.mjs',"zmiany=wOkresie.filter(z=>!zamkniete(z.kiedy).length)","zmiany=wOkresie",R,'zakończonej akcji'],
  ['licznik.mjs',"x.external_source==='one'?{...x,duration:null,pace:null}:x","x",R,'uzupełnia czas'],
  ['licznik.mjs',"z.wlasny?{...z,pola:{distance_km:z.pola.distance_km}}:z","z",L],
  ['licznik.mjs',"!zadane.has(p.konto+' '+p.one.klucz)||","",R,'dwa równe biegi'],
  ['licznik.mjs',"aktywna=1 AND zegarek IS NULL AND metry>0","aktywna=1 AND metry>0",L],
  ['licznik.mjs',"aktywna=1 AND zegarek IS NULL AND metry>0","zegarek IS NULL AND metry>0",L],
  ['licznik.mjs',"&&liczySie(x.rodzaj,x.dzien+'T12:00:00Z')","",L],
  ['powrot.mjs',"poAkcji(x)?{...x,external_type:PO_AKCJI}:x","x",R,'zakończonej akcji'],
  ['powrot.mjs',"{...x,external_type:DO_DECYZJI}","x",R,'powrót: niepewny'],
  ['powrot.mjs',"t.zmiany.filter(z=>!zamkniete(z.kiedy).length),...t.czasy","t.zmiany,...t.czasy",R,'zakończonej akcji'],
  ['powrot.mjs',",...t.czasy)",")",R,'uzupełnia czas'],
  ['powrot.mjs',"...(t==='training_logs'?[swieze]:[])","",R,'kolejność'],
  ['powrot.mjs'," and substr(s.id::text, 15, 1) <> '8'","",R,'kolejność'],
  // Wynik zakończonej akcji i opis migawki.
  ['wczytaj.mjs',"a.do&&ostateczna({koniec:a.do},a.naDzien)","false",R,'zakończonej akcji'],
  ['rozliczenie.mjs',"sprawdz(swiadomie(a,b)||swiadomie(b,a)||zapytano(k,klucz(a),klucz(b))","sprawdz(true||zapytano(k,klucz(a),klucz(b))",O],
  ['rozliczenie.mjs',"p.stan==='czeka'&&p.klucze.has('stary/'+l.id)","true",R,'nie wierzy na słowo'],
  ['rozliczenie.mjs',"p.powtorzenia.has('stary/'+l.id)","true",R,'nie wierzy na słowo'],
  // Raz ustalona godzina dawnego biegu.
  ['przeklad.mjs',"zegarek&&[zapis,miejscowa].includes(ustalony)?ustalony:","",R,'godzina dawnego biegu'],
  ['przeklad.mjs',"[zapis,miejscowa].includes(ustalony)","ustalony!==undefined",R,'godzina dawnego biegu'],
  ['przeklad.mjs',"[zapis,miejscowa].includes(ustalony)","ustalony===miejscowa",R,'godzina dawnego biegu'],
  ['wczytaj.mjs',"starty:ustaloneStarty((_,q,...a)=>db.prepare(q).all(...a),org),","",R,'godzina dawnego biegu'],
  ['biegi.mjs',"zapisStary(l,godz,starty)","zapisStary(l,godz)",R,'godzina dawnego biegu'],
  [dawne,"...(dane.do<dzis&&dane.naDzien<=dane.do?{poKoncu:true}:{}),","",R,'audyt H1'],
  [dawne,"dane.do<dzis&&dane.naDzien<=dane.do?","dane.do<dzis?",R,'audyt H1'],
  ['../heritage/wspolny.mjs',"el(opis,'p','Stan z '+a.naDzien+' · '","el(opis,'p',(a.naZywo?'Stan z '+a.naDzien:'Zestawienie organizatora')+' · '",R,'audyt H1'],
  ['../convergence/mapa-danych.mjs',"map(({klucze,stoi,dawny,...z})=>","map(({klucze,stoi,...z})=>",R,'nie wierzy na słowo']
]
samWzorce(lista.map(([plik,z])=>[new URL(plik,import.meta.url),z]))
// Poza listą, bo druga kontrola daje tę samą odmowę: cudze pytanie po numerze (wpisu z tego pytania osoba nie ma w swojej historii).
if(!(await import('../supabase-test/postgres.mjs')).jestPostgres)
  throw Error('Brak PostgreSQL dla prób migracji. Przerwano przed uruchomieniem testów i zapisem plików.')
const testy=[S,D,B,R,L,P,O,A],adresTestu=n=>fileURLToPath(new URL('../'+n,import.meta.url))
const [od,po]=/^\d+-\d+$/.test(process.argv[2]??'')?process.argv[2].split('-').map(Number):[1,Infinity],wybrane=lista.slice(od-1,po===Infinity?undefined:po)
// Najdłuższy plik to kilkadziesiąt prób z Postgresem, na zajętym komputerze ponad trzy minuty. Przekroczenie limitu dalej jest błędem, a nie wynikiem.
const CALY={limit:600000}
for(const n of testy){const w=await przebieg([adresTestu(n)],CALY);if(!w.czysty)throw Error('Test nie przechodzi na kodzie bez mutacji: '+n+' '+JSON.stringify(w.powod))}
let przezyly=0
for(const [i,[plik,z,na,najpierw,wzor]] of wybrane.entries()){
  const adres=new URL(plik,import.meta.url),oryginal=readFileSync(adres,'utf8')
  if(oryginal.split(z).length!==2)throw Error('Wzorzec mutacji niejednoznaczny: '+plik+' '+z.slice(0,60))
  const w=await usterka(adres,oryginal,oryginal.replace(z,()=>na),[...(wzor?[()=>przebieg([adresTestu(najpierw)],{wzor})]:[]),...[najpierw,...testy.filter(x=>x!==najpierw)].map(n=>()=>przebieg([adresTestu(n)],CALY))])
  if(!w.wykryta)przezyly++
  console.log(od+i,w.opis,plik,z.slice(0,80).replace(/\n/g,' '))
}
console.log(przezyly?'Niewykryte mutacje: '+przezyly:'Wykryto wszystkie '+wybrane.length+(wybrane.length<lista.length?' z wybranych (całość: '+lista.length+')':''))
process.exitCode=przezyly?1:0
