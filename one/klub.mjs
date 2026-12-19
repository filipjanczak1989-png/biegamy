import {DatabaseSync} from 'node:sqlite'
import '../js/jedzenie-paliwo.mjs'
import '../js/odznaki-akcji.mjs'
import '../js/miasto.mjs'
const wymagaj=(ok,kod=400)=>{
  if(!ok)throw Object.assign(Error('Sprawdź dane dnia.'),{kod})
}
const posilki=['Śniadanie','Obiad','Kolacja','Przekąska']
const zdania=['Czy możemy omówić ten tydzień?','Potrzebuję wyjaśnienia planu.','Zajrzyjmy razem do planu.','Dzięki za wiadomość.']
export function klub(plik=':memory:'){
  const db=new DatabaseSync(plik)
  try{
    const id=db.prepare('PRAGMA application_id').get().application_id
    const v=db.prepare('PRAGMA user_version').get().user_version
    if(!v&&!id&&!db.prepare('SELECT name FROM sqlite_master LIMIT 1').get()){
      db.exec(`BEGIN IMMEDIATE;
      CREATE TABLE zdarzenia(
        nr INTEGER PRIMARY KEY, org TEXT NOT NULL, konto TEXT NOT NULL,
        rodzaj TEXT NOT NULL, data TEXT NOT NULL, autor TEXT NOT NULL,
        klucz TEXT NOT NULL, wartosc INTEGER NOT NULL,
        UNIQUE(org,konto,autor,klucz)
      ) STRICT;
      CREATE INDEX zakres_dnia ON zdarzenia(org,konto,rodzaj,data,nr);
      PRAGMA application_id=0x424d4b31;
      PRAGMA user_version=1;
      COMMIT;`)
    }else wymagaj(id===0x424d4b31&&v===1,503)
    const wpis=db.prepare('INSERT INTO zdarzenia(org,konto,rodzaj,data,autor,klucz,wartosc) VALUES(?,?,?,?,?,?,?) ON CONFLICT(org,konto,autor,klucz) DO NOTHING')
    const poprzedni=db.prepare('SELECT rodzaj,data,wartosc FROM zdarzenia WHERE org=? AND konto=? AND autor=? AND klucz=?')
    const ostatnie=db.prepare('SELECT nr,autor,data,wartosc FROM zdarzenia WHERE org=? AND konto=? AND rodzaj=? ORDER BY nr DESC LIMIT 30')
    const jedzenie=db.prepare("SELECT nr,wartosc FROM zdarzenia WHERE org=? AND konto=? AND rodzaj='posilek' AND data=? ORDER BY nr")
    const publikacje=db.prepare("SELECT konto,data,wartosc,klucz FROM zdarzenia WHERE org=? AND rodzaj='publikacja' AND data=? ORDER BY nr DESC")
    function wykonaj(p,s,typ,q){
      const k=p.kontekst(s)
      const trener=k.rola==='trener'
      wymagaj(trener||k.rola==='zawodnik',403)
      wymagaj(q&&Object.getPrototypeOf(q)===Object.prototype)
      const konto=trener?q.cel:k.konto
      const stan=trener?p.wykonaj(s,'raportSerii',{cel:konto}):p.wykonaj(s,'seria')
      const a=trener?null:p.wykonaj(s,'wlasne')
      const org=k.org
      const autor=k.rola
      const pola=lista=>wymagaj(Object.keys(q).sort().join()===lista.concat(trener?['cel']:[]).sort().join())
      const komunikacja=trener||a.zgoda
      if(typ==='skrzynka'){
        pola([])
        wymagaj(komunikacja,403)
        return {zdania,wiadomosci:ostatnie.all(org,konto,'wiadomosc').map(w=>({
          nr:w.nr,dzien:w.data,wlasna:w.autor===autor,tekst:zdania[w.wartosc]
        }))}
      }
      if(typ==='wiadomosc'){
        pola(['klucz','wybor'])
        wymagaj(komunikacja,403)
        wymagaj(Number.isInteger(q.wybor)&&zdania[q.wybor])
        return dodaj(q.klucz,q.wybor,stan.data)
      }
      wymagaj(!trener,403)
      if(typ==='publikacja'){
        pola(['dzien','tydzien','wersja'])
        wymagaj(q.tydzien===stan.tydzien&&q.wersja===stan.wersja,409)
        wymagaj(Number.isInteger(q.dzien)&&stan.serie[q.dzien]===16&&a.plan[q.dzien]==='Mobilność',409)
        return dodaj('seria-'+stan.tydzien+'-'+q.dzien+'-'+stan.zlecenia[q.dzien],q.dzien,stan.tydzien)
      }
      if(typ==='tablica'){
        pola([])
        const widoczne=p.potwierdzone(s)
        return publikacje.all(org,stan.tydzien).filter(w=>widoczne.has(w.klucz+'|'+w.konto)).slice(0,30)
          .map(w=>({moja:w.konto===konto,dzien:w.wartosc}))
      }
      if(typ==='posilek'){
        pola(['pora','kcal','klucz','data'])
        wymagaj(q.data===stan.data,409)
        wymagaj(Number.isInteger(q.pora)&&posilki[q.pora]&&Number.isInteger(q.kcal)&&q.kcal>0&&q.kcal<=10000)
        return dodaj(q.klucz,q.pora*10001+q.kcal,stan.data)
      }
      wymagaj(typ==='dzien')
      pola([])
      const lista=jedzenie.all(org,konto,stan.data).map(w=>({nr:w.nr,pora:posilki[Math.floor(w.wartosc/10001)],kcal:w.wartosc%10001}))
      const paliwo=globalThis.BM_JEDZENIE_PALIWO
      const kat=paliwo.kategoria(stan.data,[{date:stan.data,type:a.plan[stan.dzien],status:'planned'}],[])
      return {data:stan.data,nazwa:a.nazwa,plan:a.plan[stan.dzien],lista,posilki,
        kcal:lista.reduce((s,w)=>s+w.kcal,0),wskazowka:paliwo.TEKSTY[kat],
        zasady:globalThis.BM_ODZNAKI_AKCJI.LISTA.filter(o=>o.id.startsWith('akcja-')).map(({id,name,desc})=>({id,name,desc})),
        akcja:globalThis.BM_MIASTO.ulicaZLicznika(null).status,
        doAkcji:false,wykonane:stan.serie.filter(n=>n===16).length,
        zaplanowane:a.plan.filter(t=>t==='Mobilność').length}
      function dodaj(klucz,wartosc,data){
        wymagaj(typeof klucz==='string'&&(typ==='publikacja'||/^[a-f0-9]{32}$/.test(klucz)))
        const wynik=wpis.run(org,konto,typ,data,autor,klucz,wartosc)
        if(!wynik.changes){
          const w=poprzedni.get(org,konto,autor,klucz)
          wymagaj(w.rodzaj===typ&&w.wartosc===wartosc&&w.data===data,409)
        }
        return {zapisano:true,powtorzenie:!wynik.changes}
      }
    }
    return {wykonaj,zamknij:()=>db.close()}
  }catch(e){db.close();throw e}
}
