// Odpowiedzi modułu sport-science w kształcie wzorca. Tu nie ma obliczeń: plik woła moduł i przekłada wynik na pola, które liczy też kalkulator referencyjny.
import {zawodnik,ZAWODNICY} from '../dane-probne.mjs'
import {aktywne,dodaj,dzienLokalny} from '../dziennik.mjs'
import {podsumowanie,granice} from '../statystyki.mjs'
import {obciazenieIRegeneracja} from '../obciazenie.mjs'
import {prognozy,prog,trendWydolnosci,biegCiagly} from '../wydolnosc.mjs'
import {analizaTreningu} from '../odcinki.mjs'
export const dane=()=>Object.fromEntries(ZAWODNICY.map(k=>[k,zawodnik(k)]))
export function odpowiedzi(z){
  const a=aktywne(z.zapisy),w=a.wpisy,dzis=z.dzis,{bezDnia,...pominiete}=a.pominiete,[so,sk]=granice('sezon',dzis),[pso,psk]=granice('sezon',dodaj(so,-1))
  const okresy={dzien:granice('dzien',dzis),'7dni':[dodaj(dzis,-6),dzis],'30dni':[dodaj(dzis,-29),dzis],poprzednie30:[dodaj(dzis,-59),dodaj(dzis,-30)],tydzien:granice('tydzien',dzis),miesiac:granice('miesiac',dzis),sezon:[so,sk],poprzedniSezon:[pso,psk],rok:granice('rok',dzis),
    nocZmianyCzasu:['2026-10-25','2026-10-25'],ostatniDzienSezonu:['2026-10-31','2026-10-31'],pierwszyDzienSezonu:['2026-11-01','2026-11-01']}
  const o=obciazenieIRegeneracja({wpisy:w,jednostki:z.jednostki,dzis}),t=trendWydolnosci(w,dzis),g=prog(w,dzis),dlugie=w.filter(x=>x.pomiary?.okrazenia&&x.rodzaj==='Długi')
  return {dziennik:{wAnalizie:w.length,...pominiete},dniNiezgodne:z.zapisy.filter(x=>x.dzien&&x.utc&&x.dzien!==dzienLokalny(x.utc,x.strefa)).length,dzienZagraniczny:w.find(x=>x.id==='ny')?.dzien??null,
    okresy:Object.fromEntries(Object.entries(okresy).map(([n,[od,ko]])=>{const p=podsumowanie(w,od,ko);return [n,{od,do:ko,treningow:p.treningow,biegow:p.biegow,dniAktywnych:p.dniAktywnych,dystans:p.dystans.wartosc,czasCalkowity:p.czasCalkowity.wartosc,czasRuchu:p.czasRuchu.wartosc,
      tempoCalkowite:p.tempoCalkowite.wartosc,tempoWRuchu:p.tempoWRuchu.wartosc,tetnoSrednie:p.tetnoSrednie.wartosc,obciazenie:p.obciazenie.wartosc,srodowiska:Object.fromEntries(Object.entries(p.srodowiska).map(([s,x])=>[s,x.ile]))}]})),
    forma:o.stanFormy==='policzona'?{stan:'policzona',ctl:o.dlugoterminowe.wartosc,atl:o.krotkoterminowe.wartosc,tsb:o.bilans.wartosc,monotonia:o.monotonia.wartosc,strain:o.strain.wartosc}:{stan:o.stanFormy},
    prognozy:Object.fromEntries(prognozy(w,dzis).map(p=>[p.dystans,p.prognoza.wartosc===null?null:{od:p.prognoza.zakres.od,do:p.prognoza.zakres.do,srodek:p.prognoza.wartosc,zDystansu:p.prognoza.zrodlo.match(/wyniku: (.+?) \d+ s/)[1],zDnia:p.prognoza.okres.od}])),
    progowe:g.tempo.wartosc===null?null:{od:g.tempo.zakres.od,do:g.tempo.zakres.do,tempo:g.tempo.wartosc},
    efektywnosc:{punktow:t.punkty.length,trend:t.efektywnosc.wartosc},
    dryfOstatniegoDlugiego:dlugie.length?biegCiagly(dlugie.at(-1)).dryf.wartosc:null,
    interwaly:Object.fromEntries(z.treningi.slice(-6).map(x=>{const i=analizaTreningu(x,z.treningi);return [x.dzien,i.stan!=='policzone'?{powtorzen:i.powtorzenia.length}:{powtorzen:i.powtorzenia.length,tempo:i.tempo.wartosc,rozrzut:i.stabilnosc.wartosc,ostatnieDoPierwszego:i.pierwszeOstatnie.wartosc,wCelu:i.wCelu.wartosc,plan:i.plan?.stan??null,brakuje:i.plan?.brakuje??0}]}))}
}
