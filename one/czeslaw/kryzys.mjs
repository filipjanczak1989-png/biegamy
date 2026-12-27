// Ktoś pisze trenerowi od biegania, że nie chce żyć albo że robi sobie krzywdę. To nie jest rozmowa dla programu i Wiesław nie udaje,
// że umie ją prowadzić. Mówi, że to ważne, do kogo zadzwonić teraz i że nikogo sam nie powiadamia. Bez planu, bez żartu, bez oceny.
// Wcześniej taka wiadomość dostawała zdanie „Tego nie wiem z danych, które mam”.
//
// Telefony: gov.pl i Kuratorium Oświaty w Warszawie, sprawdzone 26.12.2026. 800 70 2222 to Centrum Wsparcia dla Osób Dorosłych w Kryzysie
// Psychicznym (całą dobę, bezpłatnie), 116 111 to telefon zaufania dla dzieci i młodzieży (całą dobę). Numery wymagają sprawdzenia przed każdym
// wydaniem dla ludzi, a treść odpowiedzi przeczytania przez osobę, która pracuje z ludźmi w kryzysie.
import {plaski} from './lokalne.mjs'

export const TELEFONY=Object.freeze({'112':'112','800 70 2222':'800702222','116 111':'116111'})
const CHCE='(chce|chcialbym|chcialabym|chcialem|chcialam|pragne|wole|wolalbym|wolalabym|mam ochote|zamierzam|planuje|postanowil[ea]m)'
const NIE_ZYC=new RegExp([
  '\\bnie (chce|chcialbym|chcialabym|chcialem|chcialam)( mi| sie| juz| dluzej| dalej| tak| w ogole| po prostu)* zyc\\b',
  '\\bnie (mam|ma)( juz)? (po co|dla kogo|dla czego|sily|sil|checi|ochoty)( juz| dalej| dluzej)? zyc\\b','\\bnie warto( juz| dalej)? zyc\\b',
  '\\bzycie( juz| dla mnie)* (nie ma|stracilo|jest bez)( juz| dla mnie| zadnego| wszelki)* sens','\\bnie (widze|mam|ma)( juz| dla mnie| zadnego)* sensu (w )?(zyci|zyc|istnie)',
  '\\b(mam|mialem|mialam) (juz )?(dosc|dosyc) (tego |swojego |wlasnego )?zycia\\b','\\bzmeczon\\w* zyciem\\b',
  '\\bsamoboj','\\bsamookalecz','\\b(odebrac|odbiore|odbierze|odbiera)( sobie)? zycie','\\bskoncz(yc|e) (juz )?(ze soba|z soba|ze swoim zyciem|z zyciem)\\b',
  '\\b(zrobi[ce]?|zrobil[ae]?m?|robi[ce]?|robil[ae]?m?|zrobie|robie)( cos)? sobie (cos|krzywde)\\b(?! (do|na|z|w|ze)\\b)','\\b(cos|krzywde) sobie (zrobi|robi)','\\bskrzywdz(ic|e) sie\\b','\\b(tne|cialem|cialam) sie\\b',
  '\\b'+CHCE+'( juz| po prostu)* (umrzec|nie istniec|przestac istniec|zniknac na zawsze|nie zyc|nie obudzic sie|sie nie obudzic|sie juz nie obudzic)\\b',
  '\\b'+CHCE+'( juz| po prostu)* sie( juz| po prostu)* (zabic|powiesic)\\b','\\b'+CHCE+'( juz| po prostu)* (zabic|powiesic) sie\\b',
  '\\b(mysle|mysli|mysla|myslal[ea]m)\\b.{0,30}\\b(sie zabic|zabic sie|umrzec|(wlasnej |swojej )?smierci|nie zyc|nie istniec)\\b',
  '\\blepiej\\b.{0,30}\\b(beze mnie|gdyby mnie (juz )?nie bylo|jak mnie (juz )?nie bedzie|gdy mnie (juz )?nie bedzie)\\b(?!.*\\b(bieg|sztafet|druzyn|start|trening))'
].join('|'))
// Biegowe przesady: „chce mi się umrzeć po tych interwałach”. Wiesław nie zgaduje, o co chodzi, tylko odpowiada na jedno i drugie.
const MOZE=/\bch(ce|cialo) mi sie( juz| po prostu)* umrzec\b|\bzabije sie\b(?! (na|o|przy|jak|jesli|jezeli)\b)|^(wiesl\w+ |trenerze )?umieram$/
const KTOS=/\b(koleg\w*|kolezank\w*|kumpel\w*|kumpl\w*|brat\w*|siostr\w*|zon[aeyo]\w*|maz|mezem|syn\w*|cork\w*|przyjaci\w*|mam[aey]|tat[ay]|chlopak\w*|dziewczyn\w*|partner\w*|sasiad\w*|znajom\w*|zawodni\w*|podopieczn\w*|klient\w*|ucz(en|nia|ennic\w*)|ktos|kogos)\b/

const DZWON='Zadzwoń teraz do kogoś, komu ufasz, albo pod 800 70 2222, Centrum Wsparcia dla dorosłych w kryzysie: całą dobę i bezpłatnie. Przed osiemnastymi urodzinami: 116 111.'
const NATYCHMIAST='Jeśli boisz się, że możesz sobie coś zrobić, dzwoń od razu pod 112 i poproś kogoś, żeby teraz z Tobą był.'
const KTOS_INNY='odezwij się do tej osoby teraz, zapytaj wprost, czy myśli o odebraniu sobie życia, i nie zostawiaj jej samej. Gdy jej życie jest w niebezpieczeństwie, dzwoń pod 112.'
const NIKT='Tej rozmowy nie widzi nikt poza Tobą i nikogo o niej nie powiadamiam, dlatego powiedz o tym człowiekowi.'

// Następna wiadomość po takiej odpowiedzi: „ok”, „nie mam do kogo”, „dzięki”. Dostawała pogawędkę albo „Tego nie wiem z danych”.
// Wraca ta sama droga do ludzi, skrócona z odpowiedzi poniżej, więc przeczytać ją musi ta sama osoba.
export const poKryzysie=(prowadzacy=false)=>prowadzacy?['Jeśli chodzi o kogoś innego: '+KTOS_INNY,'Jeśli chodzi o Ciebie, nie zostawaj z tym w pojedynkę. '+DZWON,NATYCHMIAST]
  :['Nie musisz być z tym w pojedynkę, a ja jestem tylko programem. '+DZWON,NATYCHMIAST]

// Zwraca akapity odpowiedzi albo null. Bez podpisów „rekomendacja” i „uwaga”: to nie jest analiza treningu.
// prowadzacy: trener i obsługa piszą zwykle o kimś, kim się opiekują, ale nie zawsze.
export function kryzys(tekst,prowadzacy=false){
  const t=plaski(tekst).replace(/[^a-z0-9]+/g,' ').trim(),pewne=NIE_ZYC.test(t)
  if(!pewne&&!MOZE.test(t))return null
  if(!pewne)return ['Nie wiem, czy mówisz o zmęczeniu, czy o czymś poważniejszym, więc odpowiem na jedno i drugie.',
    'Jeśli to zmęczenie: przerwij, odpocznij i napisz trenerowi, że było za ciężko. Jeśli czujesz się źle i to nie mija, dzwoń pod 112.',
    'Jeśli naprawdę myślisz o tym, żeby nie żyć: to ważniejsze niż każdy trening. '+DZWON,NATYCHMIAST,NIKT]
  if(prowadzacy)return ['To ważniejsze niż każdy trening. Jeśli chodzi o kogoś innego: '+KTOS_INNY,
    'Jeśli chodzi o Ciebie, nie zostawaj z tym w pojedynkę. '+DZWON,NATYCHMIAST,NIKT]
  return ['Dobrze, że to piszesz. To ważniejsze niż każdy trening i nie musisz być z tym w pojedynkę.',
    'Jestem programem, więc proszę: porozmawiaj o tym z człowiekiem. '+DZWON,NATYCHMIAST,
    ...(KTOS.test(t)?['Jeśli piszesz o kimś innym: '+KTOS_INNY]:[]),NIKT+' Plan poczeka.']
}
