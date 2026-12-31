const wymagaj=(ok,kod=400)=>{if(!ok)throw Object.assign(Error('Ustawienia niedostępne'),{kod})}
// Rodzaje powiadomień. „Konto i bezpieczeństwo” nie ma wyłącznika: o zmianie roli, trenera albo zgody trzeba się dowiedzieć.
export const KATEGORIE=[['trener','Rozmowa z trenerem'],['znajomi','Wiadomości od zawodników'],['treningi','Plan i odpowiedzi pod treningami'],
  ['spolecznosc','Zaproszenia, komentarze i pojedynki'],['osiagniecia','Odznaki, cele i wyzwania'],['konto','Konto, trener i zgody']]
export const STALE=['konto']
const SPOLECZNOSC=new Set(['Zaproszenie do znajomych','Nowy obserwujący','Przyjęte zaproszenie','Komentarz','Zaproszenie do pojedynku','Rozstrzygnięcie pojedynku'])
const OSIAGNIECIA=new Set(['Zdobyta odznaka','Odzyskane osiągnięcia','Osiągnięty cel','Ukończone wyzwanie'])
// Zdarzenie, którego lista nie zna, idzie do „konto”, więc nie da się go przypadkiem wyciszyć.
export const kategoria=typ=>SPOLECZNOSC.has(typ)?'spolecznosc':OSIAGNIECIA.has(typ)?'osiagniecia':'konto'
const DLA={zawodnik:KATEGORIE.map(([k])=>k),trener:['trener']}

// Wyciszenie dotyczy liczników i telefonu. Treść zostaje na swoim miejscu, a trener i znajomi nie dowiadują się o wyciszeniu.
export function ustawieniaPowiadomien(db,{zegar=Date.now}={}){
  db.exec('CREATE TABLE IF NOT EXISTS ustawienia_powiadomien(org TEXT NOT NULL,konto TEXT NOT NULL,wersja INTEGER NOT NULL,wyciszone TEXT NOT NULL,zapisano INTEGER NOT NULL,PRIMARY KEY(org,konto)) STRICT')
  const czytaj=db.prepare('SELECT wersja,wyciszone FROM ustawienia_powiadomien WHERE org=? AND konto=?')
  const stan=(org,konto)=>{
    const w=czytaj.get(org,konto)
    return {wersja:w?.wersja??0,wyciszone:w?JSON.parse(w.wyciszone):[]}
  }
  const wyciszona=(org,konto,k)=>!STALE.includes(k)&&stan(org,konto).wyciszone.includes(k)
  return {stan,wyciszona,
    // Liczniki na ekranie głównym i w centrum.
    przefiltruj(k,info,zdarzenia=[]){
      const w=new Set(stan(k.org,k.konto).wyciszone),wynik={...info}
      if(w.has('trener')&&wynik.nowe)wynik.nowe=0
      if(w.has('znajomi')&&wynik.znajomi)wynik.znajomi=0
      if(w.has('treningi'))for(const n of ['odpowiedzi','podTreningami','biegi'])delete wynik[n]
      wynik.spolecznosc=zdarzenia.filter(z=>z.nowa&&!w.has(kategoria(z.typ))).length
      return wynik
    },
    polecenia:{ustawieniaPowiadomien(p,s,q){
      const k=p.kontekst(s),dozwolone=DLA[k.rola]
      wymagaj(dozwolone,403)
      const odczyt=()=>({...stan(k.org,k.konto),kategorie:KATEGORIE.filter(([id])=>dozwolone.includes(id)).map(([id,nazwa])=>({id,nazwa:k.rola==='trener'?'Wiadomości od podopiecznych':nazwa,stala:STALE.includes(id)}))})
      if(!Object.keys(q).length)return odczyt()
      wymagaj(!k.zablokowane,403)
      wymagaj(Object.keys(q).sort().join()==='wersja,wyciszone'&&Array.isArray(q.wyciszone)&&new Set(q.wyciszone).size===q.wyciszone.length&&
        q.wyciszone.every(x=>dozwolone.includes(x)&&!STALE.includes(x)))
      const teraz=stan(k.org,k.konto),nowe=JSON.stringify([...q.wyciszone].sort())
      if(teraz.wersja===q.wersja+1&&JSON.stringify(teraz.wyciszone)===nowe)return odczyt()
      wymagaj(teraz.wersja===q.wersja,409)
      db.prepare('INSERT INTO ustawienia_powiadomien VALUES(?,?,?,?,?) ON CONFLICT(org,konto) DO UPDATE SET wersja=excluded.wersja,wyciszone=excluded.wyciszone,zapisano=excluded.zapisano')
        .run(k.org,k.konto,teraz.wersja+1,nowe,zegar())
      return odczyt()
    }}}
}
