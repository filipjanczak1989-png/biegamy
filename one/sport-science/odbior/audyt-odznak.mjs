// Audyt 144 odznak starego BiegaMy: warunek z katalogu, reguła w kodzie, dostępność w One. Tylko odczyt i dane syntetyczne; niczego nie przyznaje.
// Każda reguła dostaje historię, która ją spełnia, i historię tuż poniżej progu. Stara aplikacja: oryginalna funkcja reguł. One: ta sama historia tak, jak podaje ją most.mjs.
// Uruchomienie: TZ=Europe/Warsaw node odbior/audyt-odznak.mjs   (zapisuje ../ODZNAKI-AUDYT.md i ../audyt-odznak.json)
import {readFileSync,writeFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {fileURLToPath} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {isRunType,rodzajBiegu,kluczDaty} from '../../../supabase/functions/_shared/reguly-treningow.mjs'
import {definicje,ocena} from '../../heritage/reguly.mjs'
import {faktyOdznak,WSTRZYMANE} from '../../heritage/fakty-odznak.mjs'
import {PROPOZYCJE,UWAGI} from './odznaki-propozycje.mjs'

const czytaj=p=>readFileSync(new URL(p,import.meta.url),'utf8').replaceAll('\r','')
const strona=czytaj('../../../zawodnik.html'),most=czytaj('../../heritage/most.mjs'),dziennik=czytaj('../../heritage/one.mjs')
const wez=re=>strona.match(re)[0]
const program=[...['OKNO_OD','OKNO_DO','PROG_INDYW'].map(k=>wez(new RegExp('const SPOL_'+k+'[^;]+;'))),wez(/const WYZWANIA = \[[\s\S]*?\n\];/),
  wez(/window\._odznakaWOknie = function \(id\) \{[\s\S]*?\n\};/),wez(/async function _checkBadgeRules\(logs, ctx\) \{[\s\S]*?\n\}/),'_checkBadgeRules(logs,ctx)'].join('\n')
// Fakty, które One naprawdę podaje regułom: nazwy z wywołania w most.mjs i z uruchomionego faktyOdznak, tak jak składa je klub.mjs. Nic wpisanego z pamięci.
const wywolanie=most.match(/h\.ocenMigawke\(m,t,\{([\s\S]*?)\.\.\.porty\.fakty/)[1]
const zKlubu=czytaj('../../klub.mjs').match(/faktyOdznak\(db(?:,\{[^}]*\})?\)/)[0],pusta=new DatabaseSync(':memory:')
if(zKlubu!=='faktyOdznak(db)')throw Error('Klub włączył odczucia. Sprawdź odbiór prywatności: '+zKlubu)
export const faktyOne=[...[...wywolanie.matchAll(/(?:^|\n|,)\s*(\w+):stan\./g)].map(m=>m[1]),...Object.keys(faktyOdznak(pusta)({kontekst:()=>({org:'x',konto:'x',rola:'zawodnik'})},'x'))]
export {WSTRZYMANE}
export const oneMaOdczucia=/feel/.test(dziennik)

const D=(dzien,h=12,m=0)=>{const [r,mi,d]=dzien.split('-').map(Number);return new Date(r,mi-1,d,h,m).getTime()}
const przesun=(dzien,n)=>{const d=new Date(dzien+'T12:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
const T='2027-01-31' // niedziela i ostatni dzień miesiąca
const b=(dzien,km,o={})=>({dzien,km,typ:'Spokojny',tempo:360,h:12,m:0,feel:null,...o})
const ciag=(n,km=1,koniec=T,o={})=>Array.from({length:n},(_,i)=>b(przesun(koniec,i-n+1),km,o))
const razy=(n,dzien,km=1,o={})=>Array.from({length:n},(_,i)=>b(dzien,km,{h:8+i%12,m:i,...o}))
const S='2027-01-20',P='2027-01-25' // dzień w środku miesiąca, poniedziałek ostatniego tygodnia
const jeden=(km,o)=>[b(S,km,o)]
const tyg=km=>[b(przesun(P,2),km)]
const prog=(f,plus,minus)=>[f(plus),f(minus)]
const dni=(...n)=>n.map(i=>b(przesun(P,i),1))
const przerwa=n=>[b('2026-11-01',1),b(przesun('2026-11-01',n),1)]
const rodzaj=(typ,n)=>razy(n,S,1,{typ})
const F=(k,plus,minus)=>[[b(S,1)],[b(S,1)],{[k]:plus},{[k]:minus}]
const tygodnie=(n,ile)=>Array.from({length:n},(_,w)=>Array.from({length:ile},(_,i)=>b(przesun('2026-11-02',w*7+i),1))).flat()
const wrz='2026-09-10'
// id: [historia spełniająca, historia tuż pod progiem, fakty spełniające?, fakty pod progiem?, dzień oceny?]
export const PROBY={
  pierwszy_krok:[jeden(1),[]],wracam_do_gry:prog(przerwa,8,7),'3_z_rzedu':prog(ciag,3,2),pierwsze_10km:prog(jeden,10,9.99),
  streak_7:prog(ciag,7,6),streak_30:prog(ciag,30,29),streak_100:prog(ciag,100,99),nie_zatrzymuje:[razy(10,S),razy(9,S)],rutyna_mistrza:[tygodnie(4,4),tygodnie(3,4)],
  ...Object.fromEntries([50,100,250,500,1000,2000,5000].map(n=>['dystans_'+n,prog(jeden,n,n-.01)])),
  tempo_killer:[rodzaj('Tempo',1),jeden(1)],interwalowiec:[rodzaj('Interwały',5),rodzaj('Interwały',4)],
  nocny_wojownik:[jeden(5,{h:22}),jeden(5,{h:21,m:59})],early_bird:[jeden(5,{h:5,m:59}),jeden(5,{h:6})],
  bez_wymowek:prog(ciag,5,4),powrot_silniejszy:prog(przerwa,15,14),
  tydzien_mocy:[dni(0,2,4),dni(0,2)],'5_dni_ruchu':[dni(0,1,2,3,4),dni(0,1,2,3)],weekend_runner:[dni(5,6),dni(4,5)],
  szybki_tydzien:[[b(P,1,{typ:'Tempo'}),b(T,1,{typ:'Interwały'})],[b(P,1,{typ:'Tempo'})]],interwalowy_tydz:[[b(P,1,{typ:'Interwały'}),b(T,1,{typ:'Interwały'})],[b(P,1,{typ:'Interwały'})]],
  mieszany_ogien:[[b(P,1,{typ:'Tempo'}),b(S>P?S:przesun(P,2),1,{typ:'Interwały'}),b(T,1)],[b(P,1,{typ:'Tempo'}),b(T,1)]],
  ...Object.fromEntries([20,40,60,80].map(n=>[n+'km_tydzien',prog(tyg,n,n-.01)])),
  bez_skipa:[dni(0,2,4,6),dni(0,1,2,6)],'3_dni_pod_rzad':[dni(1,2,3),dni(1,2,4)],forma_rosnie:[dni(0,1,2,3),dni(0,1,2)],
  ...Object.fromEntries([50,100,200,300].map(n=>[n+'km_miesiaca',prog(jeden,n,n-.01)])),
  ...Object.fromEntries([15,20,25].map(n=>[n+'_treningow',[razy(n,S),razy(n-1,S)]])),
  maraton_m:prog(jeden,42,41.99),ultra_m:prog(jeden,150,149.99),granice:prog(jeden,250,249.99),
  pierwszy_koment:F('komentarzeTreningu',1,0),bez_dnia_przerwy:prog(ciag,30,29),
  swiateczny:[[b('2026-12-24',1)],[b('2026-12-23',1)]],nowy_rok:[[b('2027-01-01',1)],[b('2027-01-02',1)]],letnia_forma:[[b('2026-08-31',1)],[b('2026-09-01',1)]],zimowy_wojownik:[[b('2026-12-01',1)],[b('2026-11-30',1)]],
  '7_dni_challenge':prog(ciag,7,6),'14_dni_challenge':prog(ciag,14,13),'30_dni_challenge':prog(ciag,30,29),
  sub_5min_km:[jeden(3,{tempo:299}),jeden(3,{tempo:300})],sub_4min_km:[jeden(3,{tempo:239}),jeden(3,{tempo:240})],sub_3_30_km:[jeden(3,{tempo:209}),jeden(3,{tempo:210})],
  mistrz_tempa:[rodzaj('Tempo',5),rodzaj('Tempo',4)],pierwsza_5tka:prog(jeden,5,4.99),dwucyfrowy:prog(jeden,10,9.99),half_marathon:prog(jeden,21,20.99),ultra:prog(jeden,50,49.99),
  pierwszy_kumpel:F('znajomi',1,0),krag_5:F('znajomi',5,4),krag_25:F('znajomi',25,24),krag_50:F('znajomi',50,49),
  ...Object.fromEntries([50,100,150].map(n=>['tydzien_'+n+'km',prog(tyg,n,n-.01)])),streak_50:prog(ciag,50,49),streak_365:prog(ciag,365,364),
  '4_w_tygodniu':[dni(0,1,2,3),dni(0,1,2)],'6_w_tygodniu':[dni(0,1,2,3,4,5),dni(0,1,2,3,4)],po_kontuzji:prog(przerwa,30,29),
  kiepski_dzien:[jeden(1,{feel:'bad'}),jeden(1,{feel:'good'})],'7_usmiechow':[razy(7,S,1,{feel:'good'}),razy(6,S,1,{feel:'good'})],wieczny_optymista:[razy(10,S,1,{feel:'good'}),razy(9,S,1,{feel:'good'})],
  '100km_wrzesien_2026':[[b(wrz,100)],[b(wrz,99.99)],{},{},'2026-09-15'],razem_wrzesien_2026:[[b(wrz,1)],[b(wrz,.99)],{},{},'2026-09-15'],
  pierwszy_start:F('signups',1,0),
  gorace_tempo:[jeden(5,{tempo:299}),jeden(5,{tempo:300})],sub_25:[jeden(5,{tempo:299}),jeden(5,{tempo:300})],sub_50:[jeden(10,{tempo:299}),jeden(10,{tempo:300})],
  sub_2:[jeden(21.1,{tempo:340}),jeden(21.1,{tempo:342})],sub_4:[jeden(42.2,{tempo:341}),jeden(42.2,{tempo:342})],maszyna_biegania:[razy(10,S,3,{tempo:299}),razy(9,S,3,{tempo:299})],
  pierwszy_fan:F('obserwowani',1,0),stary_druh:F('dawne',1,0),coach_whisperer:F('wiadomosci',50,49),spam_friend:F('doJednejOsoby',100,99),pliszka:F('zaakceptowane',1,0),
  pierwszy_pojedynek:F('wyslane',1,0),zwyciezca_pojedynku:F('wygrane',1,0),mistrz_pojedynkow:F('wygrane',10,9),
  maraton_dni:prog(ciag,26,25),mr_13:[[b('2026-11-13',13)],[b('2026-11-13',12.99)]],pi_day:prog(jeden,3.14,3.15),
  maraton_tygodnia:prog(tyg,42,41.99),polmaraton_tydz:prog(tyg,21,20.99),setka_dokladna:prog(jeden,100.4,100.5),easy_rider:[razy(20,S),razy(19,S)],
  rakieta:[[b(przesun(P,-3),5),b(P,5,{tempo:350}),b(T,5,{tempo:350})],[b(przesun(P,-3),5),b(P,5),b(T,5)]],czterolistna_koniczyna:prog(ciag,4,3),
  solo_artist:[jeden(20,{tempo:361}),jeden(20,{tempo:360})],tylko_jeden:prog(jeden,1,1.06),
  dzien_kobiet:[[b('2026-03-08',1)],[b('2026-03-09',1)]],walentynki_solo:[[b('2026-02-14',1)],[b('2026-02-15',1)]],
  urodzinowy_run:[jeden(1),jeden(1),{urodziny:'1980-01-20'},{urodziny:'1980-01-21'}],easter_egg:F('logo',true,false),
  swiety_mikolaj:[[b('2026-12-06',1)],[b('2026-12-07',1)]],dzien_biegacza:[[b('2026-06-01',1)],[b('2026-06-02',1)]],
}
const tempo=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
const zdarzenia=f=>[f.wyslane>=1&&'pierwszy_pojedynek',f.wygrane>=1&&'zwyciezca_pojedynku',f.wygrane>=10&&'mistrz_pojedynkow',f.logo===true&&'easter_egg'].filter(Boolean)
// Oryginalna funkcja reguł ze strony, bez filtra rodzajów, który dokłada One. Tak widać, co przyznaje stara aplikacja.
export async function stara(historia,f={},dzien=T){
  const teraz=D(dzien,21),ids=new Set(zdarzenia(f))
  const logs=historia.map(x=>({logged_at:new Date(D(x.dzien,x.h,x.m)).toISOString(),training_type:x.typ,distance_km:x.km,pace:tempo(x.tempo),feel:x.feel})).sort((a,c)=>a.logged_at.localeCompare(c.logged_at))
  const n={log_comments:f.komentarzeTreningu??0,follows:f.obserwowani??0,friendships:f.zaakceptowane??0,messages:f.wiadomosci??0}
  const sb={from:t=>({count:n[t]??null,data:t==='peer_messages'?Array.from({length:f.doJednejOsoby??0},()=>({to_id:'x'})):null,error:null,select(){return this},eq(){return this},or(){return this},
    lt(){this.count=f.dawne??0;return this},maybeSingle(){return {data:{date_of_birth:f.urodziny??null},error:null}}})}
  class Zegar extends Date{constructor(...a){super(...(a.length?a:[teraz]))}static now(){return teraz}}
  const window={isRunType,rodzajBiegu,_dzienWaw:x=>kluczDaty(new Date(x))}
  await runInNewContext(program,{logs,ctx:{znajomi:f.znajomi??0,signups:f.signups??0},window,Date:Zegar,sb,_athleteId:'x',awardBadge(id){if(window._odznakaWOknie(id))ids.add(id)}},{timeout:4000})
  return ids
}
// Droga One: pomiary bez odczuć i wyłącznie fakty, które podaje most.mjs.
export async function nowa(historia,f={},dzien=T){
  const zmiany=historia.map((x,i)=>({id:'o'+i,wersja:1,aktywna:true,metry:Math.round(x.km*1000),sekundy:Math.round(x.km*x.tempo)||null,typ:x.typ,utc:D(x.dzien,x.h,x.m),zrodlo:'sprzet',...(oneMaOdczucia?{feel:x.feel}:{})}))
  return new Set(await ocena(zmiany,D(dzien,21),Object.fromEntries(Object.entries(f).filter(([k])=>faktyOne.includes(k)))))
}
const BRAK={komentarzeTreningu:'komentarz do treningu',signups:'zapis na zawody',dawne:'wiek znajomości',wiadomosci:'liczba wiadomości do trenera',doJednejOsoby:'liczba wiadomości do jednej osoby',zaakceptowane:'przyjęte zaproszenia',urodziny:'data urodzin',logo:'kliknięcia logo'}
export async function audyt(){
  if(Intl.DateTimeFormat().resolvedOptions().timeZone!=='Europe/Warsaw')throw Error('Wymagana strefa Europe/Warsaw.')
  const wynik=[]
  for(const o of definicje){
    const w={id:o.id,nazwa:o.name,kategoria:o.cat,opis:o.desc,ukryta:!!o.hidden,regula:o.regula,wiersz:o.linia??null,uwagi:UWAGI[o.id]??null,propozycja:PROPOZYCJE[o.id]??null}
    const p=PROBY[o.id]
    if(p){
      const [tak,nie,ft={},fn={},dzien=T]=p,rower=tak.map(x=>({...x,typ:'Rower'})),czasowe=!Object.keys(ft).length&&o.regula==='strona'
      const [s,sn,n,nn,r,pozniej]=await Promise.all([stara(tak,ft,dzien),stara(nie,fn,dzien),nowa(tak,ft,dzien),nowa(nie,fn,dzien),stara(rower,ft,dzien),stara(tak,ft,'2027-03-10')])
      Object.assign(w,{stara:s.has(o.id),podProgiem:sn.has(o.id),one:n.has(o.id),onePodProgiem:nn.has(o.id),rower:czasowe&&r.has(o.id),tylkoWOkresie:czasowe&&!pozniej.has(o.id)})
      if(!w.one)w.brakWOne=Object.keys(ft).length?Object.keys(ft).map(k=>BRAK[k]).join(', '):'odczucie po treningu'
    }
    w.dostepnosc=o.regula==='brak'?'nie: brak reguły':o.regula==='baza'?'tylko przeniesiona ze starej aplikacji':o.regula==='okno'?'tylko historia, okno zamknięte 20.09.2026':w.one?'tak':'nie: One nie podaje regułom danych ('+w.brakWOne+')'
    wynik.push(w)
  }
  return wynik
}
const k=s=>String(s??'—').replaceAll('|','\\|')
export function tabela(w){
  const wiersz=x=>'| '+[x.id,x.nazwa+(x.ukryta?' (ukryta)':''),x.opis,x.regula==='brak'?'**brak**':x.regula==='baza'?'nadaje baza':'zawodnik.html:'+(x.wiersz??'15254'),
    x.dostepnosc,[x.uwagi,x.tylkoWOkresie&&x.regula==='strona'?'Tylko gdy otworzysz aplikację w tym okresie.':null].filter(Boolean).join(' ')||'zgodna z opisem',x.propozycja??'bez zmian'].map(k).join(' | ')+' |'
  return ['| Id | Nazwa | Warunek z katalogu | Reguła w kodzie | Dostępna w One | Co wykazał audyt | Propozycja (do decyzji) |','|---|---|---|---|---|---|---|',...w.map(wiersz)].join('\n')
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const w=await audyt(),md=new URL('../ODZNAKI-AUDYT.md',import.meta.url)
  writeFileSync(new URL('../audyt-odznak.json',import.meta.url),JSON.stringify({faktyOne,oneMaOdczucia,odznaki:w},null,1)+'\n')
  try{const t=readFileSync(md,'utf8');writeFileSync(md,t.replace(/<!-- tabela -->[\s\S]*<!-- koniec tabeli -->/,()=>'<!-- tabela -->\n'+tabela(w)+'\n<!-- koniec tabeli -->'))}catch(e){if(e.code!=='ENOENT')throw e}
  const l=f=>w.filter(f).map(x=>x.id)
  console.log(JSON.stringify({n:w.length,faktyOne,oneMaOdczucia,reguly:l(x=>x.stara!==undefined).length,bezProby:l(x=>x.regula!=='brak'&&x.regula!=='baza'&&x.stara===undefined),staraNie:l(x=>x.stara===false),podProgiem:l(x=>x.podProgiem||x.onePodProgiem),oneNie:l(x=>x.one===false),rower:l(x=>x.rower),okres:l(x=>x.tylkoWOkresie)}))
}
