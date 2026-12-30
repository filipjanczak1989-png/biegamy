// Odcinek próbny. Brak danych gościa, połączenia z mikrofonem i zapisu audio.
function wymagaj(ok,kod=400){
  if(!ok)throw Object.assign(Error('Sprawdź odcinek.'),{kod})
}
const start=()=>({
  wersja:0,profil:'Fikcyjny trener z klubu',zgoda:false,
  pytania:[
    'Wiesław spotyka Wiesława. Kto dziś pilnuje gwizdka?',
    'Od czego zaczynasz spokojną rozgrzewkę?',
    'Co najchętniej zapamiętałbyś z pierwszego wspólnego biegu?',
    'Dzięki za spotkanie. Dwie czapki, jeden gwizdek i ani jednego falstartu. Do zobaczenia!'
  ].map((tekst,i)=>({tekst,gest:['witaj','mowi','slucha','brawo'][i],gotowe:false})),
  dziennik:[]
})
export const gesty={witaj:'Powitanie',mowi:'Pytanie',slucha:'Słuchanie',smiech:'Śmiech',brawo:'Brawa',mysli:'Namysł'}

export function odcinek(db){
  db.exec('CREATE TABLE IF NOT EXISTS odcinki(org TEXT,konto TEXT,dane TEXT NOT NULL,PRIMARY KEY(org,konto)) STRICT')
  const odczyt=db.prepare('SELECT dane FROM odcinki WHERE org=? AND konto=?')
  const zapis=db.prepare('INSERT INTO odcinki VALUES(?,?,?) ON CONFLICT(org,konto) DO UPDATE SET dane=excluded.dane')
  return (p,s,q)=>{
    const {org,konto,rola}=p.kontekst(s)
    wymagaj(rola==='wlasciciel',403)
    p.wykonaj(s,'studio')
    wymagaj(q&&Object.getPrototypeOf(q)===Object.prototype)
    db.exec('BEGIN IMMEDIATE')
    try{
      const w=odczyt.get(org,konto)
      const stan=w?JSON.parse(w.dane):start()
      if(Object.keys(q).length){
        wymagaj(q.wersja===stan.wersja,409)
        const pola=lista=>wymagaj(Object.keys(q).sort().join()===['wersja','akcja',...lista].sort().join())
        const {akcja,i,tekst,gest}=q
        const pytania=stan.pytania
        const poprawny=Number.isInteger(i)&&i>=0&&i<pytania.length
        if(akcja==='zgoda'){
          pola(['tak'])
          wymagaj(typeof q.tak==='boolean')
          stan.zgoda=q.tak
        }else if(akcja==='profil'){
          pola(['profil'])
          wymagaj(['Fikcyjny trener z klubu','Fikcyjny debiutant','Fikcyjny ultramaratończyk'].includes(q.profil))
          stan.profil=q.profil
          stan.zgoda=false
          for(const x of pytania)x.gotowe=false
        }else if(akcja==='pytanie'){
          pola(['i','tekst','gest'])
          wymagaj(poprawny||i===pytania.length&&i<40)
          wymagaj(typeof tekst==='string'&&tekst.trim()&&tekst.length<=220&&!/[\x00-\x1f]/.test(tekst))
          wymagaj(typeof gest==='string'&&Object.hasOwn(gesty,gest))
          pytania[i]={tekst:tekst.trim(),gest,gotowe:false}
        }else{
          pola(['i'])
          wymagaj(poprawny)
          if(akcja==='zatwierdz')pytania[i].gotowe=true
          else if(akcja==='wyzej'){
            wymagaj(i>0)
            pytania.splice(i-1,0,pytania.splice(i,1)[0])
          }else if(akcja==='napis'||akcja==='mowa'){
            wymagaj(stan.zgoda&&pytania[i].gotowe,403)
            wymagaj(stan.dziennik.length<200,409)
            const {tekst,gest}=pytania.splice(i,1)[0]
            stan.dziennik.push({tekst,gest,czas:Date.now(),mowa:akcja==='mowa'})
          }else wymagaj(false)
        }
        stan.wersja++
        zapis.run(org,konto,JSON.stringify(stan))
      }
      db.exec('COMMIT')
      return stan
    }catch(e){
      if(db.isTransaction)db.exec('ROLLBACK')
      throw e
    }
  }
}

export function napisy(wpisy){
  const czas=ms=>new Date(ms).toISOString().slice(11,23)
  return 'WEBVTT\n\n'+wpisy.map((w,i)=>{
    const od=i*6000
    const tekst=w.tekst.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
    return czas(od)+' --> '+czas(od+6000)+'\n'+tekst+'\n\n'
  }).join('')
}
