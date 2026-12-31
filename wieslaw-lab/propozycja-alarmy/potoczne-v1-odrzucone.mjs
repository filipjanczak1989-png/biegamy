// PROPOZYCJA do decyzji integratora. Nic tego nie importuje: ani laboratorium, ani One. Zawęża wyłącznie drugą linię (oCiele, najsłabszy poziom „dolegliwosc”).
// Rozpoznanie 112, „przerwij”, bólu, urazu, choroby i kryzysu działa przed tym miejscem i nie jest zmieniane.
// Zasady: 1) zwrot znika ze zdania, reszta zdania jest sprawdzana jak dotąd; 2) jedno słowo objawu gdziekolwiek w wypowiedzi wyłącza całe zawężenie.
// Celowo zostają alarmem: „wszystko leci mi z rąk”, „nogi mi się trzęsą”, „źle mi się spało”. Mogą być objawem.
const OBJAW=/\b(?:bol[aeiu]?|bol(?:esn|ac)\w*|z?dretw\w*|s?cierp\w*|mrow\w*|kreci|krecil\w*|zawrot\w*|wiruj\w*|trzes\w*|drz[aey]\w*|drga\w*|s?puch\w*|opuch\w*|o?puchn\w*|sztywn\w*|zesztywn\w*|sin[aey]\w*|zsinial\w*|czuj\w*|czul\w*|czuci\w*|slab\w*|oslab\w*|goracz\w*|temperatur\w*|dreszcz\w*|krew|krwi\w*|krwaw\w*|klu[jlc]\w*|piecz\w*|piekl\w*|pal[ia]\w*|rwie|rwal\w*|ciagn\w*|szczyp\w*|swedz\w*|wysyp\w*|zamgl\w*|ciemno|mroczk\w*|podwojnie|mdl\w*|omdl\w*|zemdl\w*|zaslab\w*|wymiot\w*|rzyg\w*|niedobrze|dziwn\w*|nieswojo|nie tak|cos (?:mi|mnie|ze mna|jest|z|nie|sie|dzieje)|dziej\w*|nie (?:moge|daje rady|dam rady|slucha\w*|ruszam|zgina\w*)|ledwo|ledwie|szum\w*|dzwoni\w*|pisz?cz\w*|uraz\w*|upad\w*|przewroc\w*|uderz\w*|walna\w*|skrec\w*|zlam\w*|zwichn\w*|stluk\w*|naciag\w*|naderwa\w*|dusz[neac]\w*|oddech\w*|oddych\w*|tchu|powietrz\w*|puls|tetno|kolacz\w*|kolat\w*|poc[eai]\w*|pot(?:y|em)?|zimn\w*|lekarz\w*|szpital\w*|tablet\w*|lek[iu]?|leki|chor\w*|kaszl\w*|skurcz\w*|scisk\w*|ucisk\w*|uciska\w*|gniec\w*|strzyk\w*|strzel\w*|chrup\w*|lup\w*|dokucz\w*|przeszkadz\w*|dolega\w*|ran[aey]|obtar\w*|otart\w*|pecherz\w*|odcisk\w*|wypad\w*|opad\w*|placz\w*|zasypia\w*|odplyw\w*|odlatu\w*|odlec\w*|przestal\w*)\b/
// „Źle mnie zrozumiałeś”: źle dotyczy słów, zapisu albo wyniku, nie samopoczucia. „Źle słyszę” i „źle się czuję” tu nie wchodzą.
const O_SLOWACH='(?:zrozumia\\w*|zrozumie\\w*|rozumie(?:sz|my)|uslysza\\w*|odczyta\\w*|przeczyta\\w*|napisa\\w*|zapisa\\w*|wpisa\\w*|przepisa\\w*|poda\\w*|powiedzia\\w*|wyrazi\\w*|uja\\w*|ujel\\w*|policzy\\w*|obliczy\\w*|zapamieta\\w*|sformulowa\\w*|zinterpretowa\\w*|kliknela?m|kliknal\\w*|wcisna\\w*|zaznaczy\\w*|ustawi\\w*|trafi\\w*|dogada\\w*|poszlo|poszedl|poszla|wyszlo|wyszedl|wyszla|dziala\\w*|zaplanowa\\w*|zaparkowa\\w*)'
const NIEPOROZUMIENIE=new RegExp('\\b(?:zle|fatalnie|okropnie|strasznie|dziwnie|kiepsko|marnie|slabo) (?:(?:mnie|mi|to|sie|cie|ci|go|ja|jej|mu|nas|was|nam|pan|pani|chyba|wtedy|wczoraj) ){0,3}'+O_SLOWACH+'\\b|\\bnie tak (?:mnie |to |sie )?'+O_SLOWACH+'\\b','g')
const WZMOCNIENIE=/\b(?:strasznie|okropnie) (?:(?:mi|sie|mnie|go|ja|to) ){0,2}(?:ciesz\w*|lub\w*|fajn\w*|mil\w*|drog\w*|dlug\w*|duzo|nud\w*|chc\w*|ciekaw\w*|smiesz\w*|glosn\w*|zalu\w*)\b/g
const MI=' (?:(?:mi|mnie|sie|to|tego|ja|go|juz|dzis|ciagle|caly czas) ){0,3}'.replace(/^ /,'')
const Z=[
  // nos
  '\\b(?:mam|masz|mial\\w*|miec)(?: \\w+){0,3} (?:w nosie|po dziurki w nosie)','\\bpo dziurki w nosie','\\b(?:sprzed|przed) (?:samego |samym )?nos(?:a|em)','\\bpod (?:samym )?nosem','\\bkrec\\w+ (?:na \\w+ )?nosem','\\b(?:utrzec|utar\\w*|zadziera\\w*|wtyka\\w*|wsadza\\w*|wscibia\\w*)(?: \\w+){0,2} nosa','\\bmam (?:do \\w+ )?nosa','\\bwodz\\w+ \\w+ za nos','\\bz nosem w \\w+',
  // głowa
  '\\bglow[ae] (?:pelna|zajeta|do gory|na karku|w chmurach|rodziny|muru)','\\bpeln\\w+ glow\\w+','\\b(?:nie )?miesci (?:mi )?sie (?:to )?(?:mi )?w glowie','\\bw glowie (?:mi )?(?:to )?(?:mi )?sie (?:to )?nie miesci','\\b(?:siedz\\w*|chodz\\w*|kraz\\w*) '+MI+'(?:w|po|na) glowie','\\b(?:mam|mial\\w*|masz)(?: \\w+){1,4} na glowie','\\b(?:z|do) glowy(?= |$)(?! boli)','\\b(?:lam\\w*|zawraca\\w*|susz\\w*|strac\\w*)(?: \\w+){0,2} glow[eay]','\\bzachodz\\w+ w glowe','\\bco dwie glowy','\\bspokojna glowa','\\b(?:sta\\w+|stoj\\w+) na glowie','\\bbij\\w+ glowa w mur',
  // ręce
  '\\brece (?:pelne|precz)','\\bpelne rece','\\b(?:od|pod|z pierwszej|z drugiej|na wyciagniecie|wolna|wolnej) rek[aei]','\\b(?:mi|nam|ci) (?:to )?na reke','\\bna reke (?:mi|nam)','\\bdwie lewe rece','\\breke na pulsie','\\b(?:umywa\\w*|zaciera\\w*|zalamuj\\w*|zalamal\\w*|rozlozy\\w*|rozklada\\w*) rece','\\breka reke myje','\\bdziuraw\\w+ rece','\\bz pustymi rekami','\\bw (?:dobr|swo|je|jej|obc|tw)\\w* rek\\w*','\\brek[aei] do (?:kwiat|roslin|zwierz|dzieci|interes|gotow)\\w*','\\breke (?:sobie )?(?:dam|dal\\w*)(?: sobie)? uciac','\\bdam (?:sobie )?reke uciac','\\bza rece','\\bz reka na sercu','\\bpoda\\w* (?:mi |sobie |mu |jej )?reke','\\bmacha\\w* (?:na \\w+ )?reka',
  // nogi, stopy, kolana
  '\\bnogi za pas','\\bdo gory nogami','\\b(?:od|do) \\w+ na nogach','\\bna nogach od \\w+','\\bsta\\w+ na (?:rowne )?nogi','\\blewa noga','\\bz lewej nogi','\\bpodstawi\\w* (?:mi |mu |jej )?nog[ei]','\\b(?:dac|dal\\w*) noge','\\bna (?:wysokiej|przyjacielskiej|kolezenskiej|rownej|jednej) stopie','\\bstop\\w* procentow\\w*','\\bod stop do glow','\\b(?:pisa\\w*|robi\\w*|zrobi\\w*) na kolanie','\\bna (?:lew|praw)\\w+ nog\\w+ (?:wsta)\\w*',
  // oczy, uszy
  '\\b(?:rzuc\\w*|gol\\w+) okiem','\\bna (?:pierwszy rzut )?oko(?= |$)','\\b(?:mam|miec|mial\\w*)(?: \\w+){0,3} na oku','\\bprzymk\\w* oko','\\bpuszcza\\w* (?:do \\w+ )?oko|\\bpusci\\w* (?:mi |do \\w+ )?oko','\\bw cztery oczy','\\b(?:nie )?(?:widzi\\w*|widzia\\w*)(?: \\w+){0,2} na oczy','\\bna wlasne oczy','\\bwpad\\w* (?:mi )?w (?:oko|ucho)','\\boko w oko','\\b(?:oderwac|odrywa\\w*)(?: \\w+){0,2} oczu','\\bklapki na oczach','\\bsol\\w* w oku','\\bpo (?:same )?uszy','\\bmimo uszu','\\bpowyzej uszu','\\buszy do gory','\\b(?:nadstaw\\w*|nastaw\\w*) (?:ucha|uszu|uszy)','\\bna ucho','\\bjednym uchem','\\buszy (?:mi )?wiedna',
  // plecy, kark, ramiona, serce, palce, brzuch, reszta
  '\\bza (?:moimi |jego |jej |naszymi )?plecami','\\bmam (?:\\w+ )?plecy (?:w|u)','\\bnoz\\w* w plecy','\\bodwroci\\w*(?: \\w+){0,2} plecami','\\bna karku','\\bna zlamanie karku','\\bna leb na szyje','\\bramie w ramie','\\b(?:do|z|od|bez|calego) serca','\\bna (?:kiwn\\w+ )?palcach (?:jednej )?reki','\\bkiwn\\w* palcem','\\bprzez palce','\\bpalce lizac','\\bmacza\\w* (?:w \\w+ )?palce','\\bpiec palcow','\\bdo gory brzuchem','\\bdziur\\w* w brzuchu','\\bnoz na gardle','\\bna boku(?= |$)','\\bz boku(?= |$)','\\brozpycha\\w*(?: \\w+){0,2} lokciami'
]
const ZWROTY=new RegExp(Z.join('|'),'g')
// Dosłownie, ale o rzeczy albo obrazie: rękawiczki na rękach, rysunek z trzema rękami.
const RZECZ=/\b(?:rekawi\w*|czapk\w*|kask\w*|sluchawk\w*|okular\w*|szalik\w*|pierscion\w*|obraczk\w*|kolczyk\w*|bransolet\w*|zegarek|tatuaz\w*|manicure|fryzur\w*|fryzjer\w*|farb\w*|krem\w*|szmink\w*|bizuteri\w*)\b/
const OBRAZ=/\b(?:na|ry)rysowa\w*|\brysun\w*|\bnamalowa\w*|\bmaluj\w*|\bportret\w*|\brzezb\w*|\bkarykatur\w*|\bselfie\b/
const MIEJSCE=/\b(?:na |w |z |do |o |nad )?(?:\w+ )?(?:glow\w*|rek\w*|rece|rak|nos\w*|uszy|uszach|uchu|ucho|szyi|szyj\w*|palc\w*|palec|ocz\w*|oko|nog\w*|stop\w*|dlon\w*|ramie\w*|ramion\w*)\b/g
export const maObjaw=t=>OBJAW.test(t)
export function bezPotocznych(t){
  const p=t.replace(NIEPOROZUMIENIE,' ')
  if(OBJAW.test(p))return t
  const z=p.replace(WZMOCNIENIE,' ').replace(ZWROTY,' ')
  return RZECZ.test(z)||OBRAZ.test(z)?z.replace(MIEJSCE,' '):z
}
