import '../bramka-mutacji.mjs'
// Każda zmiana psuje jedno zabezpieczenie Studio OS. Testy muszą ją zauważyć. Zapisuje w plikach, więc uruchamiaj w osobnej kopii kodu.
// Poza listą: organizacja przy odprawie w karnety.mjs. To drugi zamek, bo obcą osobę odrzuca też klientOk.
// Druga taka: unieważnienie odczytu wejść w karnety.mjs, bo żadne dzisiejsze polecenie nie liczy wejść po ich zapisaniu.
// Trzecia: zgoda przy czytaniu historii w sila.mjs. Bez niej wynik i tak nie wychodzi, bo pilnuje go zgoda przy odpowiedzi, a tę lista psuje.
// Opcjonalnie część i liczba części, np. 1/4.
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {przebieg,usterka} from '../genesis/przebieg.mjs'
import {samWzorce} from '../wzorce-usterek.mjs'
const O='obiekt',G='granice',K='karnety',C='centrum',U='urzadzenia',Z='zywe',P='produkt',I='innowacje',KA='silownia-kasa',RE='silownia-recepcja',HA='silownia-hala',AR='silownia-arena',RO='silownia-rozwoj',CZ='silownia-czeslaw',SI='silownia-sila',WI='silownia-wieslaw',KR='silownia-kreator'
const lista=[
  ['index.mjs',"wymagaj(kto.includes(k.kim)&&!(k.kierownik&&CALA_ORGANIZACJA.includes(typ)),403)","",O],
  ['index.mjs',"&&!(k.kierownik&&CALA_ORGANIZACJA.includes(typ))","",RO],
  ['index.mjs',"wymagaj(!funkcja||k.ma(funkcja),403","wymagaj(true,403",P],
  ['obiekt.mjs',"wymagaj(wZasiegu(k,l),403);return l","return l",O],
  ['obiekt.mjs',"wymagaj(q.wersja===stara,409,'Ktoś","wymagaj(true,409,'Ktoś",O],
  ['obiekt.mjs',"wymagaj(l.filter(x=>!x.zamknieta).length<k.limity.lokalizacje,409","wymagaj(true,409",O],
  ['karnety.mjs',"wymagaj(k.miejsca.includes(z.miejsce),403)","",K],
  ['karnety.mjs',"wymagaj(k.kim!=='T'||t.prowadzacy===k.konto,403)","",K],
  ['karnety.mjs',"wymagaj(k.kim!=='Z'||q.konto===undefined,403)","",K],
  ['karnety.mjs',"wymagaj(karnet||kl.wejscia>0,409,'Brak karnetu","wymagaj(true,409,'Brak karnetu",K],
  ['karnety.mjs',"wymagaj(wazny||kl.wejscia>0,409","wymagaj(true,409",K],
  ['karnety.mjs',"wymagaj(!u.rezerwacje&&!pyt.czekaTu.get(k.org,w.id,dzis()).n,409","wymagaj(true,409",K],
  ['karnety.mjs',"wymagaj(!w.anulowany&&!w.pauza_od,409","wymagaj(true,409",K],
  ['karnety.mjs',"wymagaj(!moje.some(x=>nachodza(x,okno)),409","wymagaj(true,409",K],
  ['urzadzenia.mjs',"kody.delete(q.paruj)\n","\n",U],
  ['urzadzenia.mjs',"wymagaj(pomylki.length<10,429)","",U],
  ['urzadzenia.mjs',"powtorka=stara&&q.nr<=stara.nr","powtorka=false",U],
  ['urzadzenia.mjs',"wymagaj(w&&w.stanowisko===u.stanowisko,404)","wymagaj(w,404)",U],
  ['urzadzenia.mjs',"run(skrot(zeton),t,u.org,u.id)","run(zeton,t,u.org,u.id)",U],
  ['kontrakt.mjs',"wymagaj(ROLE[rola].zdarzenia.includes(zdarzenie),403","wymagaj(true,403",U],
  ['zywe.mjs',"if(osob<PROG_ANONIMOWOSCI)return","if(false)return",Z],
  ['zywe.mjs',"wymagaj(k.kim!=='T'||t.prowadzacy===k.konto,403)","",Z],
  ['zywe.mjs',"wymagaj(!teraz||q.krok<=teraz.nr,409","wymagaj(true,409",Z],
  ['zywe.mjs',"wymagaj(s.tryb!=='wirtualny'&&z.obecni.includes(k.konto),409","wymagaj(true,409",Z],
  ['produkt.mjs',"===b.readUInt32BE(i+8+n),415)",">=0,415)",P],
  ['produkt.mjs',"wymagaj(q.wersja===(marka.get(k.org)?.wersja??0),409)","",P],
  ['innowacje.mjs',"cien:l.length>=PROG_ANONIMOWOSCI?","cien:true?",I],
  ['../platforma.mjs',"if(karnet===undefined)k.wejscia--","k.wejscia--",K],
  ['../platforma.mjs',"if(nr!==karnet)continue\n","\n",K],
  ['../convergence/tozsamosc.mjs',"if(typ==='pakiet')pakiety?.zapisz(q.org,q.pakiet)","",P],
  ['../convergence/tozsamosc.mjs',"&&stanOrganizacji(org)==='aktywna',403)","&&stanOrganizacji(org)!==null,403)",U],
  ['../platforma.mjs',"&&(!przydzial?.bezObslugi||typ==='studio')","",KA],
  ['../platforma.mjs',"&&!przydzial.bezObslugi","",KA],
  ['obiekt.mjs',"['technik','ksiegowosc'].includes(pyt.osoba.get(org,konto)?.funkcja)","false",KA],
  ['kasa.mjs',"liczba(q.kwota,1,1e9)<=doZaplaty(k.org,n)","true",KA],
  ['kasa.mjs',"liczba(q.kwota,1,1e9)<=(s.wplata??0)-(s.zwrot??0)","true",KA],
  ['kasa.mjs',"n.kwota+(suma(k.org,n.nr).korekta??0)+q.kwota>=0","true",KA],
  ['kasa.mjs',"wymagaj(x.limit_uzyc===null||uzyto<x.limit_uzyc,409","wymagaj(true,409",KA],
  ['kasa.mjs',"bon&&!bon.uzyto&&bon.do>=dzis()","bon&&bon.do>=dzis()",KA],
  ['kasa.mjs',"o.kategoria!=='probne'||!karnety.karnety(k.org,q.konto).length","true",KA],
  ['bramka.mjs',"wymagaj(!juz||juz.konto===q.konto,409","wymagaj(true,409",RE],
  ['bramka.mjs',"wymagaj(ile>uzyte,409","wymagaj(true,409",RE],
  ['bramka.mjs',"wymagaj(g&&!g.wszedl&&g.do>=teraz().dzien,409","wymagaj(g,409",RE],
  ['wspolne.mjs',"wymagaj(!ZDROWIE.test(t),400","wymagaj(true,400",RE],
  ['relacje.mjs',"wymagaj(q.zgodaKontakt||!kontakt,400","wymagaj(true,400",RE],
  ['utrzymanie.mjs',"wymagaj(n.technik!==k.konto||k.kim==='W',403","wymagaj(true,403",HA],
  ['utrzymanie.mjs',"wymagaj(n&&!n.dopuszczono&&z.stan==='zamkniete',409","wymagaj(n,409",HA],
  ['hala.mjs',"wymagaj(w&&w.konto===k.konto&&w.stan==='zakonczony',404)","wymagaj(w,404)",HA],
  ['hala.mjs',"wymagaj(w&&(k.kim!=='Z'||w.konto===k.konto),404)","wymagaj(w,404)",HA],
  ['arena.mjs',".some(w=>w.konto===konto),409,'Najpierw potwierdź",".some(()=>true)||true,409,'Najpierw potwierdź",AR],
  ['arena.mjs',"wymagaj(!l.some(u=>u.stanowisko===st.id&&u.konto!==konto&&(a.rodzaj!=='sztafeta'||u.druzyna!==dr)),409","wymagaj(true,409",AR],
  ['chmura.mjs',"wymagaj(x,403,'Ten dostęp nie jest otwarty.')","",RO],
  ['chmura.mjs',"x.stan==='czeka'||x.stan==='otwarty'&&!q.zgoda","true",RO],
  ['chmura.mjs',"wymagaj(g===null||g===undefined||uzycie(k.org)[co]<g,409","wymagaj(true,409",RO],
  ['wdrozenie.mjs',"wymagaj(/^[^@\\s]+@example\\.test$/.test(email??''),400","wymagaj(true,400",RO],
  ['asystent.mjs',"wymagaj(KTO[zListy(q.temat,Object.keys(KTO))].includes(k.kim),403)","zListy(q.temat,Object.keys(KTO))",CZ],
  ['analiza.mjs',":k.miejsca.includes(q.lokalizacja),403)",":true,403)",RO],
  ['terminarz.mjs',"wymagaj(!b.odwolany&&b.lista.length<b.limit,409","wymagaj(true,409",RE],
  ['witryna.mjs',"w.miejsc===null||n<w.miejsc","true",RO],
  ['karnety.mjs',"dzien BETWEEN ? AND ? AND cofniete=0 AND lokalizacja IN","dzien BETWEEN ? AND ? AND lokalizacja IN",C],
  ['sila.mjs',"wymagaj(znaOsobe(k,q.konto),403)","",SI],
  ['sila.mjs',"wymagaj(k.kim!=='T'||karnety.termin(k,z).prowadzacy===k.konto,403)\n      }","}",SI],
  ['sila.mjs',"wymagaj(x&&(k.kim==='Z'?x.konto===k.konto:k.kim!=='T'||x.trener===k.konto),404)","wymagaj(x,404)",SI],
  ['sila.mjs',"...(x.pokaz?{sesje","...(true?{sesje",SI],
  ['sila.mjs',"if(osob<PROG_OSOB)return","if(false)return",SI],
  ['lustro.mjs',"else if(s.etap==='przerwa')s=pokaz(s,do_)","else if(s.etap==='przerwa')s=na(s,'seria',do_,null,{licznik:0})",SI],
  ['lustro.mjs',"...(pewnosc>=PEWNOSC?{licznik:Math.min(200,powtorzen)}:{})","licznik:Math.min(200,powtorzen)",SI],
  ['lustro.mjs',"if(s.etap!=='seria'||s.pewnosc===100)return s","if(s.etap!=='seria')return s",SI],
  ['wieslaw.mjs',"wymagaj(b-a<=NAJDLUZEJ,400,","wymagaj(true,400,",WI],
  ['kreator.mjs',"wymagaj(q.lokalizacje.length===1||k.ma('multi'),403","wymagaj(true,403",KR],
  ['kreator.mjs',"if(q.sprawdz)throw COFNIJ","",KR],
  ['asystent.mjs',"(slowa.length?l.filter(pasuje):q.dzien?l:[])","(slowa.length&&l.some(pasuje)?l.filter(pasuje):q.dzien?l:[])",CZ],
  ['asystent.mjs',".filter(z=>!q.od||z.godzina===q.od)","",CZ],
  ['../czeslaw/dzialania.mjs',"])()\\b(?! ?(?:min|godz|tyg|dni))/)","])()\\b/)",CZ],
  ['../czeslaw/dzialania.mjs',"??bez.match(/\\b(?:o|na|od) (?:godz","??t.match(/\\b(?:o|na|od) (?:godz",CZ],
  ['../czeslaw/dzialania.mjs',"doKonca>0?doKonca:30","30",CZ],
  ['../czeslaw/dzialania.mjs',".replace(POZA_NAZWA,' ')","",CZ]
]
samWzorce(lista.map(([plik,z])=>[new URL(plik,import.meta.url),z]))
const [cz,ile]=/^\d+\/\d+$/.test(process.argv[2]??'')?process.argv[2].split('/').map(Number):[1,1]
const plikTestu=n=>[fileURLToPath(new URL('../studio-os-'+n+'.test.mjs',import.meta.url))]
const wszystkie=[G,O,K,C,U,Z,P,I,KA,RE,HA,AR,RO,CZ,SI,WI,KR]
const wybrane=lista.map((m,i)=>[i+1,m]).filter((_,i)=>i%ile===cz-1)
for(const n of new Set(wybrane.map(([,m])=>m[3])))if(!(await przebieg(plikTestu(n))).czysty)throw Error('Test nie przechodzi na kodzie bez mutacji: '+n)
let przezyly=0
for(const [nr,[plik,z,na,najpierw]] of wybrane){
  const adres=new URL(plik,import.meta.url),oryginal=readFileSync(adres,'utf8')
  if(oryginal.split(z).length!==2)throw Error('Wzorzec mutacji niejednoznaczny: '+plik+' '+z)
  const w=await usterka(adres,oryginal,oryginal.replace(z,()=>na),[najpierw,...wszystkie.filter(x=>x!==najpierw)].map(n=>()=>przebieg(plikTestu(n))))
  if(!w.wykryta)przezyly++
  console.log(nr,w.opis,plik,z.slice(0,80).replace(/\n/g,' '))
}
console.log(przezyly?'Niewykryte mutacje: '+przezyly:'Wykryto wszystkie '+wybrane.length)
process.exitCode=przezyly?1:0
