// Uzupełnienie rezerwacji: przeniesienie, rezerwacja co tydzień, powiadomienie o wolnym miejscu i nieobecności.
// Drugiego kalendarza tu nie ma. Zajęcia prowadzi dziennik One, stanowiska zwykłe polecenie zarezerwujStanowisko.
import {createHash} from 'node:crypto'
import {wymagaj,pola,liczba,kluczOk,dzienOk,dodajDni,wPolsce,naMinuty,naGodzine,nachodza,zListy} from './wspolne.mjs'
import {RODZAJE_STANOWISK} from './obiekt.mjs'

const SPOZNIENIE=20
export function terminarzStudia(db,{zegar,dziennik,obiekt,karnety,komunikat}){
  db.exec('CREATE TABLE IF NOT EXISTS studio_czekajacy(org TEXT NOT NULL,konto TEXT NOT NULL,rodzaj TEXT NOT NULL,lokalizacja TEXT NOT NULL,dzien TEXT NOT NULL,od INTEGER NOT NULL,do INTEGER NOT NULL,czas INTEGER NOT NULL,PRIMARY KEY(org,konto,rodzaj,dzien,od)) STRICT')
  const teraz=()=>wPolsce(zegar())
  const mojaRez=(k,id)=>{const r=db.prepare('SELECT * FROM studio_rezerwacje WHERE org=? AND id=?').get(k.org,String(id));wymagaj(r&&(k.kim!=='Z'||r.konto===k.konto),404);wymagaj(r.stan==='rezerwacja',409);return r}
  // Rezerwacja, na którą nikt nie przyszedł, przestaje blokować maszynę po dwudziestu minutach.
  function przepadla(k,r,t=teraz()){
    return r.stan==='rezerwacja'&&(r.dzien<t.dzien||r.dzien===t.dzien&&r.od+SPOZNIENIE<=t.minuta)&&!karnety.wejsciaDnia({...k,miejsca:obiekt.lokalizacje(k.org).map(l=>l.id)},r.dzien,r.dzien).some(w=>w.konto===r.konto)
  }
  function zwolnijPrzepadle(k){
    const t=teraz(),l=karnety.rezerwacje(k.org,t.dzien,t.dzien).filter(r=>przepadla(k,r,t))
    for(const r of l){db.prepare("UPDATE studio_rezerwacje SET stan='przepadla' WHERE org=? AND id=? AND stan='rezerwacja'").run(k.org,r.id);komunikat(k.org,r.konto,'zwolnione','Rezerwacja stanowiska z '+naGodzine(r.od)+' została zwolniona, bo minęło '+SPOZNIENIE+' minut.',r.id);wolne(k,r)}
    return l.length
  }
  // Zwolnione miejsce ogłaszamy wszystkim, którzy o nie prosili. Kto pierwszy zarezerwuje, ten ma.
  function wolne(k,r){
    const st=obiekt.stanowiska(k.org).find(s=>s.id===r.stanowisko)
    if(!st)return
    for(const c of db.prepare('SELECT * FROM studio_czekajacy WHERE org=? AND rodzaj=? AND lokalizacja=? AND dzien=?').all(k.org,st.rodzaj,st.lokalizacja,r.dzien).filter(c=>nachodza(c,r)&&c.konto!==r.konto)){
      komunikat(k.org,c.konto,'wolne','Zwolniło się stanowisko: '+st.nazwa+', '+r.dzien+' '+naGodzine(r.od)+'–'+naGodzine(r.do)+'.',st.id)
      db.prepare('DELETE FROM studio_czekajacy WHERE org=? AND konto=? AND rodzaj=? AND dzien=? AND od=?').run(k.org,c.konto,c.rodzaj,c.dzien,c.od)
    }
  }
  const polecenia={
    przeniesStanowisko:['WMRZ',null,(k,q)=>{
      pola(q,'id klucz stanowisko dzien od minuty')
      const r=mojaRez(k,q.id)
      // Stara rezerwacja znika tylko wtedy, gdy nowa się udała.
      const w=obiekt.transakcja(()=>{
        db.prepare("UPDATE studio_rezerwacje SET stan='odwolana' WHERE org=? AND id=?").run(k.org,r.id)
        const {id,...n}=q
        return karnety.polecenia.zarezerwujStanowisko[2](k,{...n,...(k.kim==='Z'?{}:{konto:r.konto})})
      })
      wolne(k,r)
      return w
    }],
    stanowiskoCoTydzien:['WMRZ',null,(k,q)=>{
      pola(q,'klucz stanowisko dzien od minuty tygodni','konto')
      kluczOk(q.klucz);dzienOk(q.dzien)
      const {tygodni,klucz,...r}=q
      return Array.from({length:liczba(tygodni,2,12)},(_,i)=>{
        const dzien=dodajDni(q.dzien,7*i)
        try{karnety.polecenia.zarezerwujStanowisko[2](k,{...r,dzien,klucz:createHash('sha256').update(klucz+i).digest('hex').slice(0,32)});return {dzien,ok:true}}
        catch(e){if(!e.kod)throw e;return {dzien,ok:false,powod:e.message}}
      })
    }],
    // Przeniesienie zapisu na inny termin. Najpierw miejsce na nowym, potem zwolnienie starego, więc nikt nie zostaje z niczym.
    przeniesZapis:['WMRZ',null,(k,q)=>{
      pola(q,'z na','konto')
      wymagaj(k.kim!=='Z'||q.konto===undefined,403)
      const konto=k.kim==='Z'?k.konto:q.konto,wsz={...k,miejsca:k.kim==='Z'?obiekt.lokalizacje(k.org).map(l=>l.id):k.miejsca},a=karnety.znajdzTermin(wsz,q.z),b=karnety.znajdzTermin(wsz,q.na)
      karnety.klientOk(k,konto)
      wymagaj(a.id!==b.id&&a.lista.includes(konto)&&!a.obecni.includes(konto)&&!b.lista.includes(konto),409)
      wymagaj(!b.odwolany&&b.lista.length<b.limit,409,'Na tym terminie nie ma wolnego miejsca.')
      k.port.wizyta('rezerwuj',konto,b.id)
      k.port.wizyta('zwolnij',konto,a.id)
      return true
    }],
    czekamNaStanowisko:['Z',null,(k,q)=>{
      pola(q,'rodzaj lokalizacja dzien od do','rezygnuje')
      zListy(q.rodzaj,RODZAJE_STANOWISK);karnety.klientOk(k,k.konto)
      const l=obiekt.moja(k,q.lokalizacja),od=naMinuty(q.od),koniec=naMinuty(q.do)
      wymagaj(od<koniec&&dzienOk(q.dzien)>=teraz().dzien&&q.dzien<=dodajDni(teraz().dzien,60))
      if(q.rezygnuje===true)db.prepare('DELETE FROM studio_czekajacy WHERE org=? AND konto=? AND rodzaj=? AND dzien=? AND od=?').run(k.org,k.konto,q.rodzaj,q.dzien,od)
      else{
        db.prepare('DELETE FROM studio_czekajacy WHERE org=? AND dzien<?').run(k.org,teraz().dzien)
        wymagaj(db.prepare('SELECT COUNT(*) AS n FROM studio_czekajacy WHERE org=? AND konto=?').get(k.org,k.konto).n<10,409)
        db.prepare('INSERT OR REPLACE INTO studio_czekajacy VALUES(?,?,?,?,?,?,?,?)').run(k.org,k.konto,q.rodzaj,l.id,q.dzien,od,koniec,zegar())
      }
      return true
    }],
    // Kto miał miejsce i nie przyszedł. Studio widzi fakt, a o powód pyta człowiek.
    nieobecnosci:['WMR',null,(k,q)=>{
      pola(q,'od do')
      const t=teraz(),koniec=dzienOk(q.do)<t.dzien?q.do:t.dzien,nazwy=new Map(k.port.klienci().map(x=>[x.id,x.nazwa])),st=new Map(obiekt.stanowiska(k.org).map(s=>[s.id,s]))
      dzienOk(q.od)
      return [...karnety.terminyDni(k,q.od,koniec).filter(({t:x})=>!x.odwolany&&(x.data<t.dzien||x.do<t.minuta)).flatMap(({z,t:x})=>z.lista.filter(o=>!z.obecni.includes(o)).map(o=>({konto:o,co:x.nazwa,dzien:x.data,godzina:x.godzina}))),
        ...db.prepare("SELECT * FROM studio_rezerwacje WHERE org=? AND dzien BETWEEN ? AND ? AND stan IN('rezerwacja','przepadla')").all(k.org,q.od,koniec).filter(r=>(r.stan==='przepadla'||r.dzien<t.dzien||r.do<t.minuta)&&k.miejsca.includes(st.get(r.stanowisko)?.lokalizacja)).map(r=>({konto:r.konto,co:st.get(r.stanowisko).nazwa,dzien:r.dzien,godzina:naGodzine(r.od)}))]
        .filter(x=>nazwy.has(x.konto)).map(x=>({...x,nazwa:nazwy.get(x.konto)})).sort((a,b)=>b.dzien.localeCompare(a.dzien)||b.godzina.localeCompare(a.godzina)).slice(0,300)
    }],
    zwolnijSpoznione:['WMR',null,(k,q)=>{pola(q);const n=zwolnijPrzepadle(k);if(n)dziennik(k,'rezerwacje.zwolnione','');return {zwolniono:n}}]
  }
  return {polecenia,przepadla,zwolnijPrzepadle,wolne}
}
