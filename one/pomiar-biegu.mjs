// Osobna adnotacja do konkretnej wersji zlecenia. Nie tworzy aktywności.
function wymagaj(ok,kod=400){
  if(!ok)throw Object.assign(Error('Sprawdź odcinek i wersję biegu.'),{kod})
}
const dodatnia=n=>Number.isSafeInteger(n)&&n>0
function ocen(w,bloki){
  const cel=bloki[w.etap-1]
  if(!cel)return {...w,ocena:'Bez dopasowania',roznica:null}
  const miara=cel.metry?'metry':'sekundy'
  const roznica=w[miara]===null?null:w[miara]-cel[miara]
  const tempo=w.metry&&w.sekundy?1000*w.sekundy/w.metry:null
  const wCelu=tempo&&cel.tempo?tempo>=cel.tempo&&tempo<=(cel.tempoDo??cel.tempo):null
  const ocena=!tempo?'Brak tempa':!cel.tempo?'Bez celu tempa':
    wCelu?'W zakresie':tempo<cel.tempo?'Szybciej':'Wolniej'
  return {...w,ocena,roznica,miara,tempo,wCelu}
}

// Tempo łączne jest ważone dystansem. Przerwy, nadmiarowe etapy i stare wersje
// pomiarów nie należą do serii. Jednostronny pomiar liczy się tylko do pokrycia.
function podsumuj(wpisy,bloki){
  const serie=[]
  for(const [i,blok] of bloki.entries()){
    if(blok.powtorzenia===1)continue
    const etap=i+1
    const proby=wpisy.filter(w=>w.etap===etap)
    if(!proby.length)continue
    const pelne=proby.filter(w=>w.tempo!==null)
    const suma=k=>pelne.reduce((n,w)=>n+w[k],0)
    const wCelu=blok.tempo===null?null:pelne.filter(w=>w.wCelu).length
    serie.push({etap,zapisano:proby.length,zTempem:pelne.length,wCelu,
      tempo:pelne.length?1000*suma('sekundy')/suma('metry'):null})
  }
  return serie
}

export function dziennikOdcinkow(db,zakres,wersjaPlanu){
  db.exec(`CREATE TABLE IF NOT EXISTS pomiary_biegu(
    org TEXT,konto TEXT,trener TEXT,plan INTEGER,nr INTEGER,
    etap INTEGER NOT NULL,raz INTEGER NOT NULL,metry INTEGER,sekundy INTEGER,czas INTEGER NOT NULL,
    PRIMARY KEY(org,konto,trener,plan,nr)
  ) STRICT`)
  const lista=db.prepare(`SELECT nr,etap,raz,metry,sekundy,czas FROM pomiary_biegu
    WHERE org=? AND konto=? AND trener=? AND plan=? ORDER BY nr`)
  const zapisz=db.prepare('INSERT INTO pomiary_biegu VALUES(?,?,?,?,?,?,?,?,?,?)')
  function dane(p,s,q,zapis){
    const trener=p.kontekst(s).rola==='trener'
    wymagaj(!zapis||!trener,403)
    wymagaj(q&&Object.keys(q).sort().join()===(zapis?'etap,metry,nr,plan,raz,sekundy':trener?'cel,plan':'plan'))
    const klucz=zakres(p,s,q.cel)
    wymagaj(klucz,403)
    wymagaj(dodatnia(q.plan))
    const b=wersjaPlanu.get(...klucz,q.plan)
    wymagaj(b?.odcinki&&b.decyzja!=='odwołano',404)
    wymagaj(!zapis||b.aktualna,409)
    const args=[...klucz,q.plan]
    return {args,bloki:b.odcinki,historia:lista.all(...args)}
  }
  function pomiary(p,s,q){
    const {bloki,historia}=dane(p,s,q,false)
    const stan=new Map()
    for(const w of historia)stan.set(w.etap+'/'+w.raz,ocen(w,bloki))
    const wpisy=[...stan.values()]
    return {nr:historia.length,historia,wpisy,serie:podsumuj(wpisy,bloki)}
  }
  function pomiar(p,s,q){
    db.exec('BEGIN IMMEDIATE')
    try{
      const {args,bloki,historia}=dane(p,s,q,true)
      const {nr,etap,raz,metry,sekundy}=q
      wymagaj(Number.isSafeInteger(nr)&&nr>=0)
      wymagaj(etap===0||dodatnia(etap)&&etap<=bloki.length)
      wymagaj(dodatnia(raz)&&raz<=(etap?bloki[etap-1].powtorzenia:100))
      wymagaj(metry===null||dodatnia(metry)&&metry<=10000000)
      wymagaj(sekundy===null||dodatnia(sekundy)&&sekundy<=172800)
      wymagaj(metry!==null||sekundy!==null)
      const poprzedni=historia[nr]
      const powtorzenie=!!poprzedni&&['etap','raz','metry','sekundy'].every(k=>poprzedni[k]===q[k])
      wymagaj(powtorzenie||nr===historia.length&&nr<3000,409)
      if(!powtorzenie)zapisz.run(...args,nr+1,etap,raz,metry,sekundy,Date.now())
      db.exec('COMMIT')
      return {nr:nr+1,powtorzenie}
    }catch(e){
      db.exec('ROLLBACK')
      throw e
    }
  }
  return {pomiary,pomiar}
}
