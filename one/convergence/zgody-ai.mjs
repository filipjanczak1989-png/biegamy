// Zgody na przekazanie danych modelowi AI. Mechanizm jest w Genesis, ten sam co przy danych o zdrowiu: decyduje sama osoba, osobno dla
// każdego celu, wersja to skrót tekstu, który widziała, cofnięcie działa od razu, a historia leży w dzienniku Genesis.
// Tutaj stoi jedno: czy dla danego celu istnieje zatwierdzony tekst. Dziś nie istnieje żaden, więc nikt nie może się zgodzić
// i żadna zgoda nie jest ważna. Tekstów nie wolno dopisać w kodzie: przychodzą z pliku dokumentów wydania, tak jak zgody o zdrowiu.
import {createHash} from 'node:crypto'
import {ZGODY_AI,wymagaj} from '../genesis/zdarzenia.mjs'

// Cel bramy AI → zgoda w Genesis. Kilka celów bramy może wymagać tej samej zgody. Cel bez wpisu nie ma zgody, więc brama go nie przepuści.
export const ZGODA_CELU=Object.freeze({
  'czeslaw':'ai-czeslaw','rozumienie':'ai-czeslaw','wypowiedz':'ai-czeslaw','plan':'ai-plan','analiza-treningu':'ai-analiza','analiza-treningu-z-odczuciami':'ai-analiza','analiza-tetna':'ai-analiza',
  'analiza-regeneracji':'ai-analiza','raport-okresu':'ai-raport','raport-trenera':'ai-raport','analiza-zywienia':'ai-zywienie',
  'posilek-ze-zdjecia':'ai-zdjecia','asystent-studia':'ai-studio'})
const NAGLOWKI=Object.freeze({'ai-czeslaw':'Wiesław','ai-plan':'Generator planów','ai-analiza':'Analizy treningowe','ai-raport':'Raporty',
  'ai-zywienie':'Analizy żywieniowe','ai-zdjecia':'Rozpoznawanie zdjęć','ai-studio':'Asystent studia'})
const skrot=t=>createHash('sha256').update(t).digest('hex').slice(0,16)

// Ten sam układ pliku co ZGODY-ZDROWIE.md: część wspólna, potem rozdział na każdą zgodę. Rozdział musi nazwać dostawcę, bo zgoda na
// „jakiś model” nie jest zgodą. Projekt i miejsca do uzupełnienia nie przechodzą.
export function tekstyAI(tekst){
  wymagaj(typeof tekst==='string'&&!/\bPROJEKT\b/.test(tekst)&&!/\[[^\]]+\](?!\()/.test(tekst),503,'Tekst zgód na AI nie jest zatwierdzony')
  const [wspolna,...rozdzialy]=tekst.trim().split(/\n(?=## )/),zgody={}
  for(const r of rozdzialy){
    const nazwa=/^## (.+)$/m.exec(r)?.[1],zgoda=ZGODY_AI.find(k=>NAGLOWKI[k]===nazwa),bloki=r.trim().split(/\n{2,}/).slice(1)
    wymagaj(zgoda&&!zgody[zgoda]&&/^Zgadzam się/.test(bloki[0]??'')&&/^- Dostawca: \S/m.test(r),503,'Nieczytelny rozdział zgód na AI: '+nazwa)
    zgody[zgoda]={nazwa,oswiadczenie:bloki[0],wersja:skrot(wspolna.trim()+'\n'+r.trim())}
  }
  return Object.freeze({zgody:Object.freeze(zgody)})
}

// tekst: wynik tekstyAI() z zatwierdzonego pliku albo null. Bez tekstu wszystko jest zamknięte.
export function zgodyAI(g,tekst=null){
  const dostepna=zgoda=>!!tekst?.zgody[zgoda]
  const obowiazuje=(z,zgoda)=>dostepna(zgoda)&&z.stan==='udzielona'&&z.wersja===tekst.zgody[zgoda].wersja
  // Czy dane tej osoby wolno w tym celu przekazać modelowi. Zgoda na wcześniejszy tekst nie wystarcza: osoba musi zobaczyć nowy.
  const wazna=(konto,cel)=>{
    const zgoda=Object.hasOwn(ZGODA_CELU,cel)?ZGODA_CELU[cel]:null
    // Genesis zostawia po usuniętym koncie zapis jego zgód pod numerem, którego nic już nie wiąże z osobą. Taka zgoda niczego nie otwiera.
    return !!zgoda&&!g.usuniete(konto)&&obowiazuje(g.zgodyAI(konto)[zgoda],zgoda)
  }
  return {
    dostepna,wazna,
    // Co widzi osoba: tylko zgody, które mają tekst. „do-potwierdzenia” znaczy, że tekst zmienił się od jej decyzji.
    stany(konto){
      const z=g.zgodyAI(konto)
      return Object.fromEntries(ZGODY_AI.filter(dostepna).map(k=>[k,{stan:z[k].stan==='udzielona'&&!obowiazuje(z[k],k)?'do-potwierdzenia':z[k].stan,
        wersja:tekst.zgody[k].wersja,oswiadczenie:tekst.zgody[k].oswiadczenie,kiedy:z[k].czas}]))
    },
    // Osoba zgadza się na dokładnie ten tekst, który jej pokazano. Inna wersja albo zgoda bez tekstu odpada.
    udziel(konto,{zgoda,wersja},klucz){
      wymagaj(ZGODY_AI.includes(zgoda)&&dostepna(zgoda),404,'Tej zgody nie można dziś udzielić')
      wymagaj(wersja===tekst.zgody[zgoda].wersja,409,'Tekst zgody zmienił się w międzyczasie')
      return g.udzielZdrowie(konto,{kategoria:zgoda,wersja},klucz)
    },
    // Cofnąć można zawsze, także zgodę, której tekst już nie obowiązuje albo został wycofany z wydania.
    cofnij(konto,{zgoda},klucz){
      wymagaj(ZGODY_AI.includes(zgoda),404)
      return g.cofnijZdrowie(konto,{kategoria:zgoda},klucz)
    },
    historia:(konto,zgoda)=>g.historiaZgody(konto,{kategoria:zgoda})
  }
}
