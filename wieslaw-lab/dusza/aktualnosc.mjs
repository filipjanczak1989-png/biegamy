// Aktualność wspomnień. Są rzeczy, których ma się naraz jedną: miejsce zamieszkania, praca, trener, cel startowy. Gdy rozmówca mówi, że się zmieniły,
// stary wpis nie znika i nie udaje aktualnego: przechodzi do „dawnych” z datą końca. Do modelu idzie tylko na wprost zadane pytanie o przeszłość.
// Poprawka pomyłki („jednak”, „pomyliłem się”) to co innego: błędna wartość nigdy nie była prawdą i nie zostaje w dawnych (patrz pamiec.mjs).
import {plask} from './tekst.mjs'
export const DAWNE_DNI=730,SPRAWDZ_PO=365
const DNI_TYGODNIA=/\b(poniedzial\w*|wtor\w*|srod\w*|czwart\w*|piat\w*|sobot\w*|niedziel\w*|weekend\w*|dzis\w*|jutro|nocy|domu)\b/
const DODATKOWO=/\b(tez|takze|dodatkowo|dorabiam|na boku|czasem|w zastepstwie|druga praca|pomagam)\b/
export const TEMATY=Object.freeze({
  mieszkanie:{nazwa:'miejsce zamieszkania',jest:/\b(mieszkam|przeprowadzil\w+ sie|przenioslem sie|przenioslam sie|wprowadzil\w+ sie|zamieszkal\w+)\b/,nazwany:true,
    koniec:/\b(nie mieszkam (juz )?|juz nie mieszkam|wyprowadzil\w+ sie)\b/,pyta:/\b(mieszka\w*|adres\w*|miast\w*|przeprowadz\w*)\b/},
  praca:{nazwa:'praca',jest:/\b(pracuje (teraz |obecnie |od \w+ )?(jako|w|we|dla|na|przy)|zatrudnil\w+ sie|(mam|dostal\w+|zaczal\w*|zaczel\w*) (nowa )?prace (jako|w|we|na|przy))\b/,
    koniec:/\b(nie pracuje (juz )|juz nie pracuje|zwolnil\w+ sie|rzucil\w+ prace|odszedlem z pracy|odeszlam z pracy|zmienil\w+ prace)\b/,pyta:/\b(prac\w*|zawod(em|owo)|firm\w*)\b/},
  trener:{nazwa:'trener',jest:/\b(mo(j|ja|im) (nowy |nowa |nowym )?(trener\w*)|trenuje mnie|nowym trenerem)\b/,
    koniec:/\b(nie mam (juz )?trener\w*|juz nie mam trener\w*|zmienil\w+ trener\w*|rozstalem sie z trener\w*|rozstalam sie z trener\w*|nie trenuje mnie juz|juz mnie nie trenuje)\b/,pyta:/\b(trener\w*|trenowal\w*)\b/},
  cel:{nazwa:'cel',jest:/\b(mo(j|im) (nowy |nowym |glowny |glownym )?cel(em)? (to|jest|na)|cel to|celuje w|przygotowuje sie do|szykuje sie (do|na))\b/,
    koniec:/\b(juz nie celuje|nie celuje juz|rezygnuje z|odpuszczam (maraton|polmaraton|start|cel)|cel (jest )?(juz )?nieaktualny|cel osiagniety|mam to za soba)\b/,pyta:/\b(cel\w{0,3}|celowa\w*|maraton\w*|przygotow\w*)\b/}
})
const maNazwe=t=>/\s(w|we|do|na|pod|kolo)\s+(\p{L}+\s+)?\p{Lu}/u.test(t)
// Temat jednego zdania w czasie teraźniejszym. null: rzecz, których można mieć wiele (zwierzęta, płyty, upodobania).
export function temat(tresc){
  const k=plask(tresc)
  if(DODATKOWO.test(k)||/\bpracowal\w*|\bmieszkal(em|am)\b/.test(k))return null
  for(const [n,t] of Object.entries(TEMATY)){
    if(!t.jest.test(k)||t.koniec.test(k)&&n!=='mieszkanie')continue
    if(t.nazwany&&!maNazwe(tresc))continue
    if(n==='praca'&&/\bpracuje (w|we|na)\b/.test(k)&&DNI_TYGODNIA.test(k)&&!/\p{Lu}/u.test(tresc.slice(1)))continue
    return n
  }
  return null
}
// Zdanie, które kończy starą rzecz („zmieniłem pracę”, „nie mam już trenera”). Pytanie, przypuszczenie i cudza sprawa niczego nie kończą.
export const niepewne=t=>/\?|\b(gdybym|gdyby|chyba|moze|mysle o|zastanawiam|chcialbym|chcialabym|planuje|zamierzam|(mowi\w*|twierdzi\w*|mysli|pytal\w*|uwaza),? ze|podobno|snilo|prawie|zartuje|zalozmy|udaje,? ze)\b/.test(plask(t))
export const oZmianie=t=>Object.values(TEMATY).some(x=>x.koniec.test(plask(t)))
export function konczy(tekst){
  const k=plask(tekst)
  if(niepewne(tekst))return []
  return Object.entries(TEMATY).filter(([,t])=>t.koniec.test(k)).map(([n])=>n)
}
// Czego z przeszłości dotyczy pytanie („gdzie mieszkałem wcześniej?”, „kto mnie kiedyś trenował?”).
export function pytaODawne(tekst){
  const k=plask(tekst)
  if(!/\b(kiedys|wczesniej|poprzedni\w*|przedtem|dawniej|dawn\w+|star(y|a|e|ej|ego|ym) (prac\w*|cel\w*|trener\w*|mieszkani\w*|adres\w*)|bylem|bylam|byl(y|a) trener\w*|mieszkal\w*|pracowal\w*|trenowal\w*|celowal\w*|przed przeprowadzka)\b/.test(k))return []
  return Object.entries(TEMATY).filter(([,t])=>t.pyta.test(k)).map(([n])=>n)
}
export const doSprawdzenia=(w,t)=>w.stan==='aktywne'&&w.rodzaj!=='epizod'&&Boolean(temat(w.tresc))&&t-(w.potwierdzono??w.zmiana)>SPRAWDZ_PO*864e5
