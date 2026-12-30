// Centrum analiz: jeden zestaw danych dla ekranu zawodnika i trenera. Składa wyniki modułu; nie liczy niczego samo.
// Liczy się po stronie serwera, tak jak analiza One (forma.mjs korzysta z reguł wspólnych spoza katalogu przeglądarki).
import {aktywne,dodaj,WERSJA} from './dziennik.mjs'
import {podsumowanie,szereg,wobecPoprzedniego,wobecPoprzedniegoSezonu,granice,SKALE} from './statystyki.mjs'
import {obciazenieIRegeneracja} from './obciazenie.mjs'
import {prognozy,prog,trendWydolnosci,tempoDoTetna,biegCiagly} from './wydolnosc.mjs'
import {analizaTreningu} from './odcinki.mjs'
import {daneDlaWieslawa} from './wieslaw.mjs'
import {okresStory,sprawdziany,kartaInterwalow} from './most.mjs'
import {zbuduj} from '../sports-story/prezentacje.mjs'
const ILE={dzien:28,tydzien:16,miesiac:12,sezon:4,rok:4}
export function okresDowolny({zapisy,jednostki=[]},od,koniec){
  const w=aktywne(zapisy).wpisy
  return {podsumowanie:podsumowanie(w,od,koniec,{jednostki}),porownanie:wobecPoprzedniego(w,od,koniec,{jednostki})}
}
export function centrum({zapisy,jednostki=[],treningi=[],regeneracja=null,odczucia=null,dzis,nazwa=null,opis=null}){
  const a=aktywne(zapisy),w=a.wpisy,[so]=granice('sezon',dzis),[tod]=granice('tydzien',dzis)
  const o=obciazenieIRegeneracja({wpisy:w,jednostki,dzis,regeneracja,odczucia}),s=sprawdziany(w,dodaj(dzis,-182),dzis)
  const ciagle=w.filter(x=>x.pomiary?.okrazenia&&x.dzien>=dodaj(dzis,-89)).slice(-12).map(x=>({id:x.dostawca+'/'+x.id,dzien:x.dzien,rodzaj:x.rodzaj,metry:x.metry,...biegCiagly(x)}))
  const sesje=[...treningi].filter(t=>t.dzien<=dzis).sort((x,y)=>x.dzien<y.dzien?-1:1),analizy=sesje.slice(-8).map(t=>analizaTreningu(t,sesje))
  return {wersja:WERSJA,dzis,zawodnik:{nazwa,opis},dziennik:{zapisow:zapisy.length,wAnalizie:w.length,pominiete:a.pominiete,doSprawdzenia:a.doSprawdzenia,od:w[0]?.dzien??null,do:w.at(-1)?.dzien??null},
    przeglad:{tydzien:podsumowanie(w,tod,dzis,{jednostki}),dni28:podsumowanie(w,dodaj(dzis,-27),dzis,{jednostki}),wobec28:wobecPoprzedniego(w,dodaj(dzis,-27),dzis),sezon:podsumowanie(w,so,dzis,{jednostki}),wobecSezonu:wobecPoprzedniegoSezonu(w,dzis)},
    statystyki:Object.fromEntries(SKALE.map(k=>[k,szereg(w,{skala:k,dzis,ile:ILE[k],jednostki})])),
    obciazenie:o,
    forma:{trend:trendWydolnosci(w,dzis),tempoDoTetna:tempoDoTetna(w,dzis),prog:prog(w,dzis),prognozy:prognozy(w,dzis),ciagle},
    interwaly:analizy,
    wieslaw:daneDlaWieslawa({zapisy,jednostki,treningi,regeneracja,odczucia,dzis}),
    story:{prezentacje:{sezon:zbuduj('sezon',{okres:okresStory(w,so,dzis,{nazwa:'Sezon'}),rekordy:s.rekordy}),forma:zbuduj('forma',{okres:okresStory(w,dodaj(dzis,-89),dzis),sprawdziany:s.sprawdziany}),dni30:zbuduj('dni30',{okres:okresStory(w,dodaj(dzis,-29),dzis)})},
      karty:{tydzien:{okres:okresStory(w,tod,dodaj(tod,6),{nazwa:'Mój tydzień',poprzedni:false})},miesiac:{okres:okresStory(w,dodaj(dzis,-29),dzis,{nazwa:'Ostatnie 30 dni',poprzedni:false})},...(analizy.at(-1)?.stan==='policzone'?{interwaly:kartaInterwalow(analizy.at(-1))}:{})}}}
}
