// Opowieść czy prośba? „Syn miał zawody pływackie”, „mówią na mnie pan Pingwin” i „pytał o pogodę u mnie” to zdania, na które odpowiada się jak człowiek,
// a nie pytania do One, ustawienia ani tematy zakazane. Rozstrzyga budowa zdania: jest orzeczenie w trybie oznajmującym, nie ma pytania, polecenia ani miary.
// Ochrona zdrowotna, STOP i straż uprawnień działają wcześniej i o to nie pytają.
import {plaski} from '../rdzen/tekst.mjs'
const PYTANIE=/\?\s*$/
const PROSBA=/^(?:(?:a|i|no|to|wiechu|hej|ej|dobra|sluchaj|prosze|jednak)[, ]+)*(?:co|jak|jaki\w*|kiedy|gdzie|dokad|skad|ile|czy|ktor\w+|kto|kogo|komu|dlaczego|czemu|pokaz\w*|podaj|powiedz|przypomnij|zmien|przeloz|przesun|sprawdz|porownaj|policz|przelicz|oblicz|daj|zrob|ustaw|mow|gadaj|badz|nazywaj|zwracaj|zapamietaj|zapomnij|usun|skasuj|wykasuj|kasuj|wymaz|wyczysc|wyrzuc|cofnij|cofam|anuluj|wylacz|wlacz|zacznij|zaczynamy|startuj\w*|chce|chcial\w*|potrzebuj\w*|ciekaw\w*|interesuj\w*|poprosz\w*|prosze)\b/
// Zdanie oznajmujące, które mimo to jest pytaniem albo ustawieniem: „zapomniałem, kiedy mam start”, „możesz mówić dłużej”, „mam na imię…”.
const JEDNAK_PROSBA=/\b(?:zapomnial\w*|nie (?:wiem|pamietam)|ciekawi mnie|zastanawiam sie)\b.{0,12}\b(?:kiedy|jaki\w*|co|ile|gdzie|czy|ktor\w+)\b|\b(?:mozesz|moglbys|prosze|poprosze|nazywam sie|mam na imie)\b/
const MIARA=/\d ?(?:km\b|m\b|min\b|kilometr|metr|minut|sek)|\d:\d\d|\b(?:km|kilometr\w*)\b/
const NIE_CZASOWNIK=/^(?:skala|sala|szkola|hala|fala|chwala|kanal|final|festiwal|material|lokal|metal|sygnal|dzial|podzial|zapal|cel|hotel|model|tunel|artykul|zespol|stol|kosciol|aniol|dol|rosol|wegiel|budzik|chwila|sila|mila|kapela|niedziela|regula|formula|szpital|bilety|mali|biali|cala|caly|cali|cale|mala|maly|malo|biala|bialy|mily|mila|mile|zla|zly|wesoly|wesola|dojrzaly|okragly|okragla|wspanialy|wspaniala|tyl|tyle|zwykly|zwykla|zwyklo|stala|staly|nagly|nagle)$/
const PRZESZLY=/^\w*(?:[aeiyou]|[a-z])(?:lem|lam|les|las|lismy|lysmy)$|^\w{1,}(?:al|il|yl|el|ol|ul|ala|ila|yla|ela|ola|ula|alo|ilo|ylo|elo|olo|ulo|ali|ili|yli|eli|aly|ily|yly|ely|ial|iala|iali|gl|gla|gly|kl|kla|dl|dla|zl|zla|sl|sla|szedl|szla|szlo|szly)$/
const TERAZ=/^(?:jest|sa|ma|maja|chce|chca|mowi|mowia|pyta|pytaja|twierdzi|uwaza|robi|robia|lezy|leza|stoi|stoja|siedzi|siedza|spi|leci|leje|pada|swieci|brzmi|wyglada|smakuje|pachnie|smierdzi|boli|dziala|przychodzi|przychodza|przyjezdza|przyjezdzaja|jedzie|idzie|ida|mieszka|mieszkam|lubi|woli|kocha|patrzy|\w{3,}(?:uje|uja|eje|eja))$/
const wyrazy=t=>plaski(t).split(/[^a-z0-9]+/).filter(Boolean)
export const przeszle=t=>wyrazy(t).some(w=>w.length>3&&!NIE_CZASOWNIK.test(w)&&PRZESZLY.test(w)&&w!=='dla')||/\b(?:byl|byla|bylo|byli|byly|mial|miala|mieli|dal|dala|bral|spal)\b/.test(plaski(t))
export function prosi(t){const k=plaski(t).trim();return PYTANIE.test(k)||PROSBA.test(k)||JEDNAK_PROSBA.test(k)}
// biegowe: czy w zdaniu pada słowo jednoznacznie biegowe. Wtedy opowieścią jest tylko zdanie o czymś, co już było.
export function opowiada(tekst,biegowe=false){
  const k=plaski(tekst)
  if(prosi(tekst)||MIARA.test(k))return false
  if(przeszle(tekst))return true
  if(/\bnie (?:pytam|pytasz|pytaj|mow|mowie|mowmy|gadajmy|chodzi mi|z|o) (?:mnie )?(?:o )?(?:plan\w*|trening\w*|temp\w*|start\w*|bieg\w*|zawod\w*)\b/.test(k))return true
  return !biegowe&&wyrazy(tekst).some(w=>TERAZ.test(w))
}
// „Ta od życiówki”, „ten z drugiego piętra”: wskazanie osoby, nie pytanie.
export const wskazujeKogos=t=>/^(?:no |a |to |nie,? )?(?:t(?:a|en|amta|amten|ej|ego|amtej|amtego)) (?:od|z|ze|co)\b/.test(plaski(t))&&!PYTANIE.test(t)
