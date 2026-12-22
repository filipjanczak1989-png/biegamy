import {createHash,createHmac,timingSafeEqual} from 'node:crypto'

// Rejestr usuniętych kont i jego świadek.
//
// Kopia zapasowa pamięta osoby, które usunęły konto po jej wykonaniu. Odtworzona bez aktualnego rejestru przywróciłaby je
// do życia, a nikt by tego nie zauważył. Dlatego:
//   rejestr  lista, do której można tylko dopisywać: losowy numer konta i czas. Bez nazw i bez powiązań z osobą,
//   głowa    liczba pozycji i skrót łańcucha po całej liście. Zmiana, brak albo przestawienie pozycji daje inny skrót,
//   świadek  sama głowa zapisana w innym miejscu niż rejestr. Mówi, czy rejestr, który mamy w ręku, jest najnowszy,
//   podpis   HMAC kluczem serwera. Bez niego każdy, kto może pisać w drugiej lokalizacji, podłożyłby własną kopię albo rejestr.
const ZERO='0'.repeat(64)
const ogniwo=(skrot,u)=>createHash('sha256').update(skrot+'\n'+u.konto+'\n'+u.czas).digest('hex')
export const glowa=lista=>({numer:lista.length,skrot:lista.reduce(ogniwo,ZERO)})
export const poprawnaGlowa=g=>!!g&&Number.isSafeInteger(g.numer)&&g.numer>=0&&typeof g.skrot==='string'&&/^[0-9a-f]{64}$/.test(g.skrot)
// Zapis do przepisania przez człowieka albo do treści powiadomienia: "17:abc…".
export const napis=g=>g.numer+':'+g.skrot
export function zNapisu(t){
  const m=/(?:^|\s)(\d{1,9}):([0-9a-f]{64})(?:\s|$)/.exec(String(t??''))
  return m?{numer:Number(m[1]),skrot:m[2]}:null
}
// Czy lista zawiera wszystko, co widział świadek, w tej samej kolejności.
export const obejmuje=(lista,g)=>poprawnaGlowa(g)&&g.numer<=lista.length&&glowa(lista.slice(0,g.numer)).skrot===g.skrot
// Dopisuje nowe pozycje na końcu. Istniejących nie rusza, bo ich kolejność jest częścią dowodu.
export function dopisz(lista,nowe){
  const znane=new Set(lista.map(u=>u.konto))
  return [...lista,...nowe.filter(u=>!znane.has(u.konto)).sort((a,b)=>a.czas-b.czas||a.konto.localeCompare(b.konto)).map(({konto,czas})=>({konto,czas}))]
}

// Klucz kopii: 32 bajty. Leży na serwerze poza katalogiem kopii, a drugi egzemplarz w zestawie awaryjnym Filipa.
export const podpisz=(klucz,co,tresc)=>createHmac('sha256',klucz).update(co+'\n'+tresc).digest('hex')
export function zgodnyPodpis(klucz,co,tresc,podpis){
  if(typeof podpis!=='string'||!/^[0-9a-f]{64}$/.test(podpis))return false
  return timingSafeEqual(Buffer.from(podpis,'hex'),Buffer.from(podpisz(klucz,co,tresc),'hex'))
}
export function kluczKopii(tekst){
  const b=/^[0-9a-f]{64}$/.test(String(tekst??'').trim())?Buffer.from(String(tekst).trim(),'hex'):null
  if(!b)throw Object.assign(Error('Klucz kopii to 64 znaki szesnastkowe'),{kod:503})
  return b
}
