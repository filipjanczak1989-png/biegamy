import './bramka-mutacji.mjs'
// Zmieniamy wyłącznie moduł w pamięci osobnego procesu Node. Bez edycji klonu.
import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {samWzorce} from './wzorce-usterek.mjs'

const grupy=[
  ['bramka-fit.test.mjs','bramka-fit.mjs',[
    ['ok=odpowiedz===true','ok=!!odpowiedz'],
    ['sprawdz(p.kontekst(s))','void 0'],
    ['!zapis||zapis.podpis===podpis','true'],
    ['wybor.wpis===x.id','true'],
    ['wybor.dziennik===m.wersja','true'],
    ['wymagaj(!potwierdz()?.then,409)','wymagaj(true,409)']
  ]],
  ['bramka-fit.test.mjs','platforma.mjs',[
    ['idSesjiImportu&&lista.some','false&&lista.some'],
    ['+widoczne,trwale','+zdarzenia.length,trwale']
  ]],
  ['rejestr-fit.test.mjs','pomiar-biegu.mjs',[
    ['q.id===idWpisu(args,format)&&(!tenSam','(!tenSam'],
    ['wiersze.slice(0,20)','wiersze.slice(0,21)'],
    ['JSON.parse(plik.dane)[2].some(Boolean)','true']
  ]],
  ['lapy.test.mjs','widok-fit.mjs',[
    ['p?.tetno!=null','p!=null'],
    ['p.raz+1===w.raz','true'],
    ['Math.max(...tempa)-Math.min(...tempa)','Math.max(...tempa)'],
    ['r.wpisy.filter(x=>x.etap<0).length','ilePrzerw']
  ]],
  ['lapy.test.mjs','lapy.mjs',[
    ['(remis(dp[i][j+1])?4:0)','0'],
    ['Math.abs(d)<=0.15','Math.abs(d)<0.15'],
    ['nr>ostatni','nr>=ostatni'],
    ['sekundy*1000/metry','sekundy*1000/(metry+1)']
  ]],
  ['wzorce.test.mjs','okres.mjs',[
    ['w.data>koniec','w.data>=koniec']
  ]],
  ['lapy.test.mjs','pomiar-biegu.mjs',[
    ['trener&&importy.length&&!ocena(args,odbiorca,true)','false'],
    ['trener?{}:{hash,lapy,mapa,id:idWpisu(args,format)}','{hash,lapy,mapa,id:idWpisu(args,format)}'],
    ['if(oc?.dla)','if(false)'],
    ['q.nr===nr&&(!nr||ostatni)','(!nr||ostatni)']
  ]],
  ['glos.test.mjs','glos.mjs',[
    ['if(doPamieci)return true','if(w.publiczny)return true'],
    ['stan?.zgoda===true','true'],
    ['stan.wersja===w.wersja','true'],
    ['tak&&!doPamieci?potwierdz:null','null']
  ]],
  ['pomiar-biegu.test.mjs','pomiar-biegu.mjs',[
    ['tempo>=cel.tempo','tempo>cel.tempo'],
    ['tempo<=(cel.tempoDo','tempo<(cel.tempoDo'],
    ['w.dla===odbiorca','true'],
    ['wymagaj(znacznik===q.znacznik,409)','wymagaj(true,409)'],
    ['if(aktualna||!trener)','if(true)'],
    ['uwagi[0].tekst===tekst','true'],
    ['n.okres=?','n.okres<>?'],
    ['SET odczyt=? WHERE nr=? AND odczyt IS NULL','SET odczyt=? WHERE nr=?'],
    ['n.ocena=(SELECT MAX','n.ocena<=(SELECT MAX'],
    ['q.nr===historia.length','true'],
    ['historia.length>0&&q.nr','q.nr'],
    ['if(nowy&&stary?.dlaTrenera)','if(false)'],
    ['!zapis||b.aktualna','true'],
    ['powtorzenie||nr===historia.length','powtorzenie||true'],
    ['if(!powtorzenie)zapisz.run','zapisz.run']
  ]],
  ['okres.test.mjs','okres.mjs',[
    ['if(dzien(koniec)<ms)','if(dzien(koniec)<=ms)'],
    ['w.data>doDnia','w.data>=doDnia']
  ]],
  ['terminy.test.mjs','odcinki.mjs',[
    ['w.strefa<=5','true'],
    ['w.kadencja<=300','true'],
    ['pauza*(powtorzenia-1)','pauza*powtorzenia'],
    ['w.tempoDo>tempo','true'],
    ['przerwa*(powtorzenia-1)','przerwa*powtorzenia'],
    ['tempo>=1','tempo>=0'],
    ['powtorzenia>1||przerwa===0','true']
  ]],
  ['kanal.test.mjs','platforma.mjs',[
    ['if(!wycofano)return','return'],
    ['s!==autor&&s.podcast','s.podcast']
  ]],
  ['glos.test.mjs','glos.mjs',[
    ['priorytet<aktywny.priorytet','false'],
    ['x.priorytet>priorytet','x.priorytet>=priorytet'],
    ['lista.length=0','lista.length=lista.length'],
    ['if(id!==numer)return','if(false)return'],
    ['v.localService===true','true'],
    ['if(!pauza)czas=ms()','if(!pauza)czas=0'],
    ['Math.min(4,Math.round','Math.min(2,Math.round']
  ]],
  ['glos.test.mjs','piper.mjs',[
    ["!Object.hasOwn(q,'wersja')&&publiczne.includes(tekst)","publiczne.includes(tekst)"],
    ['!stan.zgoda||',''],
    ['!stan.dziennik.at(-1)?.mowa||',''],
    ['stan.wersja!==wersja||',''],
    ['if(!lista.includes(model)||','if(']
  ]],
  ['okres.test.mjs','okres.mjs',[
    ['((d.getUTCDay()+6)%7)','d.getUTCDay()'],
    ['w.data<od||w.data>doDnia','w.data>doDnia'],
    ['znane.has(w.id)||',''],
    ['wykonano/razem','wykonano/plan'],
    ['zDystansem?wykonano:null','wykonano'],
    ['metry<0','metry<=0']
  ]],
  ['zywienie.test.mjs','posilki.mjs',[
    ['w.data<=data&&(!cel','w.data<data&&(!cel'],
    ['w.data>=cel.data','true'],
    ['w.data>=cel.data','w.data>cel.data'],
    ['x>0&&x<=5000','x>=0&&x<=5000'],
    ['if(!cel)continue','if(!cel)return wynik'],
    ['wynik.braki++','wynik.puste++'],
    ['wpis.id=q.produktId','wpis.id=nowy.wersja'],
    ['if(aktualizacja)sprawdz(q.przelicz===true,409)','if(aktualizacja)sprawdz(true,409)'],
    ['wpis.id=q.przepisId','wpis.id=nowy.wersja']
  ]],
  ['zywienie.test.mjs','posilki.mjs',[
    ['(6-i)*86400000','(5-i)*86400000'],
    ['d.lista.length?d.kcal:null','d.kcal||null'],
    ['Math.round(g*10)','Math.round(g)'],
    ['porcje?suma.map(x=>x/10):null}','suma.map(x=>x/10)}']
  ]],
  ['terminy.test.mjs','terminy.mjs',[
    ['w.metry,czasPlanu(w)','w.metry'],
    ['!mieszane.has(w.data)','true'],
    ['porownaj(w)===porownaj(q)','true'],
    ['szczegoly(a.klucz,nr,w)','void 0'],
    ['if(!ponowienie){\n        wymagaj(wersja===q.wersja,409)','if(true){\n        wymagaj(wersja===q.wersja,409)'],
    ['wymagaj(wersja===q.wersja,409)','wymagaj(true,409)'],
    ['ORDER BY data,id','ORDER BY id'],
    ['wersja<=? ORDER BY wersja DESC LIMIT ?','wersja<? ORDER BY wersja DESC LIMIT ?'],
    ['wersja===lista.get(...klucz)?.wersja','true'],
    ['wymagaj(autor===k.konto,403)','wymagaj(true,403)'],
    ['q.metry>0','q.metry>=0'],
    ['AND n.wersja>b.wersja','AND 0'],
    ["AND decyzja<>'odwołano'","AND 1"],
    ["ostatni.decyzja===decyzja","true"],
    ["(stary.decyzja==='odwołano')===(decyzja==='przywrócono')","true"],
    ['!zajete.has(sygnatura(w))','true'],
    ['(lista.get(...a.klucz)?.wersja??0)===a.wersja','true'],
    ['lista.get(...a.klucz)?.wersja===wersja','true'],
    ['wersja-nr','wersja']
  ]],
  ['plan-importu.test.mjs','plan-importu.mjs',[
    ['!zajete.has(p.id)','true'],
    ['stan().wersja===raport.wersja','true'],
    ['w?.athlete_id===dane.zawodnik','true'],
    ['wiarygodny?plan.id:null','plan.id']
  ]],
  ['historia-serii.test.mjs','historia-serii.mjs',[
    ['biezace.has(dzien)','wyniki.some(w=>w.aktualna&&w.dzien===dzien)'],
    ['nr<? ORDER BY nr DESC LIMIT 31','nr<=? ORDER BY nr DESC LIMIT 31'],
    ['poNumerze.get(...zakres,q.przed)','true']
  ]],
  ['odczucia.test.mjs','platforma.mjs',[
    ['JSON.stringify([trener,a.okresZgody??0])','JSON.stringify([trener,0])']
  ]],
  ['odczucia.test.mjs','odczucia.mjs',[
    ['!wpis.dlaTrenera||mozna','true'],
    ['wersja===wpis.wersja','true'],
    ['w.comment.length<=500','true']
  ]],
  ['odczucia.test.mjs','historia-serii.mjs',[
    ['r.dla!==odbiorca','false'],
    ['if(nowy&&poprzedni?.dlaTrenera)','if(false)']
  ]],
  ['mobilny.test.mjs','posilki.mjs',[
    ['porcja.energia===wynik.kcal','true'],
    ['gramy>0&&gramy<=5000','true'],
    ['<=100.00001,503','<=200,503'],
    ['makro.every(x=>Number.isFinite(x)&&x>=0)&&makro.reduce((s,x)=>s+x,0)<=100.00001,503','true,503'],
    ['porcje?suma.map(x=>x/10):null,porcje','suma.map(x=>x/10),porcje']
  ]],
  ['klub.test.mjs','posilki.mjs',[
    ['q.data<=dzis','true'],
    ['new Date(ms).toISOString().slice(0,10)===q.data','true']
  ]],
  ['wizyty.test.mjs','platforma.mjs',[
    ['if(aktywny&&(karnet||klient.wejscia>0))','if(karnet||klient.wejscia>0)'],
    ['z.kolejka.shift()','z.kolejka.pop()'],
    ['z.kolejka.indexOf(id)+1','1'],
    ['\n      dopiszWizyty(zmiany)\n      Object.assign(z,kopia)','\n      dopiszWizyty([zmiany[0]])\n      Object.assign(z,kopia)'],
    ["Object.keys(q).sort().join(',')==='cykl,zajecia'","true"],
    ['wLokalizacji(k,z)&&!z.obecni.includes(id)','true'],
    ['wymagaj(cykl===(z.cykle?.get(k.id)??0),409)','wymagaj(true,409)'],
    ['wymagaj(!z.obecni.includes(k.id),409)','wymagaj(true,409)'],
    ['k.wejscia--','k.wejscia-=2'],
    ['odtworzWizyty(migawka.wizyty)','odtworzWizyty([])'],
    ['if(!wLokalizacji(k,z)||!z.lista.includes(id))','if(!wLokalizacji(k,z))'],
    ['wymagaj(dostepDoWizyt(k))\n      const wpisy=[]','wymagaj(true)\n      const wpisy=[]']
  ]],
  ['world/test.mjs','world/gra.mjs',[
    ['gl.clientWaitSync(znacznik,0,0)','gl.clientWaitSync(znacznik,0,1)'],
    ['dt<0||dt>.5','dt<0||dt>=.5'],
    ['dt<0||dt>.5','dt<0||dt>1'],
    ['if(meta)dt=(petla-s.m)/s.v','']
  ]]
]
samWzorce(grupy.flatMap(([,plik,zmiany])=>zmiany.map(([z])=>[new URL(plik,import.meta.url),z])))

function uruchom(test,plik,z,na){
  const opcje=['--test','--test-reporter=tap',test]
  if(z){
    const adres=new URL(plik,import.meta.url)
    assert.equal(readFileSync(adres,'utf8').split(z).length,2,z)
    const kod=`import {registerHooks} from 'node:module'
      registerHooks({load(url,ctx,next){
        const m=next(url,ctx)
        if(url!==${JSON.stringify(adres.href)})return m
        return {...m,source:Buffer.from(m.source).toString().replace(${JSON.stringify(z)},${JSON.stringify(na)})}
      }})`
    opcje.unshift('--import','data:text/javascript,'+encodeURIComponent(kod))
  }
  const w=spawnSync(process.execPath,opcje,{cwd:new URL('.',import.meta.url),encoding:'utf8',timeout:30000})
  assert.ifError(w.error)
  assert.equal(w.status,z?1:0,z||w.stdout)
  if(z)assert.match(w.stdout,/ERR_ASSERTION/,w.stdout)
}

let liczba=0
for(const [test,plik,zmiany] of grupy){
  uruchom(test)
  for(const [z,na] of zmiany){
    uruchom(test,plik,z,na)
    console.log(++liczba,'Wykryto',plik,z,'→',na)
  }
}
console.log('Wykryto wszystkie',liczba)
