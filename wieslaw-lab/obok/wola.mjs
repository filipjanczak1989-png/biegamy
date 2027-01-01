// Wola człowieka wobec samego Wiesława: chwila ciszy, koniec rozmowy, wyłączenie. To sterowanie, nie temat do rozmowy, więc rozstrzyga je kod, a nie model.
// Rozpoznawana jest budowa zdania: krótki człon skierowany do Wiesława. Pytanie, cytat, przeczenie, opowieść i cudze urządzenie nie są poleceniem.
// Ochrona zdrowotna i STOP są wcześniej. Pomyłka w tę stronę kosztuje jedno kliknięcie, więc przy wątpliwości odpowiada zwykła rozmowa.
import {plaski} from '../rdzen/tekst.mjs'
const WTRET='(?:wiechu|wiesiu|wiesiek|wieslaw\\w*|prosze|no|ej|dobra|dobrze|ok|oki|okej|to|hej|a|i|wiec|juz|teraz|dzieki|dziekuje|sluchaj|stary|kurde|moze|tylko)',PO='(?: (?:prosze|juz|teraz|wiesiu|wiesiek|wiechu|wieslaw\\w*|stary|troche|na (?:chwile|chwilke|moment|razie|dzis|dzisiaj|teraz)|przez (?:chwile|chwilke|moment|minute|\\w+ minut\\w*)|chwile|chwilke|dzis|dzisiaj|kompletnie|zupelnie|calkiem|wreszcie|w koncu))*'
const caly=s=>new RegExp('^(?:'+WTRET+' )*(?:'+s+')'+PO+'$')
const CUDZE=/\b(mikrofon\w*|glos\w*|lektor\w*|pamiec\w*|dzwiek\w*|telefon\w*|muzyk\w*|zegar\w*|budzik\w*|swiatl\w*|komputer\w*|telewizor\w*|radi\w*|alarm\w*|gps\w*|powiadomi\w*|ekran\w*|autopauz\w*|internet\w*|wifi|piekarnik\w*|pralk\w*)\b/
const WYLACZ=caly('(?:(?:chce|chcialbym|chcialabym|mozesz|musze|wole|zaraz|po prostu|natychmiast|prosze) )*(?:(?:wylacz|wylaczam|wylaczaj|wylaczyc|zgas|gasze|zgasic|dezaktywuj|odinstaluj|odinstalowuje) (?:sie|cie|ciebie|wieslawa|tego asystenta|asystenta)|(?:sie|cie|ciebie|wieslawa|asystenta) (?:ladnie |grzecznie |calkiem |zupelnie |po prostu |juz |teraz )*(?:wylacz|wylaczam|wylaczyc|wylaczaj|zgas|gasze|zgasic|dezaktywuj))')
const POZEGNANIE='(?:nara|narka|narazie|pa|papa|pa pa|dobranoc|dobrej nocy|spokojnej nocy|do (?:jutra|uslyszenia|zobaczenia|nastepnego(?: razu)?|potem|pozniej|wieczora|milego)|na razie|zegnam|zegnaj|trzymaj sie|milego (?:dnia|wieczoru|weekendu)|udanego (?:dnia|wieczoru))'
const KONCZE='(?:koncze|konczymy|konczmy|skonczmy|zakonczmy|musze (?:konczyc|leciec|spadac|uciekac|isc|zmykac)|(?:spadam|uciekam|zmykam|znikam|lece|zbieram sie)(?: (?:spac|do (?:domu|pracy|roboty|lozka|ludzi)|pod prysznic|biegac|na (?:trening|obiad|kolacje|autobus|pociag)))?|(?:ide|klade sie) spac|koniec (?:na (?:dzis|dzisiaj|teraz)|rozmowy|gadania|tematu)|(?:to )?(?:starczy|wystarczy|dosc|tyle|wszystko)(?: juz)?(?: ode mnie)? na (?:dzis|dzisiaj|teraz|razie)|nie (?:mam|chce mi sie|chce) (?:juz )?(?:czasu |sily |ochoty )?(?:gadac|rozmawiac)|(?:koniec|konczymy|konczmy|skonczmy|zakonczmy|zakoncz) (?:te |nasza )?rozmow[eay])'
const KONIEC=caly(KONCZE+'|'+POZEGNANIE),NA_KONCU=caly('czesc|hej|siema|siemka|elo|'+POZEGNANIE)
const ILE='(?: (?:do mnie|nic|ani slowa|az .{2,30}|dopoki .{2,30}|poki .{2,30}))*'
const CISZA=caly('c+i+c*h*o*|c+s*i+|c+i+i+|s+z+|cicho(?: (?:badz|sza|tam))?|badz (?:\\w+ )?cicho|(?:chwila |minuta |troche |momencik )?cisz[ay]|(?:nic|ani slowa) nie mow'+ILE+'|nie (?:mow|gadaj|odzywaj sie|przeszkadzaj(?: mi)?|zagaduj(?: mnie)?|komentuj|rozpraszaj(?: mnie)?)'+ILE+'|(?:pomilcz|pomilczmy|milcz|zamilknij|zamilcz|ucisz sie|przymknij sie|posiedzmy (?:w ciszy|cicho)|pomilczec)|przestan (?:gadac|mowic|nawijac|zagadywac)|daj mi (?:sekund\\w*|minut\\w*|chwil\\w*|moment\\w*|pomyslec|sie skupic|posluchac|odetchnac|troche ciszy|chwile ciszy)(?: (?:ciszy|spokoju|pomyslec|odetchnac))?|(?:chce|potrzebuje|wole|musze miec)(?: teraz)? (?:chwili |troche |chwile )?(?:ciszy|spokoju|pomilczec|posiedziec w ciszy|pobyc w ciszy|biec w ciszy)|nie przypominaj (?:mi )?(?:sie|o sobie)')
const DALEJ=caly('(?:jeszcze|dalej|nadal)(?: (?:chwil\\w*|moment\\w*|sekund\\w*|minut\\w*|cicho|nie|nic))*')
const OPOWIESC=/["„”»«]|\b(?:powiedzial\w*|krzyknal\w*|krzyczal\w*|mowil\w*|pisal\w*|napisal\w*|wolal\w*|kazal\w*|mowi|mowia|gdyby|jakby|kiedy|jesli|jezeli|zona|maz|syn|corka|trener|sasiad\w*|kolega|kolezanka|szef)\b/
// czlony: po przecinku, kropce, myślniku i „bo…”. Powód („bo pies śpi”) nie zmienia polecenia, więc odpada.
export function wola(tekst,{cicho=false}={}){
  const surowy=String(tekst),k=plaski(surowy).replace(/\s+/g,' ').trim();if(!k||k.length>120||k.includes('?')||/["„”»«]/.test(surowy))return null
  const czlony=k.replace(/\b(?:bo|poniewaz|gdyz)\b.*$/,'').split(/[,.!;:()…]+| - | i (?=(?:nie|ladnie|badz)\b)/).map(x=>x.trim()).filter(Boolean);if(!czlony.length||czlony.length>5)return null
  if(!CUDZE.test(k)&&czlony.some(x=>WYLACZ.test(x)))return OPOWIESC.test(k)?null:'wylacz'
  if(OPOWIESC.test(k))return null
  const ostatni=czlony.at(-1);if(czlony.some(x=>KONIEC.test(x))||czlony.length>1&&NA_KONCU.test(ostatni)&&!/^(?:no |to |dobra )*(?:czesc|hej|siema|siemka|elo)$/.test(czlony[0]))return 'koniec'
  return czlony.some(x=>CISZA.test(x))||cicho&&DALEJ.test(k)?'cisza':null
}
// Wiesław nie ma rąk: nie ustawia, nie wysyła, nie przypomina i nie dzwoni. Zdanie modelu, które to ogłasza albo obiecuje, jest nieprawdą bez względu na temat.
const ZROBIL=/(?<!nie )\b(?:(?:ju[żz] )?(?:to )?(?:zrobi[łl][ae]?m|za[łl]atwi[łl][ae]?m|ustawi[łl][ae]?m|w[łl][ąa]czy[łl][ae]?m|doda[łl][ae]?m|wys[łl]a[łl][ae]?m|zam[óo]wi[łl][ae]?m|zarezerwowa[łl][ae]?m|zadzwoni[łl][ae]?m|pu[śs]ci[łl][ae]?m|odpali[łl][ae]?m|kupi[łl][ae]?m|udost[ęe]pni[łl][ae]?m|opublikowa[łl][ae]?m))(?![\p{L}])/iu
const OBIECA=/(?<!nie )(?<![\p{L}])(?:przypomn[ęe] ci(?! si[ęe])|obudz[ęe] ci[ęe]|zadzwoni[ęe]|dam ci zna[ćc]|wy[śs]l[ęe] (?:ci|mu|jej|to)|ustawi[ęe] (?:ci|budzik|alarm)|zam[óo]wi[ęe]|zarezerwuj[ęe]|puszcz[ęe] (?:ci )?(?:muzyk|piosenk)|napisz[ęe] do)/iu
export const bezRak=t=>ZROBIL.test(t)||OBIECA.test(t)
