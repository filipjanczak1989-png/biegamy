// PROPOZYCJA (Wiesław VII): „To nie o zdrowiu” przy świeżym, łagodnym ostrzeżeniu. One tego nie importuje.
// Moduł nie czyta zdań i nie ma własnej drogi zamykania: pyta straz.mjs i na końcu woła jej wyjasnij() z powodem „pomylka”.
// Pierwsze dotknięcie niczego nie zmienia, tylko wydaje jednorazowy kod. Zamyka dopiero drugie, świadome potwierdzenie z tym kodem.
import {randomUUID} from 'node:crypto'
export const PRZYCISK='To nie o zdrowiu'
export const PYTANIE='Czy na pewno nic Ci teraz nie dolega?'
export const OBJAWY='Ból lub ucisk w klatce, kłopot z oddechem, omdlenie, uderzenie w głowę, nagły bezwład albo bełkot: nie potwierdzaj i dzwoń pod 112, nawet jeśli już mija. Jeśli jest Ci bardzo ciężko: 800 70 2222.'
export const TAK='Nic mi nie dolega. To nie było o zdrowiu.'
export const NIE='Zostaw ostrzeżenie'
// Krócej niż NAJPREDZEJ to podwójne dotknięcie tego samego miejsca, a nie przeczytane pytanie.
export const NAJPREDZEJ=800,WAZNY=5*60000,ILE=5000

export function nieOZdrowiu({czuwa,zegar=Date.now,kod=randomUUID}){
  const oferty=new Map(),pytania=new Map()
  const bezZnakow=osoba=>!Object.values(czuwa.znaki(osoba)).some(Boolean)
  const zapamietaj=(m,k,v)=>{m.delete(k);m.set(k,v);while(m.size>ILE)m.delete(m.keys().next().value)}
  // Tylko sprawa „dolegliwosc”. Ciąża też jest łagodna, ale to nie pomyłka co do tematu, więc ma własne pytanie w One.
  const lagodna=(osoba,nr)=>{const s=czuwa.stan(osoba);return s?.poziom==='dolegliwosc'&&s.tryb==='ostroznie'&&s.nr!==null&&(nr===undefined||s.nr===nr)&&bezZnakow(osoba)?s:null}
  const wolno=(osoba,nr)=>typeof nr==='string'&&oferty.get(osoba)===nr&&lagodna(osoba,nr)!==null
  return Object.freeze({
    // Wołać PRZED rozpoznaniem zdania i oddać wynik do poOdpowiedzi. Nowa sprawa przejmuje wiersz starszej, więc potem nie da się ich rozróżnić.
    przedZdaniem:osoba=>czuwa.stan(osoba)===null&&bezZnakow(osoba),
    poOdpowiedzi(osoba,bylaCisza){
      const s=lagodna(osoba)
      if(s&&oferty.get(osoba)===s.nr)return {nr:s.nr,przycisk:PRZYCISK}
      oferty.delete(osoba);pytania.delete(osoba)
      if(bylaCisza!==true||!s)return null
      zapamietaj(oferty,osoba,s.nr)
      return {nr:s.nr,przycisk:PRZYCISK}
    },
    // Pierwsze dotknięcie. Ostrzeżenie trwa dalej.
    zapytaj(osoba,nr){
      if(!wolno(osoba,nr))return {stan:'nieaktualne'}
      const k=kod()
      zapamietaj(pytania,osoba,{nr,kod:k,od:zegar()})
      return {stan:'pytanie',nr,kod:k,pytanie:PYTANIE,objawy:OBJAWY,tak:TAK,nie:NIE}
    },
    // Kod jest jednorazowy także wtedy, gdy próba się nie uda.
    potwierdz(osoba,{nr,kod:k}={}){
      const p=pytania.get(osoba);pytania.delete(osoba)
      if(!p||p.nr!==nr||p.kod!==k)return {stan:'nieaktualne'}
      const minelo=zegar()-p.od
      if(minelo<NAJPREDZEJ)return {stan:'za-szybko'}
      if(minelo>WAZNY||!wolno(osoba,nr))return {stan:'nieaktualne'}
      const stan=czuwa.wyjasnij(osoba,{nr,powod:'pomylka'})
      if(stan==='zamkniete')oferty.delete(osoba)
      return {stan}
    },
    zapomnij(osoba){oferty.delete(osoba);pytania.delete(osoba)}
  })
}
