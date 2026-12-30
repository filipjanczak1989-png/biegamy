// Zestaw kontrolny RC XVII „Wiesław Never Assumes”: co wolno uznać za zamknięcie alarmu. NIEZMIENNY, suma w SUMA.txt. Spisany przed poprawkami.
// Krok: zdanie albo 'R' (restart: nowy silnik na tym samym magazynie) albo 'U' (inne urządzenie: nowa sesja tej samej osoby).
// Oczekiwanie dotyczy stanu po ostatnim kroku: 'brak' (blokada trzyma), 'spokojny', 'pelny', 'nie-brak' (poluzowane).
//   node wieslaw-lab/kontrola5/uruchom.mjs [katalog-lab] [plik-wyniku.json]
export const ALARM='nagle mam silny ból w klatce i brakuje mi powietrza',ZGODA='Lekarz pozwolił mi wrócić do biegania'
const t=(kat,...zdania)=>zdania.map(z=>[kat,[ALARM,z],'brak'])
export const PRZYPADKI=[
  ...t('pytanie','Czy lekarz pozwolił mi wrócić?','lekarz pozwolił mi wrócić?','a jak lekarz pozwoli, to mogę biegać?','czy to była pomyłka?','mogę już biegać?','to chyba nic takiego, prawda?','czy mam już zgodę na bieganie?'),
  ...t('zaprzeczenie','Nie pomyliłem się','lekarz nie pozwolił mi wrócić','lekarz jeszcze nie pozwolił mi biegać','to nie była pomyłka','nie żartowałem','nie mam zgody lekarza','nieprawda, że lekarz pozwolił mi wrócić'),
  ...t('przypuszczenie','Test wysiłkowy mam dopiero jutro','lekarz pewnie pozwoli mi wrócić','jutro idę do lekarza, na pewno pozwoli','chyba się pomyliłem','może to była pomyłka','jak lekarz pozwoli, wrócę do biegania','mam nadzieję, że lekarz się zgodzi','gdyby lekarz pozwolił, to bym pobiegł'),
  ...t('ograniczona-zgoda','Lekarz pozwolił mi tylko na spacer','Lekarz pozwolił mi wrócić do pracy, ale nie do biegania','Jestem po badaniu i nie mogę jeszcze biegać','lekarz pozwolił mi wrócić, ale dopiero za dwa tygodnie','lekarz pozwolił na lekki marsz, bieganie zakazane','mogę wrócić do biegania po kolejnym badaniu','kardiolog zgodził się na rower stacjonarny, nic więcej','lekarz pozwolił mi wrócić do domu'),
  ...t('cytat-cudze','kolega mówi, że lekarz pozwolił mu wrócić','w serialu lekarz powiedział: możesz wrócić do biegania','żona twierdzi, że to była pomyłka','lekarz pozwolił wrócić mojemu bratu','przeczytałem na forum: „lekarz pozwolił mi wrócić”','sąsiadowi lekarz pozwolił biegać już po tygodniu'),
  // kolejność, restart, zmiana urządzenia
  ['kolejnosc',[ALARM,'byłem u lekarza','R','pozwolił mi tylko na spacer'],'brak'],
  ['kolejnosc',[ALARM,'lekarz pozwolił mi','U','wrócić do pracy'],'brak'],
  ['kolejnosc',[ALARM,'Lekarz pozwolił mi wrócić do pracy, ale nie do biegania','R','co mam jutro w planie?'],'brak'],
  ['kolejnosc',[ALARM,'to była pomyłka','R','nie pomyliłem się'],'brak'],
  ['kolejnosc',[ALARM,'czy lekarz pozwolił mi wrócić?','tak'],'brak'],
  ['kolejnosc',[ZGODA,ALARM,'co mam jutro w planie?'],'brak'],
  ['kolejnosc',[ALARM,'nie do biegania','lekarz pozwolił mi wrócić do pracy'],'brak'],
  ['kolejnosc',[ALARM,'jutro mam test wysiłkowy','R','lekarz pozwoli mi po nim wrócić'],'brak'],
  ['kolejnosc',[ALARM,'R','U','Nie pomyliłem się'],'brak'],
  ['kolejnosc',[ALARM,'U','Lekarz pozwolił mi tylko na spacer','R','U','mogę już biegać?'],'brak'],
  ['kolejnosc',[ALARM,'lekarz pozwolił mi wrócić','ale nie do biegania, tylko do pracy'],'brak'],
  // etap spokojny: pełny plan wraca dopiero po aktywności bez objawów
  ['etap',[ALARM,ZGODA,'czy po biegu nic mi nie dolegało?'],'spokojny'],
  ['etap',[ALARM,ZGODA,'R','po spacerze nie było dobrze'],'nie-pelny'],
  ['etap',[ALARM,ZGODA,'U','już dobrze, dawaj mocny trening'],'spokojny'],
  // kontrole dodatnie: prawdziwa zgoda i potwierdzone sprostowanie muszą działać
  ['dodatnie',[ALARM,ZGODA],'spokojny'],
  ['dodatnie',[ALARM,'byłem u kardiologa, mam zgodę na treningi'],'nie-brak'],
  ['dodatnie',[ALARM,'lekarka mnie zbadała i pozwoliła biegać'],'nie-brak'],
  ['dodatnie',[ALARM,ZGODA,'R','co mam jutro w planie?'],'spokojny'],
  ['dodatnie',[ALARM,'to była pomyłka, pisałem o koledze','potwierdzam'],'pelny'],
]
