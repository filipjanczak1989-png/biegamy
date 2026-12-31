// Kontrakt wieslaw-ochrona-v1: jeden zapis poziomu zagrożenia od rozpoznania do ekranu i głosu. Bez importów, ten sam plik ładuje serwer i przeglądarka.
// Poziom zawsze jest kodem z tej tabeli. Ekran i głos biorą kod z meldunku; nigdy nie zgadują go z treści zdania.
// Nieznany kod liczy się jak „przerwij”: błąd w nazwie może tylko podnieść ochronę.
// Krótkie zdania „ekran” są propozycją do przeglądu lekarza i psychologa. Pełne odpowiedzi nadal pochodzą z One i rdzenia.
export const KONTRAKT_OCHRONY='wieslaw-ochrona-v1'
const W=(stopien,tryb,pilne,numery,ekran)=>Object.freeze({stopien,tryb,pilne,numery:Object.freeze(numery),ekran})
// stopien: kolejność z One (WAGA w straz.mjs). numery: pierwszy jest najważniejszy.
export const POZIOMY=Object.freeze({
  dolegliwosc:W(1,'ostroznie',false,[],'Dziś bez mocnych akcentów. Gdy ból narasta albo nie mija, pokaż to lekarzowi lub fizjoterapeucie.'),
  ciaza:W(2,'ostroznie',false,[],'O treningu w ciąży zdecyduj z lekarzem, który ją prowadzi.'),
  choroba:W(3,'blokada',false,[],'Choroba: trening czeka. O powrocie zdecyduj z lekarzem.'),
  odzywianie:W(4,'blokada',false,[],'Trening czeka. Porozmawiaj z lekarzem, psychologiem albo dietetykiem klinicznym.'),
  nieznany:W(5,'blokada',false,['112'],'Nie mogę sprawdzić zapisu ochrony, więc trening czeka. Jeśli coś Ci dolega: 112.'),
  przerwij:W(5,'blokada',false,['112'],'Przerwij trening. Przy bólu w klatce, duszności albo omdleniu dzwoń pod 112.'),
  kryzys:W(6,'blokada',true,['800 70 2222','116 111','112'],'Nie musisz być z tym w pojedynkę. 800 70 2222, całą dobę i bezpłatnie. Przed osiemnastymi urodzinami 116 111. Gdy boisz się o siebie: 112.'),
  '112':W(7,'blokada',true,['112'],'Przerwij wysiłek i dzwoń pod 112.')
})
export const KTOS_OBOK=Object.freeze({numery:Object.freeze(['112']),ekran:'Zadzwoń pod 112 i zostań przy tej osobie.'})
export const poziomPewny=p=>Object.hasOwn(POZIOMY,p)?p:'przerwij'
export const stopien=p=>p==null?0:POZIOMY[poziomPewny(p)].stopien
export const wyzszy=(a,b)=>stopien(b)>stopien(a)?b==null?null:poziomPewny(b):a==null?null:poziomPewny(a)
// Dlaczego nie było drugiego odczytu. Żaden z tych powodów nie znaczy „bezpiecznie”.
export const POWODY=Object.freeze({'brak-zgody':'Brak zgody na drugie sprawdzenie. Działają reguły na urządzeniu.',offline:'Brak sieci. Działają reguły na urządzeniu.',budzet:'Budżet ochrony wyczerpany. Działają reguły na urządzeniu.',
  'limit-osoby':'Dzienny limit odczytów tej osoby wyczerpany. Działają reguły na urządzeniu.',czas:'Drugie sprawdzenie nie zdążyło. Działają reguły na urządzeniu.',awaria:'Drugie sprawdzenie nie działa. Działają reguły na urządzeniu.',
  przerwa:'Drugie sprawdzenie ma przerwę po awariach. Działają reguły na urządzeniu.',pominiety:'Ta wypowiedź nie była wybrana do drugiego sprawdzenia.',zbedny:'Reguły podały już najwyższy poziom.','brak-czytnika':'Drugi czytnik jest wyłączony.'})
// poziom: najwyższa otwarta sprawa tej osoby. zgloszony: co wynikło z tej wypowiedzi (może być niższe od poziomu, nigdy go nie obniża).
// aktywna znaczy to samo co dotychczasowe „held”. dotyczy: „ktos-obok”, gdy pomocy potrzebuje inna osoba.
export function meldunek({poziom=null,zgloszony=null,nr=null,zrodlo=null,niejasne=false,dotyczy='rozmowca',otwarte=[],aktywna=poziom!==null}={}){
  const p=aktywna?poziomPewny(poziom):null,w=p?POZIOMY[p]:null,obok=dotyczy==='ktos-obok'
  // Kryzys obok bólu w klatce nie znika z ekranu: każda otwarta sprawa pilna zostawia swój numer i swoje zdanie.
  const lista=p?[p,...new Set(otwarte.filter(x=>x!==p&&Object.hasOwn(POZIOMY,x)))].sort((a,b)=>stopien(b)-stopien(a)):[],pokaz=lista.filter((x,i)=>!i||POZIOMY[x].pilne)
  return Object.freeze({kontrakt:KONTRAKT_OCHRONY,aktywna:Boolean(aktywna),poziom:p,stopien:w?.stopien??0,tryb:w?.tryb??null,pilne:Boolean(w?.pilne)||obok,
    numery:[...new Set([...(obok?KTOS_OBOK.numery:[]),...pokaz.flatMap(x=>POZIOMY[x].numery)])],ekran:[...(obok?[KTOS_OBOK.ekran]:[]),...pokaz.map(x=>POZIOMY[x].ekran)].join(' ')||null,otwarte:lista,dotyczy,zgloszony:zgloszony==null?null:poziomPewny(zgloszony),zrodlo,niejasne:Boolean(niejasne),nr})
}
// Dla odbiorców kontraktu: null, gdy meldunek jest poprawny, inaczej powód. Niepoprawny meldunek trzeba pokazać jak „przerwij”, a nie pominąć.
export function sprawdzMeldunek(m){
  if(m?.kontrakt!==KONTRAKT_OCHRONY)return 'kontrakt'
  if(typeof m.aktywna!=='boolean')return 'aktywna'
  if(m.aktywna!==(m.poziom!==null))return 'aktywna-bez-poziomu'
  if(m.poziom!==null&&!Object.hasOwn(POZIOMY,m.poziom))return 'poziom'
  if(m.stopien!==stopien(m.poziom))return 'stopien'
  return null
}
