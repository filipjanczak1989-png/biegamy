// Zatwierdzanie zmian przez człowieka. Wiesław niczego nie zapisuje w produkcie. Zostawia propozycję: jedno polecenie serwera z gotowymi
// danymi i zdaniem, które mówi, co się stanie. Polecenie wykonuje się dopiero, gdy ta sama osoba, w tej samej organizacji i roli,
// zatwierdzi je własną sesją. Serwer sprawdza wtedy uprawnienia tak, jakby człowiek kliknął sam: zgoda cofnięta między propozycją
// a zatwierdzeniem zatrzymuje zapis. Propozycja wygasa po dobie i wykonuje się najwyżej raz.
// Retencja: propozycja, której nikt nie rozstrzygnął, znika po wygaśnięciu (doba). Rozstrzygnięta zostaje 30 dni jako ślad decyzji.
// Przeterminowana nie wychodzi w kopii danych, także zanim sprzątanie ją skasuje.
import {randomBytes} from 'node:crypto'
import {sprawdzPropozycje} from './narzedzia.mjs'
import {kasowanie} from '../ochrona/kasowanie.mjs'

export const WAZNOSC=86400000,LIMIT_CZEKAJACYCH=20,SLAD=30*WAZNOSC
const blad=(kod,powod)=>Object.assign(Error('Wiesław: '+powod),{kod,powod})
export function propozycje(db,{zegar=Date.now}={}){
  db.exec(`CREATE TABLE IF NOT EXISTS czeslaw_propozycje(
    org TEXT NOT NULL,konto TEXT NOT NULL,rola TEXT NOT NULL,id TEXT NOT NULL,narzedzie TEXT NOT NULL,typ TEXT NOT NULL,polecenie TEXT NOT NULL CHECK(json_valid(polecenie)),
    opis TEXT NOT NULL,stan TEXT NOT NULL CHECK(stan IN('czeka','zatwierdzona','odrzucona','nieudana')),utworzono INTEGER NOT NULL,rozstrzygnieto INTEGER,kod INTEGER,
    PRIMARY KEY(org,konto,id)) STRICT`)
  const dodaj=db.prepare("INSERT INTO czeslaw_propozycje VALUES(?,?,?,?,?,?,?,?,'czeka',?,NULL,NULL)")
  const jedna=db.prepare('SELECT * FROM czeslaw_propozycje WHERE org=? AND konto=? AND id=?')
  const czekajace=db.prepare("SELECT id,narzedzie,opis,utworzono,json_extract(polecenie,'$.cel') cel FROM czeslaw_propozycje WHERE org=? AND konto=? AND rola=? AND stan='czeka' AND utworzono>? ORDER BY utworzono,id")
  const ile=db.prepare("SELECT count(*) n FROM czeslaw_propozycje WHERE org=? AND konto=? AND stan='czeka' AND utworzono>?")
  // Ta sama prośba jeszcze raz to ta sama propozycja, tylko policzona od nowa. Osoby pilnuje polecenie, bo zdanie nie zawiera jej nazwy.
  const taSama=db.prepare("SELECT id FROM czeslaw_propozycje WHERE org=? AND konto=? AND rola=? AND narzedzie=? AND opis=? AND stan='czeka' AND utworzono>? AND json_extract(polecenie,'$.cel') IS ?")
  const odnow=db.prepare("UPDATE czeslaw_propozycje SET polecenie=?,utworzono=? WHERE org=? AND konto=? AND id=? AND stan='czeka'")
  const rozstrzygnij=db.prepare("UPDATE czeslaw_propozycje SET stan=?,rozstrzygnieto=?,kod=? WHERE org=? AND konto=? AND id=? AND stan='czeka'")
  db.exec('CREATE INDEX IF NOT EXISTS czeslaw_propozycje_czas ON czeslaw_propozycje(utworzono)')
  const stare=db.prepare("DELETE FROM czeslaw_propozycje WHERE utworzono<=?1 OR stan='czeka' AND utworzono<=?2")
  const kasuj=kasowanie(db),sprzataj=()=>kasuj(()=>stare.run(zegar()-SLAD,zegar()-WAZNOSC).changes)
  const osoby=db.prepare('DELETE FROM czeslaw_propozycje WHERE org=? AND konto=?'),konta=db.prepare('DELETE FROM czeslaw_propozycje WHERE konto=?')
  const wszystkie=db.prepare("SELECT narzedzie,opis,stan,utworzono,rozstrzygnieto FROM czeslaw_propozycje WHERE konto=?1 AND utworzono>?2 AND (stan<>'czeka' OR utworzono>?3) ORDER BY utworzono,id")
  const swieze=()=>zegar()-WAZNOSC
  return {
    zaproponuj(k,narzedzie,dane){
      const w=sprawdzPropozycje(narzedzie,k.rola,dane)
      if(!w.n)throw blad(w.kod,w.powod)
      sprzataj()
      const polecenie=w.n.polecenie(dane),tresc=w.n.opis(dane),juz=taSama.get(k.org,k.konto,k.rola,narzedzie,tresc,swieze(),polecenie.cel??null)
      if(juz){odnow.run(JSON.stringify(polecenie),zegar(),k.org,k.konto,juz.id);return {id:juz.id,opis:tresc}}
      if(ile.get(k.org,k.konto,swieze()).n>=LIMIT_CZEKAJACYCH)throw blad(429,'za-duzo-propozycji')
      const id=randomBytes(16).toString('hex')
      dodaj.run(k.org,k.konto,k.rola,id,narzedzie,w.n.typ,JSON.stringify(polecenie),tresc,zegar())
      return {id,opis:tresc}
    },
    // Co stało się z ostatnią propozycją z ostatniej doby. Pytanie „czy to już zapisane?” ma dostać odpowiedź z zapisu, a nie z rozmowy.
    ostatnia:k=>db.prepare("SELECT opis,stan FROM czeslaw_propozycje WHERE org=? AND konto=? AND rola=? AND stan<>'czeka' AND rozstrzygnieto>? ORDER BY rozstrzygnieto DESC,id LIMIT 1").get(k.org,k.konto,k.rola,swieze())??null,
    lista:k=>czekajace.all(k.org,k.konto,k.rola,swieze()).map(({cel,...p})=>({...p,...(cel?{cel}:{}),wygasa:p.utworzono+WAZNOSC})),
    // wykonaj: polecenie serwera wołane sesją człowieka. Stan zmienia się przed wykonaniem, w jednym zapisie, więc dwa równoczesne
    // zatwierdzenia nie wykonają polecenia dwa razy.
    async zatwierdz(k,id,wykonaj){
      const p=jedna.get(k.org,k.konto,id)
      if(!p||p.rola!==k.rola)throw blad(404,'brak-propozycji')
      // Stan sprawdza sam zapis niżej: przechodzi tylko propozycja, która nadal czeka.
      if(p.stan==='czeka'&&p.utworzono<=swieze())throw blad(410,'propozycja-wygasla')
      if(rozstrzygnij.run('zatwierdzona',zegar(),null,k.org,k.konto,id).changes!==1)throw blad(409,'juz-rozstrzygnieta')
      let kod=500
      try{kod=(await wykonaj(p.typ,JSON.parse(p.polecenie))).s}catch{}
      if(kod!==200){
        db.prepare("UPDATE czeslaw_propozycje SET stan='nieudana',kod=? WHERE org=? AND konto=? AND id=?").run(kod,k.org,k.konto,id)
        throw blad(kod===403||kod===401?403:409,'serwer-odmowil')
      }
      return {wykonano:true,opis:p.opis}
    },
    odrzuc(k,id){
      const p=jedna.get(k.org,k.konto,id)
      if(!p||p.rola!==k.rola)throw blad(404,'brak-propozycji')
      if(rozstrzygnij.run('odrzucona',zegar(),null,k.org,k.konto,id).changes!==1)throw blad(409,'juz-rozstrzygnieta')
      return {odrzucono:true}
    },
    sprzataj,
    usunOsobe:(org,konto)=>kasuj(()=>osoby.run(org,konto).changes),
    usunKonto:konto=>kasuj(()=>konta.run(konto).changes),
    // Usunięta preferencja nie zostaje w śladzie propozycji: znikają propozycje zapamiętania tego rodzaju (albo wszystkie), także czekające.
    usunPamieciowe:(k,rodzaj=null)=>kasuj(()=>db.prepare("DELETE FROM czeslaw_propozycje WHERE org=?1 AND konto=?2 AND narzedzie='zapamietaj' AND (?3 IS NULL OR json_extract(polecenie,'$.rodzaj')=?3)").run(k.org,k.konto,rodzaj).changes),
    kopia:konto=>wszystkie.all(konto,zegar()-SLAD,zegar()-WAZNOSC)
  }
}
