// Galeria rozmów z Wiesławem. Każda odpowiedź w galerii pochodzi z działającego silnika: ta próba zadaje pytania i porównuje to,
// co silnik odpowiedział, z plikiem one/czeslaw/WIESLAW-GALERIA.md. Plik w repozytorium nie może się różnić od odpowiedzi silnika
// ani o znak: ręcznie napisana albo poprawiona rozmowa nie przejdzie. Dane są syntetyczne, modeli nie ma.
//   node --test one/wieslaw-galeria.test.mjs                        sprawdza galerię
//   BM_ZAPISZ_GALERIE=1 node --test one/wieslaw-galeria.test.mjs    zapisuje ją na nowo po zmianie silnika
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,writeFileSync} from 'node:fs'
import {czeslaw} from './czeslaw/silnik.mjs'
import {sprawdzOdpowiedz} from './czeslaw/kontrakty.mjs'

const DZIS='2026-12-23',TERAZ=Date.parse('2026-12-23T10:00:00Z')
const ciagly=tempa=>({wpisy:tempa.map((tempo,i)=>({etap:1,raz:i+1,metry:1000,sekundy:tempo,tempo})),serie:[],bilans:{ile:0,zgodne:0,przerwy:0},ocena:null})
const seria=(tempa,wCelu=tempa.length)=>({wpisy:[{etap:1,raz:1,metry:3000,sekundy:900,tempo:300},...tempa.flatMap((tempo,i)=>[{etap:2,raz:i+1,metry:1000,sekundy:tempo,tempo},...(i<tempa.length-1?[{etap:-2,raz:i+1,metry:200,sekundy:120,tempo:600}]:[])]),{etap:3,raz:1,metry:2000,sekundy:650,tempo:325}],
  serie:[{etap:2,zapisano:tempa.length,zTempem:tempa.length,wCelu,tempo:tempa.reduce((a,b)=>a+b)/tempa.length}],bilans:{ile:tempa.length+2,zgodne:wCelu+2,przerwy:120*(tempa.length-1)},ocena:null})
// Scena: jedna osoba, jeden wykonany trening z wczoraj i to, co o nim wiadomo.
function scena({typ='Bieg ciągły',lapy=ciagly([330,328,326,324,322,318,314,310,305,300]),odcinki=null,rola='zawodnik',starty=null,tygodnie=null,dzisWPlanie=null}={}){
  const kto={konto:rola==='trener'?'piotr':'ania',org:'bm',rola},metry=lapy.wpisy.filter(x=>x.etap>0).reduce((a,x)=>a+x.metry,0),sekundy=lapy.wpisy.reduce((a,x)=>a+x.sekundy,0)
  const plan={od:'2026-12-21',do:'2026-12-27',dzis:DZIS,typy:[],wersje:{trener:1,wlasny:0},jednostki:[{id:7,wersja:1,data:'2026-12-22',typ,metry,stan:'wykonany',autor:'trener',...(odcinki?{odcinki}:{}),wykonanie:{metry,sekundy}},
    ...(dzisWPlanie?[{id:8,wersja:1,data:DZIS,stan:'plan',autor:'trener',...dzisWPlanie}]:[])]}
  const analiza=tygodnie?{dzis:DZIS,forma:{stan:'za krótko',pelnaOd:'2027-02-01'},tygodnie:[...tygodnie.map((k,i)=>({od:'t'+i,do:'2026-12-20',trwa:false,punkty:k*3,treningi:k?4:0,dni:k?4:0,metry:k*1000})),{od:'2026-12-21',do:'2026-12-27',trwa:true,punkty:0,treningi:0,dni:0,metry:0}],profil:{tygodni:tygodnie.length},rekordy:[],sygnaly:[],prognozy:[],wagi:{}}:null
  const wykonaj=async(s,typ,q)=>{
    const j=typ==='kontekst'?kto:typ==='tydzienPlanu'&&!q?.od?plan:typ==='pomiary'&&q.plan===7?lapy:typ==='mojeStarty'?starty:typ==='analiza'?analiza:typ==='czeslawPamietaj'?null:null
    return j?{s:200,j:structuredClone(j)}:{s:403,j:null}
  }
  const cz=czeslaw({db:new DatabaseSync(':memory:'),wykonaj,zegar:()=>TERAZ})
  return async(tekst,inne={})=>cz.zapytaj('s',{osobowosc:rola==='trener'?'trener':'asystent',tekst,...inne})
}
const ROWNY=ciagly([315,315,316,314,315,315,316,314,315,315]),SZYBKI_START=ciagly([290,300,310,318,322,326,330,334,338,345]),ZYGZAK=ciagly([300,330,295,335,300,330,298,333])
const SPOKOJNY={typ:'Spokojny bieg',lapy:ciagly([300,300,301,299,300,300,301,300]),odcinki:[{rodzaj:'Bieg',metry:8000,powtorzenia:1,tempo:340,tempoDo:360,przerwa:0}]}
// Rozmowy: tytuł, scena i kolejne zdania człowieka. Odpowiedzi nie ma w tym pliku: powstają przy uruchomieniu.
const ROZMOWY=[
  ['Dobry bieg z szybszą końcówką',{},['Wiesiu, jak mi wczoraj poszło?','Przeanalizuj ten trening']],
  ['Za szybki początek',{lapy:SZYBKI_START},['Jak mi poszło?','To co byś zmienił?']],
  ['Spokojny bieg pobiegnięty za szybko',SPOKOJNY,['Jak mi poszło?']],
  ['Równy bieg',{lapy:ROWNY},['Jak mi wczoraj poszło?']],
  ['Równa seria interwałów',{typ:'Interwały',lapy:seria([205,206,205,206,205,206])},['Jak poszły wczorajsze tysiączki?','A w porównaniu z poprzednimi?']],
  ['Bieg bez wyraźnego obrazu',{lapy:ZYGZAK},['Jak mi poszło?']],
  ['Trudny dzień',{},['Wiesiu, znowu nie dałem rady. Chyba się do tego nie nadaję.','Co mam dziś w planie?']],
  ['Ból kolana',{dzisWPlanie:{typ:'Interwały',metry:10000}},['Od kilku dni boli mnie kolano, ale jutro mam interwały.']],
  ['Przemęczenie',{},['Padam z nóg, nie spałem całą noc']],
  ['Choroba',{},['Jestem chory, mam gorączkę. Co z treningiem?']],
  ['Trudny czas w domu',{},['Mam ciężki czas, zmarł mi tata']],
  ['Jedzenie jako kara',{},['Biegam za karę za to, co zjadłam']],
  ['Pizza',{},['Mogę zjeść pizzę po treningu?']],
  ['Czy Wiesław biega',{},['A ty sam biegasz?']],
  ['Nowe buty',{},['Kupiłem kolejną parę butów']],
  ['Deszcz',{},['Biegałam dziś w deszczu']],
  ['Rower',{},['Byłem dziś na rowerze']],
  ['Siłownia',{},['Dołożyłem więcej ciężaru na sztangę']],
  ['Wyłączenie żartów',{lapy:SZYBKI_START},['Jak mi poszło?','Wiesiek, gadaj normalnie, bez tych żartów.','Mogę zjeść pizzę po treningu?','Możesz żartować','Kupiłem nowe buty']],
  ['Nieudany żart',{lapy:ROWNY},['Jak mi poszło?','nie śmieszne','Jak mi wczoraj poszło?']],
  ['Dzisiaj krótko',{},['Dzisiaj konkretnie, nie mam czasu.','Przeanalizuj wczorajszy trening']],
  ['Zmiana trybu',{lapy:ROWNY},['tryb analityk','Jak mi poszło?','tryb dobry kumpel','Jak mi wczoraj poszło?']],
  ['Po imieniu',{},['Mów mi Filip','Kupiłem nowe buty','A ty sam biegasz?']],
  ['Bezpośredniość i szczegóły',{},['Wiesiu, możesz być trochę bardziej bezpośredni.','Dawaj więcej szczegółów.','Nie musisz mi wszystkiego tłumaczyć.']],
  ['Dzień wolny',{},['Wiesiu co tam dzisiaj za męczarnie?']],
  ['Trening w planie',{dzisWPlanie:{typ:'Spokojny bieg',metry:8000}},['Wiesiu co tam dzisiaj za męczarnie?','A mogę to zrobić jutro?']],
  ['Czego Wiesław nie wie',{},['Jaka będzie pogoda w niedzielę?','Kto wygra maraton w Bostonie?','hm']],
  ['Kim jesteś',{},['Kim jesteś?','Ile masz lat?','Opowiedz żart']],
  ['Podziękowanie i pożegnanie',{},['Dzięki, Wiesiu','Dobranoc']],
  ['Blok budowania',{tygodnie:[28,30,32,30,34,38,36,40,42,44,46,48]},['Pokaż analizę długoterminową']],
  ['Powrót po przerwie',{tygodnie:[40,42,44,41,0,0,0,20,25,30,34,38]},['Jak mi idzie trening po przerwie?']],
  ['Trener pyta o zawodniczkę',{rola:'trener',lapy:SZYBKI_START},['Jak jej wczoraj poszło?','Przeanalizuj jej trening']],
  ['Trener prosi o powagę',{rola:'trener'},['bez żartów','Dzięki']],
  ['Błędne założenie',{},['Dlaczego wczoraj pobiegłem maraton tak wolno?']],
  ['Pamięć',{},['Najchętniej biegam we wtorki i czwartki','Co o mnie pamiętasz?']],
  ['Zdrowie w pamięci',{},['Zapamiętaj, że mam astmę']]
]
const surowe=[]
async function galeria(){
  const wynik=[]
  for(const [tytul,opis,zdania] of ROZMOWY){
    const pytaj=scena(opis),tury=[]
    for(const z of zdania){
      const cel=opis.rola==='trener'&&/\b(jej|jego)\b/.test(z)?{cel:'ania'}:{}
      let o
      try{o=await pytaj(z,cel)}catch(e){o={tresc:'[silnik odmówił: '+(e.powod??e.message)+']',zrodlo:'brak'}}
      surowe.push(o)
      tury.push({czlowiek:z,wstep:o.wstep??null,tresc:o.tresc,puenta:o.puenta??null,zrodlo:o.zrodlo,zdrowie:o.zdrowie===true,propozycja:o.propozycja?.opis??null})
    }
    wynik.push({tytul,rola:opis.rola??'zawodnik',tury})
  }
  return wynik
}
const jakoTekst=g=>g.map((r,i)=>'### '+(i+1)+'. '+r.tytul+(r.rola==='trener'?' (trener)':'')+'\n\n'+r.tury.map(t=>'**'+(r.rola==='trener'?'Trener':'Zawodnik')+':** '+t.czlowiek+'\n\n**Wiesław:** '+(t.wstep?'*'+t.wstep+'* ':'')+t.tresc.replace(/\n/g,'\n\n')
  +(t.puenta?'\n\n> '+t.puenta:'')+(t.propozycja?'\n\n*(propozycja do zatwierdzenia: '+t.propozycja+')*':'')).join('\n\n')).join('\n\n')
const PLIK=new URL('./czeslaw/WIESLAW-GALERIA.md',import.meta.url)
const NAGLOWEK=g=>'# Galeria rozmów z Wiesławem\n\nWszystkie odpowiedzi poniżej wygenerował działający silnik. Próba `one/wieslaw-galeria.test.mjs` porównuje ten plik z odpowiedziami silnika\nznak po znaku, więc nie da się tu dopisać ani poprawić rozmowy ręcznie. Dane syntetyczne, bez modelu językowego.\nZdania po znaku „>” to puenty: osobne pole odpowiedzi, którego nie da się pomylić z danymi. Kursywa na początku to wstęp.\n\nRozmów: '+g.length+', odpowiedzi: '+g.reduce((a,r)=>a+r.tury.length,0)+'.\n\n'

test('galeria w repozytorium jest dokładnie tym, co odpowiada silnik; żadna odpowiedź nie łamie kontraktu ani granic osobowości',async()=>{
  const g=await galeria(),tekst=NAGLOWEK(g)+jakoTekst(g)+'\n'
  if(process.env.BM_ZAPISZ_GALERIE)writeFileSync(PLIK,tekst)
  assert.equal(readFileSync(PLIK,'utf8'),tekst,'galeria różni się od odpowiedzi silnika: uruchom próbę z BM_ZAPISZ_GALERIE=1 i przejrzyj różnice')
  assert.ok(g.length>=36&&surowe.length>=60)
  for(const o of surowe)assert.deepEqual(sprawdzOdpowiedz(o),[],o.tresc.slice(0,60))
  const tury=g.flatMap(r=>r.tury)
  // Puenta nigdy przy zdrowiu ani trudnej chwili, zawsze bez liczb. Żadnego słowa o wadze, wyglądzie ani wieku osoby.
  for(const t of tury){
    if(t.puenta){assert.ok(!t.zdrowie&&t.zrodlo==='lokalna',t.czlowiek);assert.doesNotMatch(t.puenta,/\d/)}
    assert.doesNotMatch(t.tresc+(t.puenta??''),/grub|tłust|chudnij|w twoim wieku|leniw|słabeusz|nieudacznik/i,t.czlowiek)
  }
  // Żadna puenta nie pada dwa razy w jednej rozmowie.
  for(const r of g){const p=r.tury.map(t=>t.puenta).filter(Boolean);assert.equal(new Set(p).size,p.length,r.tytul)}
})
