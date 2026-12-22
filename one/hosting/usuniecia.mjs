import {createHash,createHmac,timingSafeEqual} from 'node:crypto'

// Rejestr usuniętych kont. Kopia zapasowa pamięta osoby, które usunęły konto po jej wykonaniu. Rejestr mówi, kogo trzeba
// usunąć ponownie, zanim ktokolwiek odczyta odtworzone dane. Nie jest częścią żadnej kopii bazy.
//
//   wpis      odcisk numeru konta i dzień. Numer konta jest losowy, a odcisk powstaje z kluczem serwera, więc rejestr nie zawiera
//             żadnych numerów, nazw ani adresów. Bez klucza i bez starej kopii nie wskazuje nikogo.
//   głowa     liczba wpisów i skrót łańcucha po całej liście. Brak, zmiana albo przestawienie wpisu daje inny skrót.
//   podstawa  głowa z chwili ostatniego skrócenia rejestru. Kopii starszej niż ten dzień nie wolno już odtworzyć.
//   świadek   sama głowa, zapisana w innym miejscu niż rejestr. Mówi, czy rejestr, który mamy w ręku, jest najnowszy.
//   podpis    HMAC kluczem serwera. Bez niego każdy, kto może pisać w drugiej lokalizacji, podłożyłby własny rejestr.
const ZERO='0'.repeat(64),HEX=/^[0-9a-f]{64}$/,DZIEN=/^\d{4}-\d\d-\d\d$/
export const dzien=ms=>new Date(ms).toISOString().slice(0,10)
export const odcisk=(konto,klucz=null)=>(klucz?createHmac('sha256',klucz):createHash('sha256')).update('konto\n'+konto).digest('hex')
const POCZATEK={numer:0,skrot:ZERO,dzien:null}
// W pamięci rejestr to lista wpisów z podstawą obok. Lista bez podstawy zaczyna się od zera.
export const rejestrZ=(wpisy,podstawa=POCZATEK)=>Object.defineProperty([...wpisy],'podstawa',{value:podstawa})
export const pusty=()=>rejestrZ([])
export const podstawa=r=>r.podstawa??POCZATEK
const ogniwo=(skrot,u)=>createHash('sha256').update(skrot+'\n'+u.odcisk+'\n'+u.dzien).digest('hex')
export const poprawnaGlowa=g=>!!g&&Number.isSafeInteger(g.numer)&&g.numer>=0&&typeof g.skrot==='string'&&HEX.test(g.skrot)
export const poprawnaPodstawa=p=>poprawnaGlowa(p)&&(p.dzien===null||DZIEN.test(p.dzien))
export const poprawnyRejestr=r=>Array.isArray(r)&&poprawnaPodstawa(podstawa(r))&&
  r.every(u=>typeof u?.odcisk==='string'&&HEX.test(u.odcisk)&&typeof u.dzien==='string'&&DZIEN.test(u.dzien))
// Głowa po pierwszych n wpisach. Bez n: bieżąca.
export function glowaPo(r,n=r.length){
  const p=podstawa(r)
  return {numer:p.numer+n,skrot:r.slice(0,n).reduce(ogniwo,p.skrot)}
}
export const glowa=r=>glowaPo(r)
// Czy rejestr zawiera wszystko, co widział świadek, w tej samej kolejności.
export function obejmuje(r,g){
  if(!poprawnaGlowa(g))return false
  const n=g.numer-podstawa(r).numer
  return n>=0&&n<=r.length&&glowaPo(r,n).skrot===g.skrot
}
// Dopisuje nowe usunięcia na końcu. Istniejących nie rusza, bo ich kolejność jest częścią dowodu.
// Przyjmuje listę z bazy ({konto,czas}). Wpisów sprzed podstawy nie przywraca: ich termin minął.
export function dopisz(r,lista,klucz=null){
  const od=podstawa(r),znane=new Set(r.map(u=>u.odcisk)),nowe=[]
  for(const {konto,czas} of [...lista].sort((a,b)=>a.czas-b.czas||(a.konto<b.konto?-1:1))){
    const u={odcisk:odcisk(konto,klucz),dzien:dzien(czas)}
    if(znane.has(u.odcisk)||od.dzien!==null&&u.dzien<od.dzien)continue
    znane.add(u.odcisk)
    nowe.push(u)
  }
  return rejestrZ([...r,...nowe],od)
}
// Skrócenie po terminie: znikają wpisy sprzed podanego dnia, a łańcuch i świadek zostają ważne.
export function skroc(r,granica){
  let n=0
  while(n<r.length&&r[n].dzien<granica)n++
  return n?rejestrZ(r.slice(n),{...glowaPo(r,n),dzien:granica}):r
}
// Dwa egzemplarze tego samego rejestru: dłuższy musi zawierać krótszy. Inaczej pochodzą z różnych serwerów albo ktoś coś zmienił.
export function nowszy(a,b){
  const [dl,kr]=glowa(a).numer>=glowa(b).numer?[a,b]:[b,a]
  return obejmuje(dl,glowa(kr))?dl:null
}

// Zapis głowy do przepisania przez człowieka albo do treści powiadomienia: "17:abc…".
export const napis=g=>g.numer+':'+g.skrot
export function zNapisu(t){
  const m=/(?:^|\s)(\d{1,9}):([0-9a-f]{64})(?:\s|$)/.exec(String(t??''))
  return m?{numer:Number(m[1]),skrot:m[2]}:null
}
// Klucz kopii: 32 bajty. Leży na serwerze poza katalogiem kopii, a drugi egzemplarz w zestawie awaryjnym Filipa.
export const podpisz=(klucz,co,tresc)=>createHmac('sha256',klucz).update(co+'\n'+tresc).digest('hex')
export function zgodnyPodpis(klucz,co,tresc,podpis){
  if(typeof podpis!=='string'||!HEX.test(podpis))return false
  return timingSafeEqual(Buffer.from(podpis,'hex'),Buffer.from(podpisz(klucz,co,tresc),'hex'))
}
export function kluczKopii(tekst){
  const t=String(tekst??'').trim()
  if(!HEX.test(t))throw Object.assign(Error('Klucz kopii to 64 znaki szesnastkowe'),{kod:503})
  return Buffer.from(t,'hex')
}
