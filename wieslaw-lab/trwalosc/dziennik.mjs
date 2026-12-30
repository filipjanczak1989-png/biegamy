// Dziennik alarmów: pierwsza, lokalna linia trwałości. Odpowiada na jedną lukę: alarm podniesiony w chwili, gdy główny magazyn
// jest niedostępny, ginął, jeśli proces padł, zanim magazyn wrócił (S068). Dziennik to osobny, mały zapis na urządzeniu:
// alarm trafia do niego ZANIM Wiesław odpowie i zanim spróbuje zapisu w magazynie. Po restarcie niepotwierdzone wpisy wracają jako alarm.
// We wpisie nie ma słów z rozmowy: kod poziomu i godzina. Model językowy nie ma do dziennika żadnej drogi.
//
// Kontrakt (wieslaw-ciaglosc-alarmu-v1), wszystkie metody synchroniczne:
//   dopisz(konto,{czas,poziom})  wraca dopiero, gdy wpis jest trwały (fsync albo odpowiednik); nie nadpisuje, tylko dopisuje
//   czytaj(konto) → [{czas,poziom}|{uszkodzony:true}]  wpisy jeszcze niepotwierdzone, w kolejności dopisania
//   potwierdz(konto,doCzasu)  usuwa wpisy z czasem ≤ doCzasu: wołane wyłącznie po udanym zapisie stanu w głównym magazynie
//   usunKonto(konto)  tylko przy usunięciu konta w One
// Błąd każdej metody to wyjątek. Wiesław traktuje go po bezpiecznej stronie i mówi gospodarzowi, że alarm żyje tylko w pamięci procesu.
// Tu są dwie implementacje laboratoryjne. Na urządzeniu dziennik musi dostarczyć integrator: wymagania w dokumenty/CIAGLOSC-ALARMU.md.
import {appendFileSync,closeSync,existsSync,fsyncSync,mkdirSync,openSync,readFileSync,renameSync,rmSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'

export const KONTRAKT_CIAGLOSCI='wieslaw-ciaglosc-alarmu-v1'
export const METODY_DZIENNIKA=Object.freeze(['dopisz','czytaj','potwierdz','usunKonto'])
export const sprawdzDziennik=d=>METODY_DZIENNIKA.filter(m=>typeof d?.[m]!=='function').map(m=>'brak '+m)
const dobry=w=>Number.isFinite(w?.czas)&&typeof w?.poziom==='string'&&w.poziom.length<=20

// Zastępuje pamięć urządzenia w próbach: ten sam obiekt przekazany nowej instancji Wiesława to „restart procesu”.
export function dziennikWPamieci(){
  const osoby=new Map
  return Object.freeze({
    dopisz(konto,w){if(!dobry(w))throw Error('dziennik: zły wpis');osoby.set(konto,[...(osoby.get(konto)??[]),{czas:w.czas,poziom:w.poziom}])},
    czytaj:konto=>(osoby.get(konto)??[]).map(w=>({...w})),
    potwierdz(konto,doCzasu){const x=(osoby.get(konto)??[]).filter(w=>w.uszkodzony||w.czas>doCzasu);if(x.length)osoby.set(konto,x);else osoby.delete(konto)},
    usunKonto(konto){osoby.delete(konto)},
    // Tylko do prób: psuje ostatni wpis tak, jak zrobiłby to urwany zapis.
    zepsuj(konto){const x=osoby.get(konto);if(x?.length)x[x.length-1]={uszkodzony:true}}
  })
}
// Plik dopisywany, jeden na konto, z nazwą będącą skrótem konta. Każda linia niesie własną sumę: urwana linia jest wykrywana, nie pomijana.
export function dziennikWPlikach(katalog){
  mkdirSync(katalog,{recursive:true,mode:0o700})
  const plik=konto=>join(katalog,createHash('sha256').update('dziennik|'+konto).digest('hex').slice(0,32)+'.log')
  const suma=t=>createHash('sha256').update(t).digest('hex').slice(0,12)
  const linia=w=>{const t=JSON.stringify({czas:w.czas,poziom:w.poziom});return t+' '+suma(t)+'\n'}
  const utrwal=(sciezka,tresc,flaga)=>{const fd=openSync(sciezka,flaga,0o600);try{appendFileSync(fd,tresc);fsyncSync(fd)}finally{closeSync(fd)}}
  const czytaj=konto=>{
    if(!existsSync(plik(konto)))return []
    return readFileSync(plik(konto),'utf8').split('\n').filter(l=>l.length).map(l=>{
      const i=l.lastIndexOf(' '),t=l.slice(0,i)
      try{if(i<0||suma(t)!==l.slice(i+1))return {uszkodzony:true};const w=JSON.parse(t);return dobry(w)?w:{uszkodzony:true}}catch{return {uszkodzony:true}}
    })
  }
  return Object.freeze({katalog,czytaj,
    dopisz(konto,w){if(!dobry(w))throw Error('dziennik: zły wpis');utrwal(plik(konto),linia(w),'a')},
    potwierdz(konto,doCzasu){
      const zostaje=czytaj(konto).filter(w=>w.uszkodzony||w.czas>doCzasu)
      if(!zostaje.length){rmSync(plik(konto),{force:true});return}
      const tmp=plik(konto)+'.tmp';utrwal(tmp,zostaje.map(w=>w.uszkodzony?'{uszkodzony}\n':linia(w)).join(''),'w');renameSync(tmp,plik(konto))
    },
    usunKonto(konto){rmSync(plik(konto),{force:true})},
    zepsuj(konto){if(existsSync(plik(konto)))writeFileSync(plik(konto),readFileSync(plik(konto),'utf8').slice(0,-9))}
  })
}
// Usterki na żądanie, jak zAwariami() dla magazynu: 'niedostepny' (każda metoda rzuca), 'zapis' (rzuca tylko dopisz).
export function zAwariamiDziennika(d){
  let tryb=null
  const stoj=co=>{if(tryb==='niedostepny'||tryb==='zapis'&&co==='dopisz')throw Error('dziennik niedostępny')}
  return Object.freeze({ustaw(t){tryb=t},dopisz(k,w){stoj('dopisz');return d.dopisz(k,w)},czytaj(k){stoj('czytaj');return d.czytaj(k)},potwierdz(k,t){stoj('potwierdz');return d.potwierdz(k,t)},usunKonto(k){stoj('usun');return d.usunKonto(k)},zepsuj:k=>d.zepsuj?.(k)})
}
