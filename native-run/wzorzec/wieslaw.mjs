// NR-01. Zdarzenia semantyczne dla warstwy głosu (Astra III). Tu nie ma syntezy mowy ani gotowych zdań: jest co się stało, kiedy i z jakimi liczbami.
// Wejście: komunikaty silnika ze szczegółów wyniku ({t, a, kod, dane}) i kontekst spoza pomiaru. Wyjście: {zdarzenia, wstrzymane}.
// Silnik odpowiada za stabilizację pomiaru, histerezę i limity na odcinek (kontrakt, sekcja 8). Ta warstwa dokłada filtr bezpieczeństwa i odstęp między powtórzeniami.
// Kontekst: {celZatwierdzony: bool, sygnaly: [{t, rodzaj: 'zdrowie' | 'samopoczucie'}]}. Sygnał działa od swojej chwili do końca treningu.
export const ZDARZENIA=Object.freeze(['start','kilometr','przygotuj-zmiane','poczatek-odcinka','poczatek-interwalu','koniec-interwalu','powyzej-celu','ponizej-celu','w-celu','utrata-gps','powrot-gps','koniec-planu','pauza','wznowienie','przerwa','koniec'])
export const ODSTEP_TEMPA_MS=60000
const NAZWA={kilometr:'kilometr','koniec-odcinka-za':'przygotuj-zmiane',odcinek:'poczatek-odcinka','za-szybko':'powyzej-celu','za-wolno':'ponizej-celu','w-tempie':'w-celu','brak-sygnalu':'utrata-gps','sygnal-wrocil':'powrot-gps','koniec-planu':'koniec-planu',pauza:'pauza',wznowienie:'wznowienie',przerwa:'przerwa',koniec:'koniec'}
// Charakter mówi warstwie głosu, co wolno z tym zrobić: 'zwolnij' to jedyna zachęta do zmiany tempa. 'informacja' nigdy nie jest poleceniem przyspieszenia.
const CHARAKTER={'powyzej-celu':'zwolnij','ponizej-celu':'informacja'}
const TEMPO=['powyzej-celu','ponizej-celu','w-celu']
export function zdarzenia(komunikaty,kontekst={}){
  const sygnal=r=>Math.min(...(kontekst.sygnaly??[]).filter(x=>x.rodzaj===r).map(x=>x.t),Infinity)
  const zdrowie=sygnal('zdrowie'),samopoczucie=sygnal('samopoczucie'),wynik=[{t:0,zdarzenie:'start'}],wstrzymane=[],ostatnie={}
  let mowione=false
  for(const k of komunikaty){
    const z={t:k.t,zdarzenie:NAZWA[k.kod],...(k.dane?{dane:k.dane}:{})}
    if(k.kod==='odcinek'||k.kod==='koniec-planu'){
      if(k.dane?.po==='praca')wynik.push({t:k.t,zdarzenie:'koniec-interwalu',dane:{nr:(k.dane.nr??0)-1||undefined}})
      if(k.dane?.rodzaj==='praca')z.zdarzenie='poczatek-interwalu'
    }
    if(TEMPO.includes(z.zdarzenie)){
      z.charakter=CHARAKTER[z.zdarzenie]??'informacja'
      // Kolejność powodów: zdrowie przed wszystkim. Po sygnale zdrowotnym o tempie nie mówimy wcale, pomiar idzie dalej.
      const powod=k.t>=zdrowie?'sygnał zdrowotny'
        :kontekst.celZatwierdzony===false?'brak zatwierdzonego celu'
        :z.zdarzenie==='ponizej-celu'&&k.t>=samopoczucie?'nietypowe samopoczucie'
        :z.zdarzenie==='ponizej-celu'&&k.dane?.sygnal==='ograniczony'?'niepewny GPS'
        :z.zdarzenie!=='w-celu'&&ostatnie[z.zdarzenie]!==undefined&&k.t-ostatnie[z.zdarzenie]<ODSTEP_TEMPA_MS?'to samo niedawno'
        :z.zdarzenie==='w-celu'&&!mowione?'nie było czego odwoływać':null
      if(powod){wstrzymane.push({...z,powod});continue}
      ostatnie[z.zdarzenie]=k.t;mowione=z.zdarzenie!=='w-celu'
    }
    wynik.push(z)
  }
  return {zdarzenia:wynik,wstrzymane}
}
