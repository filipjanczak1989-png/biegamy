import {kasowanie} from './kasowanie.mjs'
// Terminy usuwania tego, co zapisał Wiesław, pilnowane także wtedy, gdy jest wyłączony albo nie wstał. Te same dni co w jego plikach (niezalezne-one.test.mjs).
const DOBA=86400000
export const TERMINY=Object.freeze({
  czeslaw_rozmowy:['czas<=:t30'],czeslaw_propozycje:["utworzono<=:t30","stan='czeka' AND utworzono<=:t1"],czeslaw_podpowiedzi:['pokazano<=:t60'],czeslaw_zarty:['czas<=:t60']})
export function retencja(db,{zegar=Date.now,ochrona=()=>0}={}){
  const jest=db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?"),kasuj=kasowanie(db)
  let ostatnio=-Infinity
  // Najwyżej raz na minutę. Cofnięty zegar nie blokuje sprzątania.
  return ()=>{
    const teraz=zegar()
    if(teraz>=ostatnio&&teraz-ostatnio<60000)return null
    ostatnio=teraz
    const dni={t1:teraz-DOBA,t30:teraz-30*DOBA,t60:teraz-60*DOBA}
    const n=kasuj(()=>Object.entries(TERMINY).reduce((n,[tabela,warunki])=>jest.get(tabela)?n+warunki.reduce((s,w)=>{const k=/:(t\d+)/.exec(w)[1];return s+Number(db.prepare(`DELETE FROM ${tabela} WHERE ${w}`).run({[k]:dni[k]}).changes)},0):n,0))
    return n+ochrona()
  }
}
