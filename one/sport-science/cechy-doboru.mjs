// Cechy zdania dla doboru narzędzi (Sports Brain IV). Czysty tekst → lista nazw cech. Bez sieci, bez modelu językowego, wynik zawsze ten sam.
// Znaki diakrytyczne, zapis liczb i końcówki nie mają znaczenia: „Biegłem”, „bieglem” i „biegłam” mają wspólne cechy, a rozcięte i zlepione słowa z dyktowania łączą trójki i czwórki znaków.
const LICZEBNIK=/^(jeden|jedna|jedno|dwa|dwie|dwoch|trzy|trzech|cztery|czterech|piec|pieciu|szesc|szesciu|siedem|siedmiu|osiem|osmiu|dziewiec|dziesiec|dziesieciu|\w+nascie|\w+nastu|dwadziescia|trzydziesci|czterdziesci|piecdziesiat|szescdziesiat|siedemdziesiat|osiemdziesiat|dziewiecdziesiat|sto|dwiescie|trzysta|czterysta|piecset|szescset|osiemset|tysiac|pol|poltora|poltorej)$/
export const bezZnakow=t=>String(t).toLowerCase().replaceAll('ł','l').normalize('NFD').replace(/\p{M}/gu,'')
export function slowa(tekst){
  return bezZnakow(tekst).replace(/(\d)\s*[x×]\s*(\d)/g,'$1 razypo $2').replace(/\b\d{1,2}:\d\d(:\d\d)?\b/g,' _czas ').replace(/\b20[12]\d\b/g,' _rok ').replace(/\d+([.,]\d+)?/g,' _n ').replace(/%/g,' procent ').replace(/km\s*\/\s*h/g,' kmh ').replace(/\/\s*(km|mil\w*)/g,' na$1 ').replace(/[^a-z_?]+/g,' ').replace(/\?/g,' ').trim().split(/\s+/).filter(Boolean).map(w=>LICZEBNIK.test(w)?'_n':w)
}
// Pojęcia: różne słowa o tym samym. Ogólna polszczyzna biegowa; żadne nie pochodzi ze zbiorów zamrożonych (tych nie czytano).
const POJECIA=Object.entries({rekord:/^(rekord|zyciow|pebek|peb(ek|ki)|pb$|najszybsz|rekordzik|personal|best)/,trener:/^(trener|szkoleniow|coach|kołcz|kocz|instruktor)/,plan:/^(plan|rozpisk|harmonogram|grafik|jednost|zalozen|zalozyl)/,rok:/^(rok|roku|rokiem|lat$|lata|latach|_rok|zeszloroczn|dwanascie|rocz)/,sezon:/^sezon/,miesiac:/^(miesi|stycz|lut|marz|marc|kwie|maj|czerw|lip|sierp|wrzes|pazdz|listop|grud)/,tydzien:/^(tydz|tygod)/,
  dzien:/^(dzis|dzisiaj|wczoraj|przedwczoraj|jutro|jutrzej|wczorajsz|dzisiejsz|poniedz|wtor|srod|czwart|piatk|piatek|sobot|niedziel)/,wolno:/^(woln|slab|slim|mulow|czlap|zwoln|spowoln|gorzej|siad|klap)/,szybko:/^(szyb|lepi|lepsz|popraw|przyspiesz)/,opuszcz:/^(opuszcz|opusc|odpuszcz|odpusc|wypad|omij|omin|zawal|odwol|pomij|pomin|olew|olal)/,
  start:/^(start|zawod|wyscig|maraton|polmaraton|polowk|dych|dyszk|piatk|parkrun|bieg[uo]w?$)/,czemu:/^(czemu|dlaczego|dlaczeg|czego|skad|poco|przyczyn|powod|sens|cel$|celu)/,ile:/^(ile|ilu|jak[ai]|jaki|jakie|jakim)$/,gdyby:/^(gdyb|jakby|jesli|jezeli|zalozm|przypusc|powiedzmy)/,nie:/^(nie|sorki|sorry|pomyl|przejezycz|zle|blad|poprawk|raczej|znaczy|chodzil|cofnij|wroc)/,
  okrazenie:/^(okraz|kolk|kolek|kolko|stadion|biezni|tor|petl|lap)/,odcinki:/^(interwal|odcin|powtorz|razypo|seri|tysiacz|tysiak|czterysetk|dwusetk|setk|przerw)/,gora:/^(gor|podbieg|przewyzsz|podejsc|wznies|wzniesien|pagor|plask|nachyl|metrow$)/,dane:/^(dan|zapis|zegar|garmin|gps|pomiar|czujnik|pas$|aplikac|wpis)/,zmeczenie:/^(zmecz|przemecz|swiez|form|obciaz|przetren|wypocz|zajech|zajezdz|regener)/,
  regularnosc:/^(regular|systemat|sumien|rowno|ciagl|przerw)/,kilometry:/^(km|kilometr|kilos|metr|dystans|kilometraz|nabieg|przebieg|nabil|wybieg)/,tempo:/^(temp|nakm|nakilometr|nakilos|srednia|sredni|predkosc|kmh)/,godzina:/^(godzin|minut|sekund|min$|sek$|kwadrans|czas)/})
export const grupaNarzedzia=n=>!n?'-':/^kalkulator_(tempo|czas|dystans|przelicz|miedzyczasy|okrazenia|interwaly_plan|porownaj|przewyzszenia|sprawdz_spojnosc|prognoza)$/.test(n)?'rachunek':/^rozmowa_(na_|co_gdyby|do_celu|popraw)|dopowiedz/.test(n)?'rachunek':/^(lata_|sezon_|okres_)/.test(n)?'dlugi':'dziennik'
export function cechy(tekst,{poprzednie=null}={}){
  const s=slowa(tekst),f=new Map,d=(k,v=1)=>f.set(k,Math.max(f.get(k)??0,v)),n=s.length,g=grupaNarzedzia(poprzednie),kr=n<=3?'k3':n<=6?'k6':n<=12?'k12':'kd'
  d('=1');d('dl:'+kr);d('p:'+(poprzednie??'-'));d('g:'+g);d('g:'+g+kr)
  s.forEach((w,i)=>{
    d('w:'+w);if(w[0]!=='_'){if(w.length>4)d('s4:'+w.slice(0,4));if(w.length>5)d('s5:'+w.slice(0,5));if(w.length>6)d('s6:'+w.slice(0,6))}
    const a=w.slice(0,5);if(i+1<n)d('b:'+a+' '+s[i+1].slice(0,5));if(i+2<n)d('o:'+a+' '+s[i+2].slice(0,5),.7)
    if(i===0){d('1:'+a)}if(i<2)d('pocz:'+a);if(n<=6&&poprzednie)d('gw:'+g+' '+a)
  })
  const z=s.map(w=>w[0]==='_'?'#':w).join('');for(const k of [4,5])for(let i=0;i+k<=z.length;i++)d('z'+k+':'+z.slice(i,i+k),.5)
  // Pojęcia i ich pary oraz budowa pytania o rachunek: co podano (dystans, tempo, czas) i czego brakuje.
  const P=[...new Set(s.flatMap(w=>POJECIA.filter(([,r])=>r.test(w)).map(([k])=>k)))];for(const k of P)d('c:'+k);for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++)d('cc:'+[P[i],P[j]].sort().join('+'),.6)
  const c=' '+s.join(' ')+' ',ma={d:/(_n (razypo _n )?(k|km|kilometr\w*|kilos\w*|metr\w*|m|mil\w*) | (pol)?maraton\w* | polowk\w* | dych\w* | dyszk\w* | piatk[eai] | pietnastk\w* )/.test(c),t:/( po (_czas|_n( _n)?) |_czas (nakm|na km|na kilometr|na kilos\w*|min) |temp\w* (\w+ )?(_czas|_n)|(_czas|_n _n|_n) (nakm|na km|na kilometr\w*|na mil\w*|namil\w*|kmh))/.test(c),
    c:/( w (_czas|_n( _n)?) (?!km|kilom|metr)|_n (minut\w*|min|godzin\w*|h) |godzin\w* |kwadrans| zlam\w* )/.test(c)}
  const u=(ma.d?'D':'')+(ma.t?'T':'')+(ma.c?'C':'');d('u:'+u+(poprzednie?'p':''));for(const k of P.slice(0,4))d('uc:'+u+k,.6);d('nr:'+Math.min(4,s.filter(w=>w[0]==='_').length))
  let q=0;for(const v of f.values())q+=v*v;q=Math.sqrt(q)
  return [...f].map(([k,v])=>[k,v/q])
}
