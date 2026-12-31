import {magazyn} from './magazyn.mjs'
import {strona} from './strony.mjs'
import {createHash,randomUUID} from 'node:crypto'
import {aktywnosci} from './reguly.mjs'
import {kluczDaty} from '../../supabase/functions/_shared/reguly-treningow.mjs'
import {wynik,zwyciezca} from './postep.mjs'

function sprawdz(ok,kod=400){
  if(!ok)throw Object.assign(Error('Operacja niedostępna'),{kod})
}
const widoki=['publiczny','znajomi','prywatny']
function tekst(s,max=280){
  sprawdz(typeof s==='string'&&s.trim()&&[...s.trim()].length<=max)
  return s.trim()
}
function nazwa(s){
  sprawdz(typeof s==='string'&&!/[\p{Cc}\p{Zl}\p{Zp}]/u.test(s))
  const n=tekst(s.normalize('NFC'),48)
  // Złączenia wewnątrz słów perskich i po wiramie w dewanagari.
  const test=n.replace(/(?<=\p{Script=Arabic})\u200c(?=\p{Script=Arabic})|(?<=\u094d)[\u200c\u200d](?=\p{Script=Devanagari})/gu,'')
  sprawdz(!/[\p{Default_Ignorable_Code_Point}\p{Cf}\u2800\p{Cs}]/u.test(test)&&/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(n))
  return n
}
const kmy=m=>(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:2})+' km'
const czasBiegu=s=>(s>=3600?Math.floor(s/3600)+':'+String(Math.floor(s%3600/60)).padStart(2,'0'):Math.floor(s/60))+':'+String(s%60).padStart(2,'0')
const oTreningu=(b,pola)=>'Trening · '+kmy(b.metry)+(pola==='dystans'?'':' · '+czasBiegu(b.sekundy))
export function bezpieczna(s){
  try{return nazwa(s)}catch{return 'Biegacz'}
}
const para=(r,a,b)=>r.od===a&&r.do===b||r.od===b&&r.do===a
export function spolecznosc(db,{zegar=Date.now,logi=()=>[],porownanie,polityka={},przerwij}={}){
  const {oczekujace=5,dziennie=10,naPare=5,waznosc=7*86400000}=polityka
  sprawdz([oczekujace,dziennie,naPare,waznosc].every(n=>Number.isSafeInteger(n)&&n>0))
  const zakres=magazyn(db,{zegar,przerwij})
  const bylo=db.prepare('SELECT podpis FROM heritage_zadania WHERE org=? AND kto=? AND klucz=?')
  const zapamietaj=db.prepare('INSERT INTO heritage_zadania VALUES(?,?,?,?)')
  function kontekst(podmiot,s){
    const {org,kto}=podmiot
    sprawdz([org,kto].every(x=>typeof x==='string'&&/^[a-z0-9_-]{1,48}$/.test(x)),403)
    const osoba=id=>s.osoby.find(o=>o.id===id)
    const rel=(typ,od,doKogo)=>s.relacje.some(r=>r.typ===typ&&r.od===od&&r.do===doKogo)
    const blok=(a,b)=>rel('blok',a,b)||rel('blok',b,a)
    const znajomy=id=>rel('znajomi',kto,id)||rel('znajomi',id,kto)
    const dostep=(id,w)=>id===kto||(!blok(kto,id)&&(w==='publiczny'||w==='znajomi'&&znajomy(id)))
    const profil=id=>osoba(id)&&dostep(id,osoba(id).widok)
    const widoczny=x=>!x.ukryty||x.autor===kto
    const widac=p=>widoczny(p)&&profil(p.autor)&&dostep(p.autor,p.widok)
    const ja=osoba(kto)
    const mozePisac=()=>aktywnosci(logi(org,kto,'pisanie',podmiot),zegar()).some(z=>z.metry>=1000&&
      z.typ.trim()!=='odpoczynek'&&!z.typ.startsWith('__badge__'))
    // zrodlo: z którego biegu powstał wpis i jaki wynik autor świadomie pokazał. Zna je tylko serwer. Autor dostaje samą zmianę: bieg wycofany albo nowy
    // wynik. Sami nie ruszamy tego, co ktoś opublikował (Reality Check V, punkt 5). Bez odczytu dziennika niczego nie twierdzimy.
    let biegi=null
    function zmianaWyniku(p){
      if(!p.zrodlo||p.autor!==kto||p.widok==='prywatny'||!Number.isSafeInteger(podmiot.migawka?.wersja))return null
      biegi??=aktywnosci(podmiot.migawka.zmiany,zegar())
      const b=biegi.find(z=>z.id===p.zrodlo.bieg)
      if(!b)return p.zrodlo.wycofany?null:{wycofany:true,wersja:podmiot.migawka.wersja}
      if(b.metry===p.zrodlo.metry&&(p.zrodlo.pola==='dystans'||b.sekundy===p.zrodlo.sekundy)&&!p.zrodlo.wycofany)return null
      return {tresc:oTreningu(b,p.zrodlo.pola),wersja:podmiot.migawka.wersja}
    }
    function projekcja({zgloszenia,zrodlo,...dane}){return dane}
    function stan(ocen=true){
      const osoby=s.osoby.filter(o=>profil(o.id)).map(o=>({...o,nazwa:bezpieczna(o.nazwa),znajomy:znajomy(o.id),
        obserwuje:rel('obserwuj',kto,o.id),obserwujeMnie:rel('obserwuj',o.id,kto),
        otrzymane:rel('zapros',o.id,kto),wyslane:rel('zapros',kto,o.id)}))
      const zZmiana=p=>{const zmiana=zmianaWyniku(p);return zmiana?{zmiana}:{}}
      const wpisy=s.wpisy.filter(widac).map(p=>({...projekcja(p),...zZmiana(p),komentarze:p.komentarze.filter(k=>widoczny(k)&&profil(k.autor)).map(projekcja)}))
      const moje=typ=>s.relacje.filter(r=>r.typ===typ&&r.od===kto).map(r=>r.id)
      const pojedynki=s.pojedynki.filter(d=>[d.od,d.do].includes(kto)&&profil(d.od)&&profil(d.do))
        .map(({zgodaAutora,zgodaAdresata,wyslano,wygasa,...d})=>d)
      let pisanie=false
      if(ocen)try{pisanie=mozePisac()}catch{podmiot.sprawdz?.()}
      return {kto,mozePisac:pisanie,osoby,wpisy,pojedynki,blokady:moje('blok'),
        cele:s.cele&&Object.hasOwn(s.cele,kto)?s.cele[kto]:undefined,relacje:s.relacje.filter(r=>r.typ!=='blok'&&[r.od,r.do].includes(kto)&&profil(r.od)&&profil(r.do))}
    }
    function wykonaj(q){
      const {typ,id}=q,teraz=zegar()
      if(typ==='profil'){
        sprawdz(widoki.includes(q.widok))
        const o={id:kto,nazwa:nazwa(q.nazwa),widok:q.widok}
        if(Object.hasOwn(q,'kolekcja'))sprawdz(typeof q.kolekcja==='boolean')
        if(q.kolekcja===true)sprawdz(q.widok==='publiczny')
        if(q.kolekcja||ja?.kolekcja)o.kolekcja=q.kolekcja===true
        if(ja&&q.widok==='prywatny'){
          for(const d of s.pojedynki)if([d.od,d.do].includes(kto)&&['trwa','oczekuje'].includes(d.stan)){
            d.stan='anulowany'
            delete d.a
            delete d.b
            d.zgodaAutora=d.zgodaAdresata=false
          }
        }
        if(ja)Object.assign(ja,o)
        else s.osoby.push(o)
        return
      }
      sprawdz(ja,403)
      if(typ==='cele'){
        const {metry,sekundy,dni}=q
        sprawdz((podmiot.sesja&&podmiot.migawka?[sekundy,dni]:[metry,sekundy,dni]).every(x=>Number.isSafeInteger(x)&&x>0)&&dni<=7)
        s.cele??={}
        Object.defineProperty(s.cele,kto,{value:{metry,sekundy,dni},enumerable:true,configurable:true})
        return
      }
      if(['post','udostepnij','komentarz','zglos','reakcja','edytuj'].includes(typ))sprawdz(mozePisac(),403)
      if(['edytuj','reakcja'].includes(typ)){
        const w=s.wpisy.find(x=>x.id===id)
        sprawdz(w&&widac(w)&&!w.ukryty,404)
        if(typ==='reakcja')sprawdz(typeof q.brawo==='boolean'&&w.autor!==kto)
        else{
          sprawdz(w.autor===kto&&w.rodzaj==='tekst'&&(w.rewizja??0)===q.rewizja,409)
          if(q.widok!==undefined){
            sprawdz(widoki.includes(q.widok))
            w.widok=q.widok
          }
          w.tresc=tekst(q.tresc)
          w.rewizja=q.rewizja+1
          w.edytowano=teraz
        }
        return
      }
      if(typ==='post'||typ==='udostepnij'){
        sprawdz(zakres(podmiot).licz('wpisy')<10,429)
        sprawdz(widoki.includes(q.widok))
        let tresc,zrodlo
        if(typ==='udostepnij'){
          sprawdz(q.widok==='znajomi'&&q.zgoda===true&&q.wersja===podmiot.migawka?.wersja,409)
          const b=aktywnosci(podmiot.migawka.zmiany,teraz).find(z=>z.id===id)
          sprawdz(b&&b.metry>0&&['dystans','dystans-czas'].includes(q.pola)&&
            (q.pola==='dystans'||b.sekundy))
          tresc=oTreningu(b,q.pola)
          zrodlo={bieg:b.id,metry:b.metry,sekundy:b.sekundy??null,pola:q.pola}
        }else tresc=tekst(q.tresc)
        s.wpisy.unshift({id:randomUUID(),autor:kto,kiedy:teraz,rodzaj:typ==='post'?'tekst':'trening',tresc,widok:q.widok,komentarze:[],...(zrodlo?{zrodlo}:{})})
        return
      }
      // Decyzja autora po korekcie albo wycofaniu biegu: wpis dostaje nowy wynik albo zostaje taki, jaki był. Cofnięcie i usunięcie działają jak dotąd.
      if(typ==='poprawWynik'||typ==='zostawWynik'){
        const p=s.wpisy.find(w=>w.id===id)
        sprawdz(p?.autor===kto&&!p.ukryty,404)
        sprawdz(q.wersja===podmiot.migawka?.wersja&&zmianaWyniku(p),409)
        const b=biegi.find(z=>z.id===p.zrodlo.bieg)
        if(typ==='poprawWynik'){
          sprawdz(b&&b.metry>0,409)
          p.tresc=oTreningu(b,p.zrodlo.pola)
          p.rewizja=(p.rewizja??0)+1
          p.edytowano=teraz
        }
        p.zrodlo={...p.zrodlo,...(b?{metry:b.metry,sekundy:b.sekundy??null,wycofany:false}:{wycofany:true})}
        return
      }
      if(['zglos','usun','komentarz','cofnij','usunKomentarz'].includes(typ)){
        const p=s.wpisy.find(w=>w.id===id)
        sprawdz(p,404)
        if(typ==='zglos'){
          const cel=q.komentarz?p.komentarze.find(c=>c.id===q.komentarz):p
          sprawdz(cel&&widac(p)&&profil(cel.autor)&&cel.autor!==kto&&!cel.ukryty,404)
          sprawdz(['spam','obraza','nieodpowiednie','prywatnosc','inne'].includes(q.powod))
          cel.zgloszenia??=[]
          sprawdz(!cel.zgloszenia.some(x=>x.kto===kto),409)
          cel.zgloszenia.push({kto,powod:q.powod})
          if(cel.zgloszenia.length>=3)cel.ukryty=true
        }else if(typ==='usunKomentarz'){
          const k=p.komentarze.find(c=>c.id===q.komentarz)
          sprawdz(k&&(k.autor===kto||p.autor===kto),404)
          p.komentarze=p.komentarze.filter(c=>c!==k)
        }else if(typ==='komentarz'){
          sprawdz(zakres(podmiot).licz('komentarze')<30,429)
          sprawdz(!p.ukryty&&widac(p)&&!blok(kto,p.autor),404)
          p.komentarze.push({autor:kto,tresc:tekst(q.tresc),id:randomUUID(),kiedy:teraz})
        }else{
          sprawdz(p.autor===kto,404)
          if(typ==='cofnij'){p.widok='prywatny';p.rewizja=(p.rewizja??0)+1}
          else s.wpisy=s.wpisy.filter(w=>w!==p)
        }
        return
      }
      if(['wycofajZgode','przyjmij','odrzuc','anuluj','przelicz'].includes(typ)){
        const d=s.pojedynki.find(d=>d.id===id)
        sprawdz(d&&[d.od,d.do].includes(kto)&&!blok(d.od,d.do),404)
        if(['przyjmij','przelicz'].includes(typ))sprawdz(profil(d.od)&&profil(d.do),404)
        if(typ==='wycofajZgode'){
          sprawdz(d.stan==='trwa',409)
          d.stan='anulowany'
          delete d.a
          delete d.b
          d.zgodaAutora=d.zgodaAdresata=false
          return
        }
        if(typ==='przelicz'){
          sprawdz(d.stan==='trwa',409)
          const wynikDla=k=>wynik(d.tryb,logi(org,k,'pojedynek',podmiot),d.start,d.koniec,teraz)
          const [a,b]=porownanie?porownanie(podmiot,d,teraz):[wynikDla(d.od),wynikDla(d.do)]
          d.a=a
          d.b=b
          if(teraz>=d.koniec){
            d.stan='koniec'
            d.wygrana=zwyciezca(d.tryb,d.a,d.b)
          }
          return
        }
        sprawdz(d.stan==='oczekuje'&&(typ==='anuluj'?d.od:d.do)===kto,403)
        if(typ==='przyjmij'&&porownanie)sprawdz(q.zgoda===true&&d.zgodaAutora===true,403)
        if(typ==='przyjmij')Object.assign(d,{zgodaAdresata:q.zgoda===true,stan:'trwa',start:teraz,koniec:teraz+d.dni*86400000})
        else d.stan=typ==='anuluj'?'anulowany':'odrzucony'
        return
      }
      sprawdz(['odblokuj','blok','przestan','rozlacz','akceptuj','zapros','obserwuj','pojedynek'].includes(typ))
      if(typ==='odblokuj'){
        s.relacje=s.relacje.filter(r=>!(r.od===kto&&r.typ==='blok'&&(r.id===id||r.do===id)))
        return
      }
      if(typ==='blok'&&(!osoba(id)||id===kto||!profil(id)&&!s.relacje.some(r=>para(r,kto,id))&&!s.pojedynki.some(r=>para(r,kto,id))))return
      sprawdz(id!==kto,404)
      const dodaj=typ=>s.relacje.push({id:randomUUID(),od:kto,do:id,typ,kiedy:teraz})
      const usun=typ=>{s.relacje=s.relacje.filter(r=>!(r.od===kto&&r.do===id&&r.typ===typ))}
      if(typ==='blok'){
        s.relacje=s.relacje.filter(r=>!para(r,kto,id)||r.typ==='blok'&&r.od===id)
        for(const d of s.pojedynki)if(para(d,kto,id)&&['trwa','oczekuje'].includes(d.stan)){
          d.stan='anulowany'
          delete d.a
          delete d.b
          d.zgodaAutora=d.zgodaAdresata=false
        }
        return dodaj('blok')
      }
      sprawdz(!blok(kto,id),404)
      if(typ==='przestan')return usun('obserwuj')
      if(typ==='rozlacz'){
        s.relacje=s.relacje.filter(r=>!para(r,kto,id)||!['zapros','znajomi'].includes(r.typ))
        return
      }
      sprawdz(profil(id),404)
      if(typ==='akceptuj'){
        const r=s.relacje.find(r=>r.typ==='zapros'&&r.od===id&&r.do===kto)
        sprawdz(r,403)
        r.typ='znajomi'
        return
      }
      if(typ==='zapros'){
        sprawdz(!znajomy(id)&&!rel(typ,kto,id)&&!rel(typ,id,kto),409)
        return dodaj(typ)
      }
      if(typ==='obserwuj'){
        if(!rel(typ,kto,id))dodaj(typ)
        return
      }
      if(typ==='pojedynek'){
        sprawdz(ja.widok==='publiczny'||ja.widok==='znajomi'&&znajomy(id),403)
        if(porownanie)sprawdz(q.zgoda===true,403)
        sprawdz(['km','count','pace_5k'].includes(q.tryb)&&Number.isInteger(q.dni)&&q.dni>=3&&q.dni<=60)
        const moje=s.pojedynki.filter(d=>d.od===kto)
        sprawdz(moje.filter(d=>d.stan==='oczekuje').length<oczekujace,429)
        const dzien=kluczDaty(new Date(teraz))
        sprawdz(moje.filter(d=>d.wyslano!=null&&kluczDaty(new Date(d.wyslano))===dzien).length<dziennie,429)
        sprawdz(moje.filter(d=>d.do===id&&d.stan==='oczekuje').length<naPare,429)
        s.pojedynki.push({wygasa:teraz+waznosc,wyslano:teraz,id:randomUUID(),zgodaAutora:q.zgoda===true,od:kto,do:id,dni:q.dni,tryb:q.tryb,stan:'oczekuje'})
        return
      }
      sprawdz(false)
    }
    return {stan,wykonaj}
  }
  function czytaj(p,q=null,ocen=true){
    // RELEASE pierwszego punktu zatwierdza zapis, więc pada, gdy ktoś inny czyta plik. Wtedy cofamy całą transakcję. Otwarta
    // blokowałaby usuwanie konta i eksport, a następne zapisy tego połączenia przepadłyby przy pierwszym wycofaniu.
    const zewnatrz=!db.isTransaction
    db.exec('SAVEPOINT odczyt_hv')
    try{
      const z=zakres(p)
      z.wygas()
      const s=typeof q==='string'?z.osobiste(q==='skrzynka'):z.strona(q??{},!q)
      const stan=kontekst(p,s).stan(ocen)
      p.sprawdz?.()
      const wynik=q&&typeof q==='object'?strona(stan,{...q,po:null,szukaj:''}):stan
      db.exec('RELEASE odczyt_hv')
      return wynik
    }catch(e){db.exec(zewnatrz?'ROLLBACK':'ROLLBACK TO odczyt_hv; RELEASE odczyt_hv');throw e}
  }
  function zmien(p,q){
    sprawdz(q&&typeof q.klucz==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(q.klucz))
    // Starsze wpisy używają kolejności pól pierwszego żądania.
    const hash=tekst=>createHash('sha256').update(tekst).digest('hex')
    const podpis='v2:'+hash(JSON.stringify(Object.entries(q).sort(([a],[b])=>a<b?-1:a>b?1:0)))
    const args=[p.org,p.kto,q.klucz]
    db.exec('BEGIN IMMEDIATE')
    try{
      const z=zakres(p)
      z.wygas()
      const stary=bylo.get(...args)
      if(stary)sprawdz(stary.podpis===podpis||stary.podpis===hash(JSON.stringify(q)),409)
      else{
        const {s,zapisz}=z.doZmiany(q)
        kontekst(p,s).wykonaj(q)
        zapisz()
        zapamietaj.run(...args,podpis)
      }
      p.sprawdz?.()
      db.exec('COMMIT')
    }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
    return czytaj({...p,sprawdz:undefined},null,false)
  }
  // Wyłącznie dla zaufanego serwera moderacji. Bez odtwarzania usuniętej treści.
  function moderuj(autoryzuj,{org,id,komentarz=null,ukryty,powod,nr}){
    sprawdz(typeof ukryty==='boolean'&&Number.isSafeInteger(nr)&&nr>=0)
    const opis=tekst(powod)
    db.exec('BEGIN IMMEDIATE')
    try{
      const kto=autoryzuj(org)
      sprawdz(typeof kto==='string'&&kto.trim(),403)
      const {s,zapisz}=zakres({org,kto}).doZmiany({typ:'moderuj',id,komentarz}),p=s.wpisy[0]
      const cel=komentarz===null?p:p?.komentarze.find(c=>c.id===komentarz)
      sprawdz(cel&&cel.autor!==kto&&cel.zgloszenia?.length,404)
      const ostatnia=db.prepare("SELECT dane FROM hv_moderacja WHERE org=? AND rodzic=? AND json_extract(dane,'$.decyzja.komentarz') IS ? ORDER BY nr DESC LIMIT 1").get(org,id,komentarz)
      sprawdz((ostatnia?JSON.parse(ostatnia.dane).decyzja.nr:0)===nr,409)
      const poprzednia=ostatnia&&JSON.parse(ostatnia.dane)
      if(poprzednia?.odwolanie){
        sprawdz(poprzednia.decyzja.kto!==kto,403)
        const wynik={uznano:!ukryty,powod:opis,czas:zegar()}
        db.prepare("UPDATE hv_moderacja SET dane=json_set(dane,'$.odwolanie.wynik',json(?)) WHERE org=? AND rodzic=? AND dane=?")
          .run(JSON.stringify(wynik),org,id,ostatnia.dane)
      }
      const decyzja={id,komentarz,ukryty,kto,powod:opis,nr:nr+1,czas:zegar()}
      db.prepare('INSERT INTO hv_moderacja(org,id,rodzic,dane) VALUES(?,?,?,?)').run(org,randomUUID(),id,JSON.stringify({decyzja}))
      cel.ukryty=ukryty
      sprawdz(autoryzuj(org)===kto,403)
      zapisz()
      db.exec('COMMIT')
    }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
  }
  return {czytaj,zmien,moderuj,wpis:(p,id)=>zakres(p).wpis(id)}
}
