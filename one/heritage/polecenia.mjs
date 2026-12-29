// Jedyna lista pól dopuszczonych od klienta. id to cel operacji, nigdy właściciel sesji.
const pola={
  wejdz:'kto kod',wyjdz:'',stan:'',strona:'lista szukaj po id',starty:'',zatwierdzImport:'id klucz plan wersja',sport:'',logo:'',akcje:'',
  profil:'nazwa widok kolekcja',cele:'metry sekundy dni',post:'widok tresc',edytuj:'tresc rewizja widok',reakcja:'brawo',
  udostepnij:'wersja zgoda pola widok',poprawWynik:'wersja',zostawWynik:'wersja',komentarz:'tresc',usunKomentarz:'komentarz',zglos:'komentarz powod',
  pojedynek:'dni tryb zgoda',przyjmij:'zgoda'
}
const odczyty=new Set(['strona','starty','zatwierdzImport','wejdz','wyjdz','stan','sport','logo','akcje'])
for(const typ of ['usun','cofnij','zapros','rozlacz','akceptuj','obserwuj','przestan','blok',
  'odblokuj','wycofajZgode','odrzuc','anuluj','przelicz'])pola[typ]=''
export function polecenie(q){
  const blad=()=>{throw Object.assign(Error('Poza kontraktem Heritage'),{kod:400})}
  if(!q||typeof q.typ!=='string'||!Object.hasOwn(pola,q.typ))blad()
  const dozwolone=new Set(['typ',...pola[q.typ].split(' ').filter(Boolean)])
  if(!odczyty.has(q.typ)){
    dozwolone.add('klucz')
    if(!['profil','cele','post'].includes(q.typ))dozwolone.add('id')
    else if(q.id===null)dozwolone.add('id')
  }
  for(const k of Object.keys(q))if(!dozwolone.has(k))blad()
  return q
}

// Granica dla routera One. Sesja jest nieprzezroczystym uchwytem serwera.
// Rewizja związana przy logowaniu nie może się zmienić w trakcie zapisu.
export function bramaSpolecznosci(grupa,autoryzuj){
  return function wykonaj(sesja,q){
    polecenie(q)
    if(odczyty.has(q.typ)&&q.typ!=='stan')throw Object.assign(Error('Poza tablicą'),{kod:400})
    function tozsamosc(){
      const k=autoryzuj(sesja)
      if(!k||k.rewizja!==k.rewizjaSesji||!Number.isSafeInteger(k.rewizja)||k.rewizja<0||
        !Array.isArray(k.prawa)||!k.prawa.includes('spolecznosc')||
        ![k.org,k.konto,k.uzytkownik].every(x=>typeof x==='string'&&/^[a-z0-9_-]{1,48}$/.test(x))){
        throw Object.assign(Error('Sesja niedostępna'),{kod:403})
      }
      return [k.org,k.konto,k.uzytkownik,k.rewizja]
    }
    const zakres=tozsamosc()
    const sprawdz=()=>{
      if(JSON.stringify(zakres)!==JSON.stringify(tozsamosc()))throw Object.assign(Error('Zmiana sesji'),{kod:403})
    }
    const p={org:zakres[0],kto:zakres[1],sesja,sprawdz}
    const wynik=q.typ==='stan'?grupa.czytaj(p):grupa.zmien(p,q)
    sprawdz()
    return wynik
  }
}
