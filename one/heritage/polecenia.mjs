// Jedyna lista pól dopuszczonych od klienta. id to cel operacji, nigdy właściciel sesji.
const pola={
  wejdz:'kto kod',wyjdz:'',stan:'',sport:'',logo:'',akcje:'',
  profil:'nazwa widok',cele:'metry sekundy dni',post:'widok tresc',
  komentarz:'tresc',usunKomentarz:'komentarz',zglos:'komentarz powod',
  pojedynek:'dni tryb'
}
const odczyty=new Set(['wejdz','wyjdz','stan','sport','logo','akcje'])
for(const typ of ['usun','cofnij','zapros','rozlacz','akceptuj','obserwuj','przestan','blok',
  'odblokuj','przyjmij','odrzuc','anuluj','przelicz'])pola[typ]=''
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
