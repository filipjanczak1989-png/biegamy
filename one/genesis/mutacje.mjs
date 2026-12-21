import {readFileSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

// Każda zmiana psuje jedną regułę. Zestaw testów Genesis musi ją wykryć.
// Poza listą, bo usunięcie nie zmienia wyniku: kontrola trybu w dopusc (tę samą odmowę 400 daje koperta zdarzenia).
const lista=[
  ['genesis.mjs',"regula(autor===SYSTEM||operator(autor),403,'Dopuszcza wyłącznie operator platformy')",""],
  ['genesis.mjs',"regula(autor===SYSTEM||!s.roleWOrg.all(org,autor).length,403,'Operator nie dopuszcza własnej organizacji')",""],
  ['genesis.mjs',"regula(dopuszczenie(org,bramka)?.stan!=='aktywne',409,'Organizacja już dopuszczona')",""],
  ['genesis.mjs',"regula(autor===SYSTEM||operator(autor)||aktywne(org,autor,'wlasciciel'),403)\n        regula(dopuszczenie(org,bramka)","regula(dopuszczenie(org,bramka)"],
  ['genesis.mjs',"if(cel!==konto)return nie('cudze dane')",""],
  ['genesis.mjs',"return d?.stan==='aktywne'&&TRYBY.includes(d.tryb)?","return d?"],
  ['genesis.mjs',"        emituj('czlonkostwo.nadane',id,autor,{rola:'wlasciciel'})\n        if(trener)","        emituj('czlonkostwo.nadane',id,autor,{rola:'wlasciciel'})\n        emituj('dopuszczenie.nadane',id,id,{bramka:'import-fit',tryb:'syntetyczny',powod:'auto'})\n        if(trener)"],
  ['most-fit.mjs',"      const zakres=prawo(id)\n","      const zakres=null\n"],
  ['most-fit.mjs',"        wymagaj(prawo(id)===zakres,409,'Uprawnienie zmieniło się w trakcie zapisu')\n",""],
  ['most-fit.mjs',"        const wynik=potwierdz()\n","        const wynik=undefined\n"],
  ['most-fit.mjs',"    wymagaj(d.ok,403,d.powod)\n",""],
  ['most-one.mjs',"decyzje.filter(x=>x.zakres===z).at(-1)?.wersja??0","decyzje.at(-1)?.wersja??0"],
  ['most-one.mjs',".filter(z=>z.odbiorca===a.trener)\n",".filter(z=>z.odbiorca)\n"],
  ['most-one.mjs',"    wymagaj(wzorzec.katalog.some(p=>p.id===o.pakiet),503,'Nieznany pakiet organizacji '+id)\n",""],
  ['most-one.mjs',"id,pakiet:pakietOrg(id),osoby","id,pakiet:'plus',osoby"],
  ['uwierzytelnienie.mjs',"wymagaj(laboratorium||!d.laboratoryjny,503,'Dostawca laboratoryjny poza laboratorium')",""],
  ['uwierzytelnienie.mjs',"if(Object.hasOwn(w,'konto')&&!d.laboratoryjny)throw odmowa()",""],
  ['uwierzytelnienie.mjs',"if(!konto||!czynne(konto))throw odmowa()","if(!konto)throw odmowa()"],
  ['uwierzytelnienie.mjs',"if(!s||s.wygasa<=zegar()||!czynne(s.konto)){","if(!s||s.wygasa<=zegar()){"],
  ['uwierzytelnienie.mjs',"if(!s||s.wygasa<=zegar()||!czynne(s.konto)){","if(!s||!czynne(s.konto)){"],
  ['uwierzytelnienie.mjs',"wygasa:Math.min(wygasa,teraz+zycie)}","wygasa:teraz+zycie}"],
  ['uwierzytelnienie.mjs',"if(!w||!poprawnyWynik(w,zegar()))throw odmowa()","if(!w)throw odmowa()"],
  ['uwierzytelnienie.mjs',"    try{w=d.sprawdz(q.dowod)}catch{w=undefined}","    w=d.sprawdz(q.dowod)"],
  ['uwierzytelnienie.mjs',"wymagaj(!Object.hasOwn(w,'konto'),403,'Dostawca laboratoryjny nie rejestruje kont')",""],
  ['uwierzytelnienie.mjs',"if(a.length!==b.length||!timingSafeEqual(a,b))return null",""],
  ['uwierzytelnienie.mjs',"if(!d||d.aud!==odbiorca||","if(!d||"],
  ['uwierzytelnienie.mjs',"||!Number.isSafeInteger(d.exp)||d.exp<=zegar())return null","||!Number.isSafeInteger(d.exp))return null"],
  ['genesis.mjs',"regula(autor!==SYSTEM&&s.relacja.get(org,autor,odbiorca)?.stan==='aktywna',403,'Brak aktywnej relacji')","regula(autor!==SYSTEM,403)"],
  ['genesis.mjs',"if(s.zgoda.get(org,cel,konto,z)?.stan!=='udzielona')return nie('brak zgody')",""],
  ['genesis.mjs',"if(!zdolnosci[rola].includes(akcja))return nie('rola bez tej zdolności')","if(!s.roleWOrg.all(org,konto).some(r=>zdolnosci[r.rola].includes(akcja)))return nie('rola bez tej zdolności')"],
  ['genesis.mjs',"if(!aktywne(org,konto,rola))return nie('brak roli')",""],
  ['genesis.mjs',"wymagaj(z?.stan==='udzielona'&&z.tekst===tekst,409,'Zgoda nie pochodzi z korygowanej migracji')","wymagaj(z?.stan==='udzielona',409)"],
  ['most-heritage.mjs',"    if(s.rola!=='zawodnik'||!g.moze({konto:s.konto,org:s.org,rola:s.rola,akcja:'wlasne.pisz',cel:s.konto}).ok)return null\n",""],
  ['migracja.mjs',"if(z?.stan==='udzielona'&&z.tekst===TEKST_ONE){","if(z?.stan==='udzielona'){"],
  ['migracja.mjs',"      if(stary!==dawny)continue\n",""],
  ['migracja.mjs',"for(const zakres of ZAKRESY.filter(z=>!r.zakresy.includes(z))){","for(const zakres of []){"],
  ['genesis.mjs',"if(s.relacja.get(org,cel,konto)?.stan!=='aktywna')return nie('brak relacji')",""],
  ['genesis.mjs',"      if(!czynne(konto))return nie('konto niedostępne')\n",""],
  ['genesis.mjs',"regula(rola!=='wlasciciel'||s.wlasciciele.get(org).n>1,409,'Ostatni właściciel')",""],
  ['genesis.mjs',"regula(aktywne(org,autor,'administrator')&&!UPRZYWILEJOWANE.includes(rola),403,'Brak uprawnień do roli')","regula(aktywne(org,autor,'administrator'),403)"],
  ['genesis.mjs',"cofnijZgody(emituj,org,zawodnik,trener,powod)\n    emituj('relacja.zakonczona'","emituj('relacja.zakonczona'"],
  ['genesis.mjs',"if(rola==='trener')for(const r of s.relacjeTrenera.all(org,konto))zakonczRelacje(emituj,org,r.zawodnik,konto,'utrata roli trenera')",""],
  ['genesis.mjs',"wymagaj(stare===zadanie,409,'Klucz użyty dla innej operacji')",""],
  ['genesis.mjs',"rewizja(podmiot,dane.odbiorca)","rewizja(podmiot)"],
  ['genesis.mjs',"wymagaj(przed===po,500,'Projekcja niezgodna z dziennikiem')",""],
  ['genesis.mjs',"wymagaj(pusta&&!id&&!wersja||id===ID_BAZY&&[1,2,3,WERSJA].includes(wersja),503,'Nieznana baza Genesis')",""],
  ['genesis.mjs',"regula(zaproszenie(org,autor,rola)?.stan==='oczekuje',404,'Brak ważnego zaproszenia')",""],
  ['genesis.mjs',"return z&&{stan:z.stan==='oczekuje'&&z.czas+WAZNOSC_ZAPROSZENIA<=zegar()?'wygaslo':z.stan}","return z&&{stan:z.stan}"],
  ['genesis.mjs',"        emituj('zaproszenie.przyjete',org,autor,{rola})\n        emituj('czlonkostwo.nadane',org,autor,{rola})","        emituj('zaproszenie.przyjete',org,autor,{rola})"],
  ['genesis.mjs',"        if(!tak)return emituj('zaproszenie.odrzucone',org,autor,{rola})\n","        if(!tak)emituj('zaproszenie.odrzucone',org,autor,{rola})\n"],
  ['genesis.mjs',"        regula(!powiazanie(dostawca,podmiot),409,'Podmiot już powiązany')\n        emituj('konto.powiazane',null,konto,","        emituj('konto.powiazane',null,konto,"],
  ['genesis.mjs',"      return p&&czynne(p.konto)?p.konto:null","      return p?p.konto:null"],
  ['genesis.mjs',"return skrot('podmiot\\n'+dostawca+'\\n'+podmiot)","return skrot('podmiot\\n'+podmiot)"],
  ['genesis.mjs',"regula(autor===SYSTEM||operator(autor)||aktywne(org,autor,'wlasciciel'),403)\n        regula(s.org.get(org),404)","regula(s.org.get(org),404)"],
  ['genesis.mjs',"regula(!role.includes('wlasciciel')||s.wlasciciele.get(org).n>1,409,'Ostatni właściciel')",""],
  ['genesis.mjs',"zakonczRelacje(emituj,org,zawodnik,z,'zmiana trenera')","emituj('relacja.zakonczona',org,zawodnik,{trener:z,powod:'zmiana trenera'})"],
  ['genesis.mjs',",429,'Limit organizacji na konto')",",429,'Limit organizacji na konto')\n        if(false)"],
  ['genesis.mjs',".filter(x=>s.relacja.get(org,autor,x.odbiorca)?.stan==='aktywna'&&!s.zgoda.get(org,autor,x.odbiorca,x.zakres))",""],
  ['migracja.mjs',"zakresy:[...ZAKRESY_ONE],tekst:TEKST_ONE})","zakresy:[...ZAKRESY],tekst:TEKST_ONE})"],
  ['genesis.mjs',"if(akcja.startsWith('wlasne.')||akcja==='zgoda.zarzadzaj'){\n        return cel===undefined||cel===konto?","if(akcja.startsWith('wlasne.')||akcja==='zgoda.zarzadzaj'){\n        return true?"],
  ['genesis.mjs',"wymagaj(autor===SYSTEM||czynne(autor)&&autor===zawodnik,403)","wymagaj(autor===SYSTEM||czynne(autor),403)"],
  ['zdarzenia.mjs',"wymagaj(!p||z.czas>=p.czas,409,'Zegar cofnął się względem dziennika')",""],
  ['zdarzenia.mjs',"if(w.poprzedni!==poprzedni||w.czas<czas||w.dane!==kanon(z.dane)||\n        w.skrot!==","if(w.poprzedni!==poprzedni||w.czas<czas||w.dane!==kanon(z.dane)||\n        false&&w.skrot!=="],
  ['zdarzenia.mjs',"wymagaj(tylko(z.dane,t.pola)&&t.ok(z.dane))","wymagaj(t.ok(z.dane))"],
  ['zdarzenia.mjs',"wymagaj(typeof x==='string'&&!niewidoczne.test(x))","wymagaj(typeof x==='string')"],
  ['migracja.mjs',"export function plan(g,paczka){\n  wymagaj(paczka&&paczka.syntetyczne===true,422,'Migracja przyjmuje tylko źródło oznaczone jako syntetyczne')","export function plan(g,paczka){\n  wymagaj(paczka&&paczka.syntetyczne,422)"],
  ['migracja.mjs',"export function korektaNadmiaru(g,paczka){\n  wymagaj(paczka&&paczka.syntetyczne===true,422,'Migracja przyjmuje tylko źródło oznaczone jako syntetyczne')","export function korektaNadmiaru(g,paczka){"],
  ['migracja.mjs',"  syntetyczne(paczka)\n",""],
  ['migracja.mjs',"stary===null?'nowy':stary===odcisk?'przeniesiony':'konflikt'","stary===null?'nowy':'przeniesiony'"],
  ['migracja.mjs',"if(!role.has(o.id+'/'+a.id+'/zawodnik')||!role.has(o.id+'/'+a.trener+'/trener')){","if(false){"],
  ['most-one.mjs',"if(!k||k.rewizja!==u.rewizja||k.stan!=='aktywne'){","if(!k||k.stan!=='aktywne'){"],
  ['most-one.mjs',"      wymagaj(d.ok,403,d.powod)\n",""],
  ['most-one.mjs',"const zakresy=Object.hasOwn(OPERACJE,typ)?[OPERACJE[typ]]:ZAKRESY_TRENERSKIE","const zakresy=Object.hasOwn(OPERACJE,typ)?[OPERACJE[typ]]:[]"],
  ['most-one.mjs',"if(numer)wynik.zakresy.push([id+'/'+a.id,numer(id,a.id)])",""],
  ['genesis.mjs',"        if(z.autor===konto)continue\n",""],
  ['genesis.mjs',"if(!czynne(konto)||!s.roleWOrg.all(org,konto).length)return []",""],
  ['most-one.mjs',"    const wynik=p.wykonaj(id,typ,q)\n    sprawdz(id)","    const wynik=p.wykonaj(id,typ,q)"],
  ['most-one.mjs',"wymagaj(trenerzy.length<=1,409,'One obsługuje jednego trenera na zawodnika: '+id+'/'+a.id)",""],
  ['most-one.mjs',"wymagaj(k.stan==='aktywne'&&k.role.some(r=>r.org===org&&r.rola===rola),403,'Rola niedostępna w Genesis')",""],
  ['most-one.mjs',"    uchwyty.delete(id)\n    p.zamknij(id)","    uchwyty.delete(id)"],
  ['zrodla.mjs',"export const mozePisac=(modul,domena)=>zrodlo(domena).wlasciciel===modul","export const mozePisac=(modul,domena)=>!!zrodlo(domena)"]
]
const testy=['genesis-jednostkowe.test.mjs','genesis-integracja.test.mjs','genesis-trwalosc.test.mjs','genesis-most.test.mjs','genesis-audyt.test.mjs','genesis-uwierzytelnienie.test.mjs','genesis-fit.test.mjs'].map(n=>fileURLToPath(new URL('../'+n,import.meta.url)))
let przezyly=0
for(const [plik,z,na] of lista){
  const adres=new URL(plik,import.meta.url),oryginal=readFileSync(adres,'utf8')
  if(oryginal.split(z).length!==2)throw Error('Wzorzec mutacji niejednoznaczny: '+plik+' '+z.slice(0,50))
  writeFileSync(adres,oryginal.replace(z,na))
  let wynik
  try{wynik=spawnSync(process.execPath,['--no-warnings','--test','--test-timeout=30000',...testy],{encoding:'utf8',env:{...process.env,TZ:'Europe/Warsaw'}})}
  finally{writeFileSync(adres,oryginal)}
  const wykryta=wynik.status!==0
  if(!wykryta)przezyly++
  console.log(wykryta?'wykryta ':'PRZEŻYŁA',plik,z.slice(0,70).replace(/\n/g,' '))
}
console.log(przezyly?'Niewykryte mutacje: '+przezyly:'Wykryto wszystkie '+lista.length)
process.exitCode=przezyly?1:0
