// Głos Czesława: doświadczony trener, który mówi konkretnie, czasem się uśmiechnie i umie powiedzieć „nie wiem”.
// Charakter nie zmienia treści. Fakty, hipotezy i rekomendacje powstają gdzie indziej; tutaj są tylko: powitanie zależne od pory dnia,
// odprawa na dzień dobry (same liczby i nazwy, które pytający i tak widzi na ekranie) oraz puenta, czyli jedno zdanie na koniec.
// Puenta jest osobnym polem odpowiedzi, żeby nikt nie pomylił żartu z danymi. Nie pojawia się przy zdrowiu, zmęczeniu, bólu,
// opuszczonych treningach ani wtedy, gdy Czesław czegoś nie wie. Wybór wariantu jest stały dla danego dnia i osoby, nie losowy.
import {createHash} from 'node:crypto'
import {km,dni} from './lokalne.mjs'

const ile=(n,a,b,c)=>n+' '+(n===1?a:n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?b:c)
const wymien=(l,max=4)=>l.slice(0,max).join(', ')+(l.length>max?' i jeszcze '+(l.length-max):'')
export const pora=godzina=>godzina<5?'noc':godzina<11?'rano':godzina<18?'dzien':'wieczor'
export const powitanie=godzina=>({rano:'Dzień dobry!',dzien:'Cześć!',wieczor:'Dobry wieczór!',noc:'Nie śpisz? Ja też nie.'})[pora(godzina)]

// Kiedy wolno się uśmiechnąć: wzór na treść odpowiedzi i warianty. Kolejność ma znaczenie, pierwsza pasująca reguła wygrywa.
const PUENTY=[
  [/Rekord z tego miesiąca/,['Rekord cieszy. Tylko nie mów, że to zasługa nowych butów.','Taki wynik sam się nie zrobił. Zrobiły go te wszystkie nudne, spokojne kilometry.']],
  [/Wszystko w zakresie i równo/,['Równo jak metronom. Trenerowi możesz powiedzieć, że było ciężko.','Tak wygląda seria, którą pokazuje się innym.']],
  [/Nie opuściłeś żadnego tygodnia/,['Tak się buduje formę: nudno i skutecznie.','Regularność nie wygląda efektownie. Wyniki z niej już tak.']],
  [/^Dziś nie masz treningu w planie\.$/,['Wolne. Regeneracja to też trening, tylko wygodniejszy.','Dzień bez biegania. Nogi powiedzą dziękuję.']],
  [/Kończyłeś szybciej, niż zaczynałeś/,['Zapas na końcu to dobra wiadomość. Zapas na początku byłby jeszcze lepszą.']],
  [/Nikt z zespołu nie wymaga dziś uwagi|Nikt nie wymaga dziś szczególnej uwagi/,['Spokojny dzień. Korzystaj, bo rzadko się zdarza.','Cisza w sygnałach. Podejrzane, ale przyjemne.']]
]
// Tematy, przy których Czesław nie żartuje.
const POWAGA=/zmęczeni|przeciąż|krócej|hrv|tętno|ocena zdrowia|lekarz|niewykonan|przerw|nie wiem|nie mam |za mało|wstrzymana|ból|bol[ąi]/i
export function puenta(wynik,ziarno){
  if(!wynik?.tresc||wynik.zdrowie||wynik.zrodlo!=='lokalna'||POWAGA.test(wynik.tresc))return null
  for(const [wzor,warianty] of PUENTY)if(wzor.test(wynik.tresc))return warianty[createHash('sha256').update(String(ziarno)).digest()[0]%warianty.length]
  return null
}

// Odprawa: co dziś ważne, zanim człowiek o cokolwiek zapyta. Tylko z odczytów osobowości. Brak odczytu to brak zdania, nie domysł.
export function odprawa(osobowosc,ktx,{godzina,propozycji=0}){
  const czesci=[],F=tekst=>czesci.push({rodzaj:'fakt',tekst}),R=tekst=>czesci.push({rodzaj:'rekomendacja',tekst})
  if(osobowosc==='trener'){
    const p=ktx['poranny-przeglad'],z=ktx['zalegle-odpowiedzi']
    if(!p)return null
    if(!p.osob){
      F('Nie masz jeszcze zawodników w zespole.')
    }else{
      const dzis=new Set(p.planDzis.map(a=>a.id)).size
      F(dzis?'Dziś trenuje '+dzis+' z '+ile(p.osob,'zawodnika','zawodników','zawodników')+'.':'Dziś nikt z '+ile(p.osob,'zawodnika','zawodników','zawodników')+' nie ma treningu w planie.')
      F(p.uwaga.length?'Uwagi wymaga '+ile(p.uwaga.length,'osoba','osoby','osób')+': '+wymien(p.uwaga.map(a=>a.nazwa+' ('+a.sygnaly.join(', ')+')'))+'.':'Nikt nie wymaga dziś szczególnej uwagi.')
      const otwarte=[...new Map(p.planWczoraj.filter(a=>a.stan==='brak danych').map(a=>[a.id,a.nazwa])).values()]
      if(otwarte.length)F('Wczorajszy trening bez rozliczenia: '+wymien(otwarte)+'.')
      if(p.starty.length)F('Najbliższe starty: '+wymien(p.starty.map(a=>a.nazwa+', '+a.start+', '+a.dzien),3)+'.')
    }
    if(z?.osoby.length)F('Na Twoją odpowiedź czeka '+ile(z.osoby.length,'osoba','osoby','osób')+': '+wymien(z.osoby.map(a=>a.nazwa))+'.')
    if(propozycji)F('Do Twojej decyzji '+(propozycji===1?'czeka 1 propozycja':'czekają '+ile(propozycji,'propozycja','propozycje','propozycji'))+'.')
    if(p.uwaga.length)R('Zacznij od pierwszej osoby z listy. Szczegóły sygnałów są w Zespole.')
  }else if(osobowosc==='asystent'){
    const p=ktx['plan-tygodnia'],s=ktx['starty'],t=ktx['ostatnie-treningi'],c=ktx['cel-tygodnia']
    if(!p&&!s&&!t)return null
    if(p){
      const dzis=p.jednostki.filter(j=>j.data===p.dzis&&j.stan!=='odpoczynek')
      F(dzis.length?'Dziś w planie: '+dzis.map(j=>j.typ+(j.metry?' '+km(j.metry):'')).join(', ')+'.':'Dziś nie masz treningu w planie.')
    }
    if(t?.tydzienOd&&t.bieg.ile)F('W tym tygodniu masz już '+km(t.bieg.metry??0)+(c?.metry?' z '+km(c.metry)+' celu.':'.'))
    const start=s?.starty.filter(x=>x.dzien>=s.dzis).sort((a,b)=>a.dzien<b.dzien?-1:1)[0]
    if(start)F('Do startu '+start.nazwa+' zostało '+ile(dni(s.dzis,start.dzien),'dzień','dni','dni')+'.')
    if(propozycji)F('Na Twoją decyzję '+(propozycji===1?'czeka 1 propozycja':'czekają '+ile(propozycji,'propozycja','propozycje','propozycji'))+'.')
  }else return null
  if(!czesci.length)return null
  return {tresc:powitanie(godzina)+' '+czesci.map(c=>c.tekst).join(' '),czesci,powitanie:powitanie(godzina)}
}

// Gdy Czesław nie wie, mówi to i podpowiada, o co można go zapytać. Nie zgaduje.
export const NIE_WIEM=Object.freeze({
  asystent:'Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach.',
  trener:'Tego nie ma w danych, do których masz dziś dostęp. Zapytaj, kto wymaga uwagi, kto dziś trenuje albo kto czeka na odpowiedź.',
  recepcjonista:'Tego nie widzę w grafiku ani na liście urządzeń. Znam zajęcia, wolne miejsca, stanowiska i sprzęt.'
})
