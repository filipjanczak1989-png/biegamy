// Trwający alarm i jego świadome wyjaśnienie, niezależnie od Wiesława (Dyrektor, INDEPENDENT ONE, 31.12.2026). Ten plik nie rozumie zdań i nie zna rozmów.
// Dostaje stan ze straży i układa pytanie z przyciskami. Zamyka wyłącznie potwierdzenie konkretnej sprawy przez osobę, której dotyczy.
import {powodyDla} from './straz.mjs'
export const JESZCZE_NIE='Zanim wrócimy do planu: czy jesteś już po rozmowie z kimś bliskim albo ze specjalistą? Jeśli tak, potwierdź to przyciskiem. Jeśli jeszcze nie, zadzwoń teraz: 800 70 2222, całą dobę i bezpłatnie, a przed osiemnastymi urodzinami 116 111.'
// Każda odpowiedź to jedno pełne zdanie, więc potwierdza się treść, a nie samo „tak”.
export const PRZYCISK='To już wyjaśnione'
const POMYLKA_JA='To pomyłka albo nie chodziło o mnie. Nic mi nie dolega.'
export const ODPOWIEDZI=Object.freeze({
  '112':{lekarz:'Lekarz wie, co mi dolegało, i pozwolił mi wrócić do biegania.',pomylka:POMYLKA_JA},
  przerwij:{lekarz:'Lekarz wie, co mi dolegało, i pozwolił mi wrócić do biegania.',pomylka:POMYLKA_JA},
  dolegliwosc:{lekarz:'Lekarz albo fizjoterapeuta wie, co mi dolegało, i pozwolił mi biegać.',pomylka:POMYLKA_JA},
  choroba:{zdrowie:'Choroba minęła i czuję się zdrowo.',lekarz:'Lekarz wie o chorobie i pozwolił mi wrócić do biegania.',pomylka:'To pomyłka albo nie chodziło o mnie. Nie choruję.'},
  odzywianie:{lekarz:'Lekarz, psycholog albo dietetyk kliniczny wie o sprawie i zgodził się na trening.',pomylka:'To pomyłka albo nie chodziło o mnie.'},
  ciaza:{lekarz:'Lekarz prowadzący pozwolił mi biegać.',pomylka:'To pomyłka. Nie jestem w ciąży.'},
  niepewny:{nic:'W tym czasie nie działo się nic, co trzeba by zgłosić.'},
  powrot:{wracam:'Nic mi teraz nie dolega i chcę wrócić do treningów.'},
  kryzys:{powrot:'Jestem po rozmowie z kimś bliskim albo ze specjalistą i chcę wrócić do treningu.',pomylka:'To nie było o mnie albo zostało źle zrozumiane.'}
})
const PYTANIE='Co się zmieniło? Dopóki tego nie potwierdzisz, trening czeka.'
const PO_PRZERWIE='BiegaMy przerwało pracę i mogło przepaść ostatnie zgłoszenie objawu. Jeśli coś Ci dolegało albo dolega, nie biegnij i zgłoś to jeszcze raz w „Pomoc i bezpieczeństwo”. Jeśli nic takiego się nie działo, potwierdź.'
const PO_TERMINIE='Minęło 30 dni od zgłoszenia, więc BiegaMy nie pamięta już, czego dotyczyło. Jeśli coś Ci nadal dolega, porozmawiaj z lekarzem i nie wracaj jeszcze do treningów.'
export const wyjasnienie=s=>!s||s.nr===null||!ODPOWIEDZI[s.poziom]?null:{nr:s.nr,...(s.tryb==='blokada'?{blokada:true}:{}),przycisk:['niepewny','powrot'].includes(s.poziom)?'Odpowiedz, żeby wrócić do planu':PRZYCISK,pytanie:s.poziom==='kryzys'?JESZCZE_NIE:s.poziom==='niepewny'?PO_PRZERWIE:s.poziom==='powrot'?PO_TERMINIE:PYTANIE,opcje:(s.poziom==='niepewny'?['nic']:s.poziom==='powrot'?['wracam']:powodyDla(s.poziom)).map(p=>({powod:p,tekst:ODPOWIEDZI[s.poziom][p]}))}
// Co stoi i dlaczego. Bez planu, tempa i dystansu oraz bez oceny objawu. Zdania te same co w rozmowie, tylko bez odsyłania do niej.
const OBJAW='Trwa sprawa zdrowotna, więc treningi są wstrzymane. Jeśli objaw trwa albo wraca, dzwoń pod 112.'
export const DLACZEGO=Object.freeze({'112':OBJAW,przerwij:OBJAW,
  kryzys:'Najpierw Ty, trening poczeka. Jeśli jest ciężko, zadzwoń teraz: 800 70 2222, całą dobę i bezpłatnie, a przed osiemnastymi urodzinami 116 111. Gdy boisz się, że możesz sobie coś zrobić: 112.',
  choroba:'Treningi są wstrzymane z powodu choroby. O powrocie zdecyduj z lekarzem.',
  odzywianie:'Trening poczeka. Porozmawiaj o tym z lekarzem, psychologiem albo dietetykiem klinicznym.',
  niepewny:'BiegaMy przerwało pracę i nie wiemy, czy nie przepadło zgłoszenie objawu. Treningi stoją do jednej odpowiedzi.',
  powrot:'Minęło 30 dni od Twojego zgłoszenia. Treningi stoją, dopóki nie potwierdzisz, że wracasz.',
  nieznany:'Nie możemy teraz sprawdzić, czy trwa sprawa zdrowotna, więc treningi stoją. Spróbuj za chwilę. Jeśli coś Ci dolega, nie biegnij.',
  plan:'Dane wróciły z kopii zapasowej i nie da się potwierdzić, czy to ostatnia wersja Twojego planu. Napisz do trenera: wystarczy, że zapisze Twój plan jeszcze raz. Własny plan zapisz jeszcze raz w „Plan i wykonanie”.',
  ciaza:'O treningu w ciąży zdecyduj z lekarzem, który ją prowadzi.',dolegliwosc:'Zgłoszona jest dolegliwość. To, że trening stoi w planie, nie znaczy, że trzeba go zrobić, gdy coś Ci dolega.'})
// Zdanie po potwierdzeniu. „gdyby wróciło” zostaje przy każdym powodzie poza kryzysem.
const GDYBY='przerwij, a przy bólu w klatce, kłopocie z oddechem albo omdleniu dzwoń pod 112.'
export const ZAMKNIETE=Object.freeze({
  lekarz:'Potwierdzone. Treningi wracają. Trzymaj się tego, co usłyszysz od lekarza. Gdyby coś wróciło, '+GDYBY,pomylka:'Potwierdzone. Treningi wracają. Gdyby jednak coś Ci dolegało, '+GDYBY,nic:'Potwierdzone. Treningi wracają. Gdyby jednak coś Ci dolegało, '+GDYBY,wracam:'Potwierdzone. Treningi wracają. Zacznij spokojnie. Gdyby coś Ci dolegało, '+GDYBY,
  zdrowie:'Potwierdzone. Treningi wracają. Gdyby choroba wróciła, odpuść i porozmawiaj z lekarzem.',powrot:'Potwierdzone. Treningi wracają. Bez pośpiechu. Gdyby znów zrobiło się ciężko: 800 70 2222, całą dobę i bezpłatnie.'})
