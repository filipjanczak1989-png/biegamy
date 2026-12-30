// Jak odpowiedź Wiesława wygląda i brzmi. Silnik oddaje części (fakt, hipoteza, brak, rekomendacja, uwaga, granica), bo na nich stoją kontrole prawdy.
// Człowiek nie potrzebuje ich nazw: „Fakty:”, „Rekomendacja:” i „Granice interpretacji:” brzmiały jak raport programu (Reality Check VI, 29.12.2026).
// Najpierw to, o co pytał, potem możliwe wyjaśnienie i jeden następny krok. Dalsze liczby i zastrzeżenia są pod „Skąd to wiem”.
// Nic nie znika: zdrowie, pilne sprawy, propozycje zmian i każde zdanie o lekarzu albo bólu zostają na wierzchu w całości.
const WIERZCH=/lekarz|psycholog|dietetyk|\b112\b|\b116\b|b[óo]l|duszno|zawrot|zas[łl]ab|zatwierdz|nic si[ęe] nie zmieni|przerwij|wstrzymaj/i,ILE_FAKTOW=3
export const NAZWA_CZESCI=/^(?:\d\. )?(?:Fakty|Hipoteza|Czego brakuje|Rekomendacja|Uwaga|Granice interpretacji): /
export const HIPOTEZA='Możliwe wyjaśnienie'
// Zawodnik dostaje słowa zamiast skrótów z wykresu. Pytanie „co to jest TSB?” zostaje z nazwą, a trener widzi skróty, bo na nich pracuje.
export const bezSkrotow=t=>String(t).replace(/ \((?:CTL|ATL|TSB)\)(?= (?:to dziś |na koniec|[-+]?\d))/g,'').replace(/\bTSB (nie )?jest ujemne/g,(c,nie)=>'Świeżość '+(nie??'')+'jest na minusie')
  .replace(/(Forma(?: dziś| według One)?: )CTL (?=[-+]?\d)/g,'$1').replace(/\bCTL (?=[-+]?\d)/g,'forma ').replace(/\bATL (?=[-+]?\d)/g,'zmęczenie ').replace(/\bTSB (?=[-+]?\d)/g,'świeżość ')
export function poLudzku({czesci,zdrowie=false,pilne=false,propozycja=null}={}){
  if(!czesci?.length)return null
  const kolej=['fakt','hipoteza','brak','rekomendacja','uwaga','granica'],l=kolej.flatMap(r=>czesci.filter(c=>c.rodzaj===r)),glowne=[],szczegoly=[]
  let faktow=0
  for(const c of l){
    const zostaje=zdrowie||pilne||propozycja||WIERZCH.test(c.tekst)||c.rodzaj==='hipoteza'||c.rodzaj==='rekomendacja'||c.rodzaj==='fakt'&&faktow<ILE_FAKTOW
    if(c.rodzaj==='fakt')faktow++
    ;(zostaje?glowne:szczegoly).push(c)
  }
  // Sama informacja, czego brakuje, jest odpowiedzią, a nie dopiskiem.
  if(!glowne.some(c=>c.rodzaj!=='rekomendacja'))glowne.unshift(...szczegoly.splice(0,1))
  return {glowne,szczegoly}
}
// Tekst dla głosu: to, co na wierzchu, bez nazw części. Szczegóły zostają na ekranie.
export function doPrzeczytania(w,{trener=false}={}){
  const x=poLudzku(w)
  const slowa=trener?t=>t:bezSkrotow
  // Te same fakty powiedziane przez model, już sprawdzone przez silnik (czeslaw/rozmowca.mjs).
  if(w?.rozmowa)return w.rozmowa.tekst
  if(!x)return slowa(w?.tresc??'')
  const z=t=>/[.!?…]$/.test(t.trim())?t.trim():t.trim()+'.'
  return x.glowne.map((c,i,l)=>(c.rodzaj==='hipoteza'&&l[i-1]?.rodzaj!=='hipoteza'?HIPOTEZA+'. ':'')+z(slowa(c.tekst))).join(' ')
}
