// Jedna tożsamość prezentacyjna. Nigdy nie przetwarzamy nią historii ani imion ludzi.
export const IMIE='Wiesław'
export const ODMIANA=Object.freeze({
  mianownik:IMIE,dopelniacz:IMIE+'a',celownik:IMIE+'owi',biernik:IMIE+'a',
  narzednik:IMIE+'em',miejscownik:IMIE+'ie',wolacz:IMIE+'ie'
})
export const ZDROBNIENIA=Object.freeze(['Wiesiek','Wiesiu'])
export const ZWROTY=Object.freeze([IMIE,ODMIANA.wolacz,...ZDROBNIENIA,'Wieśku',
  'Panie '+ODMIANA.wolacz,'Trenerze','Trenerze '+ODMIANA.wolacz])
// Reguła silnika II, rozszerzona o pełne zwroty i formy na końcu pytania.
// Wyłącznie dla roboczej kopii. Ani historii, ani nazw osób nie przepuszczamy przez tę funkcję.
const formy=[...ZWROTY,'wiechu','czeslawie','czeslaw','czesiu']
  .sort((a,b)=>b.length-a.length)
  .map(s=>s.toLowerCase().replaceAll('ł','l').replaceAll('l','[lł]').replaceAll('ś','[sś]').replaceAll(' ','\\s+')).join('|')
const poczatek=new RegExp('^\\s*(?:'+formy+')(?=$|[\\s,!:.…?])[\\s,!:.…]*','iu')
const koniec=new RegExp('(?:,\\s*(?:'+formy+')|\\s+(?:wiesiu|wiesiek|wie[sś]ku|wies[lł]awie|czes[lł]awie|czesiu|trenerze))\\s*([?!.]*)\\s*$','iu')
export function bezZwrotu(tekst){
  const wynik=tekst.replace(poczatek,'').replace(koniec,'$1').trim()
  return /[^?!.\s]/.test(wynik)?wynik:'cześć'
}
