// Kandydat do zamkniętej Bety: komplet prób laboratoryjnych na jednym, czystym commicie.
//   node one/convergence/kandydat.mjs [--mutacje] [--zapisz] [--logi <katalog poza repozytorium>]
// Przerwany przebieg wznawia ta sama komenda z tym samym katalogiem logów, także w świeżej kopii tego samego commita.
// Zielony wynik znaczy wyłącznie „można przekazać do odbioru”. Ten program nigdy nie ogłasza wydania.
// Bramka przechodzi dopiero z dowodem w wyjściu. Kod 0 bez dowodu, przerwanie i brak narzędzia to niezaliczenie.
import {nazwyProb} from './warianty.mjs'
import {pozaOdbiorem} from '../moduly.mjs'
import {spawnSync} from 'node:child_process'
import {appendFileSync,closeSync,existsSync,mkdirSync,mkdtempSync,openSync,readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'

// Dokładne wersje złożone w tym checkpoincie. `obcy` nie może znaleźć się w historii: to pierwszy własny
// commit gałęzi Cloud Lab, więc kontrola obejmuje każdy jej późniejszy stan.
export const ZRODLA=[
  {nazwa:"Identity V",galaz:"codex/astra-biegamy-identity",sha:"b074d004c246dd66250c04da7d12c912afd22a98"},
  {nazwa:"Poprawki po GC II",galaz:"codex/one-gc2-poprawki",sha:"b53c478724e3764693badb96754fb8bc6fa7998c"},
  {nazwa:"Mirror M4",galaz:"codex/human-performance-lab",sha:"71c6447b602d1566d2ee1da1bf76b42f46f8357d"},
  {nazwa:"Soul III",galaz:"codex/astra-biegamy-soul",sha:"9b6b0b3788b65d94b22d8aa36e54d83a9b1955ce"},
  {nazwa:"M3 i stadion S7, PostgreSQL w laboratorium",galaz:"codex/human-performance-lab",sha:"72a124e7745ac910e4bd458814a0f1ac17bbfe63"},
  {nazwa:"Soul I",galaz:"codex/astra-biegamy-soul",sha:"4e74ceb1a437665b10577698baca6167cec8edba"},
  {nazwa:"Human Performance Lab M2",galaz:"codex/human-performance-lab",sha:"fee4b5019e1f338d418e884a0eca9da5af7748a9"},
  {nazwa:'GC III',galaz:'codex/astra-grand-convergence-iii',sha:'4e89195bc96ae61a6f89d89837ddc7d1c3727181'},
  {nazwa:'GC II Windows',galaz:'codex/one-grand-convergence-ii',sha:'dca63a2ada247df0494ab4f7a74e023295953299'},
  {nazwa:'Athletics S6',galaz:'codex/world-athletics-s6',sha:'fc3ef774dc1dc3b320f429b6b53ccec52778cb0c'},
  {nazwa:'Sieć ulic',galaz:'codex/astra-ulica-fabianka',sha:'e5aec621c2ead4311de9ca8bd875563817eb8316'},
  {nazwa:'Visual Mirror Next M1',galaz:'codex/visual-mirror-next',sha:'ec88cc2752501a31355c6d9dd07a09c89f425e9c'},
  {nazwa:'GC II, tydzień i odnowienie kontekstu',galaz:'codex/one-grand-convergence-ii',sha:'215e9bb06b81ae2470ab91174380fdcc21ba2f45'},
  {nazwa:'Stadion S5',galaz:'codex/world-athletics-stadium',sha:'db94130203577ffb6b1eed1d24ee199cdff16148'},
  {nazwa:'Pracownia BM 1.0',galaz:'codex/astra-city-of-good-heritage',sha:'4dce608b289e4b12371a891b5d03d241d5156d23'},
  {nazwa:'One',galaz:'codex/biegamy-one-integration',sha:'1eba3cb1421a9138dff7d5dde43a5f405319cc29'},
  {nazwa:'Heritage RC2 (Preview)',galaz:'codex/heritage-integration-preview',sha:'a63a5f5fc130b603d3c2374c8cf4dab542d94501'},
  {nazwa:'Genesis',galaz:'codex/biegamy-genesis-foundation',sha:'5ec25394630f1100e3965c68bfa1e0eacea57596'},
  {nazwa:'Zero Ghosts z niezależnym PASS',galaz:'codex/biegamy-convergence-lab',sha:'9404d5633fc8573fb57ed703d786f0475c85f24e'},
  {nazwa:'main z ochroną Pages (PR #10)',galaz:'main',sha:'22628977d5c07ebfe076df56ca3941b028d823cc'},
  {nazwa:'kandydat RC1',galaz:'codex/biegamy-convergence-lab',sha:'5a5bc2ea0de7ed5e38bf42a8dbe8fa1bb364a4f9'},
  {nazwa:'nominowany RC2',galaz:'codex/biegamy-convergence-lab',sha:'a6ebcaa7bc4d451ff2f3b6e4f1a1883d41b1f4da'},
  {nazwa:'poprawki po audycie RC2',galaz:'codex/biegamy-rc2-poprawki',sha:'686d5060857969024ea64c871b04193ae2d828fc'},
  {nazwa:'przejście z BiegaMy.run',galaz:'codex/biegamy-migration-ready',sha:'10d65d1dc6519211ec317af05275019fc91229f9'},
  {nazwa:'Heritage Complete',galaz:'codex/heritage-complete',sha:'cdb18c33d9efd84ce556fa0a1cf448b7f4936f9e'},
  {nazwa:'Real Athlete III',galaz:'codex/real-athlete-iii-tests',sha:'234374c34a2b0702e268b54719da7bd76dc205a2'},
  {nazwa:'zgody na dane o zdrowiu',galaz:'codex/biegamy-zgody-zdrowie',sha:'30755e3e196acd20b1cb3954a8e95dbf554c2ff0'},
  {nazwa:'wybór biegu i stabilność Windows',galaz:'codex/rc3-windows-stability',sha:'42a2a66c5fd7634fe2806aa14ea29686e277b372'},
  {nazwa:'mutacje z asercją',galaz:'codex/rc3-mutacje-asercje',sha:'d791b6ed21666f46db0c49557b0f99f237c0de70'},
  {nazwa:'Feature Parity II',galaz:'claude/sweet-hamilton-fh9lie',sha:'6ca7f9805eda1a5e238d604f8c25d68ee8dcefea'},
  {nazwa:'Signature i World 2.0',galaz:'codex/world-2',sha:'c00d8326e68544cc50f4811eabca2ad1615c21a9'},
  {nazwa:'Operation One, przekazanie końcowe',galaz:'claude/sweet-hamilton-fh9lie',sha:'10e1fdaeb41c5714ee08c4bf252ddcd00b92b769'},
  {nazwa:'bezpieczeństwo i cykl życia zgód',galaz:'codex/one-privacy-security',sha:'d176397910105059b9b695824ade04b5785f69ea'},
  {nazwa:'zamrożony kandydat Release Gate',galaz:'codex/biegamy-rc3-zlozenie',sha:'3e2d68459f4c5794409ab52a8bca67248d5a3e56'},
  {nazwa:'Universe 3.0',galaz:'codex/universe-3',sha:'2c3aab5018cee918d29548093e33dc5bb7bff8ea'},
  {nazwa:'World, dolina Świetlika',galaz:'codex/world-beyond-reality',sha:'c38d772674e611fb3562a1cd980db473c301a4d6'},
  {nazwa:'Signature i strony publiczne',galaz:'claude/sweet-hamilton-fh9lie',sha:'5e21869634842debbd340136015b6a589c3a71dc'},
  {nazwa:'Studio OS',galaz:'claude/adoring-mayer-pew213',sha:'8bf15661740e6728388c4b30ab0f7e12296d4d69'},
  {nazwa:'Wiesław w laboratorium',galaz:'codex/one-czeslaw-intelligence',sha:'9ac8498cd52fef12c72152fdb24a7f966bf34deb'},
  {nazwa:'Grand Convergence, pierwsze wspólne wydanie',galaz:'codex/one-grand-convergence',sha:'11ab4418bb6c7429456e1543bd84a3d40f18633d'},
  {nazwa:'następne wydanie, zamrożone do audytu',galaz:'codex/one-nastepne',sha:'b3e3ac5fd90cc53bf72216d10521778cc425d4f1'},
  {nazwa:'Universe 4',galaz:'codex/universe-4',sha:'4be098d49252769028d1c701726abf7da46324a5'},
  {nazwa:'Design System 3.0',galaz:'codex/astra-total-design-transformation',sha:'bf2110086c6b92947deef36f492b4ee1a8145f9d'},
  {nazwa:'Signature Experience',galaz:'codex/astra-signature-experience',sha:'c5b3ea90b1e5bebd5f515e67936add6ee2864652'},
  {nazwa:'Wiesław: inteligencja i osobowość',galaz:'codex/czeslaw-next-intelligence',sha:'2d00ed02f2fc73c3e7212a9c34fd165eadbd8f54'},
  {nazwa:'Wiesław: wspólna tożsamość',galaz:'codex/wieslaw-identity',sha:'22058aedaa26c22882f26070776c4af5257f3e6b'},
  {nazwa:'Wiesław: przymiarka zmiany i laboratorium rozmowy',galaz:'codex/astra-wieslaw-intelligence',sha:'664a333e26c930b268e27c82bfbaa23c6b4c733f'},
  {nazwa:'Wiesław: wiedza sportowa, źródła odpowiedzi i fundament pod przyszły model',galaz:'codex/astra-intelligence-foundation',sha:'64568fb8c2687000ddf90a087d355cc5d3ad9686'},
  {nazwa:'zawodnik i trener Ultimate',galaz:'codex/athlete-coach-ultimate',sha:'66f2c014f4f394ff2848a55493edda7677e0dd8f'},
  {nazwa:'Studio OS Flagship',galaz:'codex/studio-os-intelligent-gym',sha:'6d9b081eae8192fb453eb9925c9d118c60963b3c'},
  {nazwa:'World, żywy świat (z wielką rozbudową G9)',galaz:'codex/world-living-world',sha:'76aebc90edc7c4c7c9bba3c34be65ccb3080a067'},
  {nazwa:'World: parcelowanie sektorów i cele planu',galaz:'codex/world-performance-immersion',sha:'64bae78c0e779057a503911016d174a087a463c4'},
  // Trzy nowe twarze czekają na wybór Filipa i Kasi. Do tego czasu ich pliki nie mogą się tu znaleźć.
  {nazwa:'Wiesław Alive, wygląd bez decyzji',galaz:'codex/czeslaw-alive',sha:'c3d9c3d74fce753e5f32b6e3f85fe06d24632062',obcy:true},
  {nazwa:'Heritage Cloud Lab',galaz:'codex/biegamy-cloud-lab',sha:'67dc08d47f9e9cc82e27887a980fef994ebcbff2',obcy:true}
]

// Macierz 15 blokad zamkniętej Bety. Zielony przebieg tego programu nie podnosi żadnego stopnia.
// Dowód, zależność i pozostałe działania: KANDYDAT-BETA.md, tam muszą być te same stopnie.
export const STOPNIE=['laboratoryjnie','do rzeczywistego odbioru','odebrane na prawdziwym środowisku','do wydania']
const [LAB,ODBIOR]=STOPNIE
export const BLOKADY=[
  {id:'B1',opis:'niezależny audyt Genesis, Convergence i hostingu na jednym commicie',kto:'Astra Cloud',stopien:LAB},
  {id:'B2',opis:'niezależny zestaw RC2 na dokładnym SHA, bez kalibracji',kto:'Astra Cloud',stopien:LAB},
  {id:'B3',opis:'logowanie sprawdzone tylko u próbnego wydawcy',kto:'Filip (projekt testowy Supabase), potem Klaudiusz',stopien:ODBIOR},
  {id:'B4',opis:'hosting ma instalator i próby, nie ma serwera',kto:'Filip (serwer, subdomena, druga lokalizacja)',stopien:ODBIOR},
  {id:'B5',opis:'zmiany w plikach One i Heritage czekają na przyjęcie przez właścicielki',kto:'lokalna Astra i Astra Cloud',stopien:LAB},
  {id:'B6',opis:'bramka FIT decyzją operatora',kto:'lokalna Astra (przyjęte), odbiór Astra Cloud',stopien:ODBIOR},
  {id:'B7',opis:'zawodnik wycofuje własny bieg bez zgody trenera',kto:'lokalna Astra (przyjęte), odbiór Astra Cloud',stopien:ODBIOR},
  {id:'B8',opis:'typ treningu w dzienniku i odznakach',kto:'lokalna Astra (przyjęte), odbiór Astra Cloud',stopien:ODBIOR},
  {id:'B9',opis:'zasady moderacji, druga osoba do odwołań',kto:'Filip',stopien:ODBIOR},
  {id:'B10',opis:'retencja, polityka prywatności, treść zgód na dane o zdrowiu',kto:'Filip z prawnikiem',stopien:ODBIOR},
  {id:'B11',opis:'PWA na prawdziwym telefonie i prawdziwy zegarek. APK nie blokuje pierwszej Bety',kto:'Filip',stopien:ODBIOR},
  {id:'B12',opis:'publikacja main nie wystawia katalogu one',kto:'Filip (scalone), odbiór Astra Cloud',stopien:ODBIOR},
  {id:'B13',opis:'pojemność ponad 100 osób i sesji',kto:'lokalna Astra (przyjęte), pomiar na serwerze Filip',stopien:ODBIOR},
  {id:'B14',opis:'cel tygodnia, własne zajęcia i wejścia studia',kto:'lokalna Astra (przyjęcie)',stopien:LAB},
  {id:'B15',opis:'zawodnik zachowuje plany po zmianie trenera',kto:'lokalna Astra (przyjęcie)',stopien:LAB}
]

// Ustalenia niezależnego odbioru, które czekają na decyzję albo na właściciela modułu. Próba każdego jest w zestawie i dziś pada, więc nie da się o nim
// zapomnieć. Odłożony test spoza tej listy zatrzymuje odbiór tak jak dotąd, a ustalenie, którego próba zniknęła, też go zatrzymuje.
// 24.12.2026: oba ustalenia etapu 1 (odbiór 6b, suma akcji po usunięciu uczestnika, i odbiór 7, zakres „odczucia”) są zamknięte. Ich próby
// przechodzą bez odłożenia, więc lista jest pusta. Nowe ustalenie trafia tu razem z odłożoną próbą.
export const USTALENIA=[]

const liczba=(log,nazwa)=>Number(log.match(new RegExp('^ℹ '+nazwa+' (\\d+)$','m'))?.[1]??NaN)
export function testy(log,najmniej,ustalenia=[]){
  const w=Object.fromEntries(['tests','pass','fail','cancelled','skipped','todo'].map(n=>[n,liczba(log,n)]))
  const odlozone=[...new Set([...log.matchAll(/^\s*[✔✖⚠] (.+?) \([\d.]+ms\) # .+$/gm)].map(x=>x[1]))]
  const znane=odlozone.length===ustalenia.length&&ustalenia.every(u=>odlozone.some(n=>n.startsWith(u.proba+' · ')))
  const ok=w.tests>=najmniej&&w.fail===0&&w.cancelled===0&&w.todo===ustalenia.length&&znane&&w.pass+w.skipped+w.todo===w.tests
  return {ok,wynik:w.pass+'/'+w.tests+(w.skipped?', pominięte '+w.skipped:'')+(w.todo?', otwarte ustalenia '+w.todo:''),pominiete:[...log.matchAll(/^\s*﹣ (.+?)(?: \([\d.]+ms\))?(?: # .*)?$/gm)].map(x=>x[1])}
}
const zawiera=(wzor,wynik)=>log=>({ok:wzor.test(log),wynik:wynik??(log.match(wzor)?.[0]??'brak dowodu').trim().slice(0,160)})
const kroki=(log,ile)=>{
  const oceny=[...log.matchAll(/^\s*(\d+)\. (zaliczony|częściowy|niezaliczony|NIEZALICZONY)\s/gm)]
  const n=o=>oceny.filter(x=>x[2].toLowerCase()===o).length
  return {ile:oceny.length===ile,zaliczone:n('zaliczony'),czesciowe:n('częściowy'),niezaliczone:n('niezaliczony')}
}
// Krok częściowy nie jest zaliczony. Kandydat przechodzi tylko z kompletem.
const komplet=(log,ile)=>{const k=kroki(log,ile);return {ok:k.ile&&k.zaliczone===ile&&testy(log,1).ok,wynik:k.zaliczone+'/'+ile+' zaliczonych, częściowe '+k.czesciowe+', niezaliczone '+k.niezaliczone}}
const node=(...args)=>[process.execPath,'--no-warnings',...args]
// Ta sama bramka, którą GitHub uruchamia przy każdej publikacji: sekrety, dane osób i dostęp dla niezalogowanych.
// Zakres od ostatniego commita z niezależnym odbiorem, a nie od poprzedniej publikacji, więc nowszy commit niczego nie zasłania.
const ZAKRES=ZRODLA.find(z=>z.nazwa.startsWith('Zero Ghosts')).sha+'..HEAD'
// Moduł niezależny, którego to wydanie nie dopuszcza, nie zatrzymuje całości: jego własne próby wypadają z listy (moduly.mjs).
const OBOK=pozaOdbiorem()
// Wzorzec one/*.test.mjs obejmuje też próby modułów, więc gdy trzeba którąś pominąć, lista staje się jawna.
export function lista(obok,pliki=readdirSync(new URL('../',import.meta.url))){
  const zOne=obok.some(f=>/^one\/[^/]+$/.test(f))?pliki.filter(n=>n.endsWith('.test.mjs')).sort().map(n=>'one/'+n):['one/*.test.mjs']
  return ['tests/*.test.js',...zOne,'one/world/test.mjs','one/next/test.mjs'].filter(f=>!obok.includes(f))
}
export const BRAMKI=[
  {nazwa:'bramka commita jak na GitHubie',polecenie:node('tools/bramka-commit.js','--ci','--zakres',ZAKRES),
    dowod:log=>({ok:log.includes('BRAMKA — zakres '+ZAKRES+' ')&&/^\s*✅ /m.test(log)&&!log.includes('✖'),wynik:log.match(/\((\d+ plik[^)]*)\)/)?.[1]??'brak dowodu'})},
  // Wynik liczy się tylko z kompletnego środowiska (SRODOWISKO-ODBIORU.md). Bez niego braki wyglądają jak błędy, a pominięcia jak sukces.
  {nazwa:'środowisko odbioru kompletne',polecenie:node('one/odbior-srodowisko.mjs'),dowod:zawiera(/^Środowisko kompletne\. Testy na tym komputerze: \d+ plików.*$/m)},
  {nazwa:'pełna regresja',polecenie:node('--test','--test-concurrency=2','--test-timeout=180000',...lista(OBOK.testy)),dowod:log=>testy(log,5900,USTALENIA)},
  {nazwa:'23 kroki w jednej organizacji z restartem i usunięciem konta',polecenie:node('--test','--test-reporter=spec','one/convergence-beta23.test.mjs'),
    dowod:log=>{
      const komplet=['One','World'].every(k=>{
        const kroki=log.split('\n').filter(l=>l.startsWith(k+' ')).map(l=>Number(l.split(' ')[1]))
        return kroki.length===23&&kroki.every((n,i)=>n===i+1)
      })
      return {ok:komplet&&testy(log,2).ok,wynik:komplet?'One 23/23, World 23/23':'brak pełnej ścieżki'}
    }},
  {nazwa:'20 kroków, organizacja syntetyczna',polecenie:node('--test','--test-reporter=spec','one/convergence-odbior.test.mjs'),
    dowod:log=>komplet(log,20)},
  {nazwa:'15 kroków, dowolna nowa organizacja',polecenie:node('--test','--test-reporter=spec','one/convergence-final.test.mjs'),
    dowod:log=>komplet(log,15)},
  {nazwa:'C1 i C2',polecenie:node('--test','--test-reporter=spec','one/heritage/odbior-convergence-iii.mjs'),dowod:log=>testy(log,3)},
  {nazwa:'Heritage z wymaganym zatwierdzeniem FIT',polecenie:node('one/heritage/odbior.mjs','--wymagaj-zatwierdzenia'),dowod:zawiera(/^16–17 · .+$/m)},
  {nazwa:'bramka Beta Astry Cloud',polecenie:node('one/convergence/siec.mjs','--',...node('one/heritage/beta.mjs')),
    dowod:log=>{const ok=(log.match(/^\S+ OK$/gm)??[]).length;return {ok:ok===8&&/^proba OK$/m.test(log)&&/nieoczekiwane hosty 0/.test(log),wynik:ok+'/8'}}},
  {nazwa:'restart trzech procesów',polecenie:node('one/odbior-restart.mjs'),dowod:zawiera(/^OK: trzy procesy.+$/m)},
  {nazwa:'aktualizacja z Convergence III, RC1, Zero Ghosts i RC2, powrót',polecenie:node('one/convergence/proba-aktualizacji.mjs'),
    dowod:log=>{const ok=(log.match(/^OK · bazy z .+$/gm)??[]).length;return {ok:ok===4,wynik:ok+'/4'}}},
  {nazwa:'docelowy kontrakt FIT',polecenie:node('one/convergence/proba-kontraktu-fit.mjs'),dowod:zawiera(/^OK · docelowy kontrakt[\s\S]+^OK · testy bramki One.+$/m)},
  {nazwa:'hosting: HTTPS, kopie, lustro, nadzór',polecenie:['unshare','-rn','python3','one/hosting/bez-sieci.py',...node('one/hosting/proba.mjs')],
    dowod:log=>({ok:/^Hosting: 13 z 13 kroków/m.test(log)&&/^Sieć zewnętrzna: niedostępna$/m.test(log),wynik:log.match(/^Hosting: \d+ z \d+/m)?.[0]??'brak dowodu'})},
  // 41/56 przed końcem 3000 s na 53731dd5. Zachowaj limity każdej próby
  // i osobny dowód każdego zestawu, tak aby wznowić tylko przerwaną część.
  ...[0,15,30,45,60].flatMap((od,i)=>{
    // Ostatnia część bierze resztę, żeby dopisana próba nie wypadła z odbioru po cichu.
    const lista=nazwyProb.slice(od,od===60?undefined:od+15).filter(n=>!OBOK.proby.includes(n))
    if(!lista.length)return []
    return [{nazwa:'Chromium pod izolacją, część '+(i+1),polecenie:node('one/convergence/proby.mjs',...lista),dowod:log=>{
      const wykonane=[...log.matchAll(/^PROBA (.+?) +kod 0 · nieoczekiwane brak · inne /gm)].map(m=>m[1])
      const ok=wykonane.length===lista.length&&lista.every((n,j)=>wykonane[j]===n)&&log.split(/\r?\n/).includes('Wszystkie próby czyste: '+lista.length)
      return {ok,wynik:wykonane.length+'/'+lista.length}
    }}]
  }),
  // Czysty serwer od pierwszego polecenia do Bety: instalacja, aktualizacja, powrót, usunięte konto i utrata serwera. Wymaga root i sshd.
  {nazwa:'instalator serwera',polecenie:node('one/hosting/vps/proba-instalatora.mjs'),dowod:zawiera(/^Instalator: 20 z 20$/m)},
  {nazwa:'niezawodność w ruchu',polecenie:node('one/hosting/proba-niezawodnosci.mjs'),dowod:zawiera(/^Niezawodność: \d+ czynności, 10 przerw, \d+ urwanych połączeń, żadnej podwójnej ani zgubionej rzeczy.*$/m)},
  // Potrzebuje Postgresa 15, 16 albo 17 na tym komputerze. Baza powstaje na czas próby i znika.
  {nazwa:'przejście ze starego BiegaMy.run i powrót',polecenie:node('one/migracja/polecenie.mjs','proba'),dowod:zawiera(/^PRZEJŚCIE: 15 z 15 kroków.+$/m)}
]
const wszystkie=zawiera(/^Wykryto wszystkie \d+/m)
// Zestaw Heritage nie wypisuje podsumowania, więc liczymy jego wiersze.
const heritage=log=>{const n=(log.match(/^wykryta /gm)??[]).length;return {ok:n>=25&&!/^sprawdź /m.test(log),wynik:'wykryte '+n}}
// Najdłuższy zestaw idzie w częściach, żeby przerwanie nie kasowało całej pracy. Dowód sprawdza, że części pokrywają całość.
const CZESCI=[[1,100],[101,200],[201,300],[301,400],[401,500],[501,9999]]
const czesc=([od,po])=>log=>{
  const m=log.match(/^Wykryto wszystkie (\d+) z wybranych \(całość: (\d+)\)$/m),n=Number(m?.[1]),calosc=Number(m?.[2])
  return {ok:n>0&&n===Math.min(calosc,po)-od+1&&(po<9999?calosc>po:true),wynik:m?m[0]:'brak dowodu'}
}
export const MUTACJE=[
  ['mutacje Genesis','one/genesis/mutacje.mjs'],
  ...CZESCI.map((c,i)=>['mutacje Convergence, część '+(i+1),'one/convergence/mutacje.mjs',czesc(c),c.join('-')]),
  ['mutacje Heritage','one/heritage/mutacje.mjs',heritage],
  ['mutacje One','one/mutacje.mjs'],['mutacje rozmówcy','one/mutacje-rozmowcy.mjs'],['mutacje akcji One','one/mutacje-akcji.mjs'],['mutacje IX One','one/mutacje-ix.mjs'],['mutacje przejścia','one/migracja/mutacje.mjs'],['mutacje kilometrów','one/migracja/mutacje-kilometrow.mjs'],['mutacje zgód','one/convergence/mutacje-zgod.mjs'],['mutacje wspólnego złożenia','one/mutacje-wspolne.mjs'],['mutacje serwera','one/mutacje-serwera.mjs'],['mutacje Studio OS','one/studio/mutacje.mjs'],['mutacje narzędzi','one/mutacje-narzedzi.mjs'],['mutacje Wiesława','one/mutacje-wieslawa.mjs'],['mutacje World i Areny w przeglądarce','one/world/qa/mutacje.mjs']
].map(([nazwa,plik,dowod=wszystkie,...args])=>({nazwa,polecenie:node(plik,...args),dowod}))

// Wynik `git merge-base --is-ancestor`: 0 jest w historii, 1 nie ma, 128 nieznany commit. W płytkiej kopii
// nieznany commit niczego nie dowodzi, bo historia jest ucięta.
export const wSkladzie=(z,status,plytkie)=>z.obcy?status===1||status===128&&!plytkie:status===0

export function ocen(b,r){
  const log=[r.stdout,r.stderr].join('\n'),d=b.dowod(log)
  const powod=r.error?.message??(r.signal?'przerwano: '+r.signal:r.status!==0?'kod '+r.status:d.ok?null:'brak dowodu')
  return {nazwa:b.nazwa,ok:powod===null,wynik:d.wynik,...(powod?{powod}:{}),...(d.pominiete?.length?{pominiete:d.pominiete}:{})}
}
// Wznowienie nie ufa zapisanej ocenie. Liczy się wynik tego samego commita i Node, którego log nadal zawiera dowód.
export function doWznowienia(stan,{commit,node},lista,log){
  if(!commit||stan?.commit!==commit||stan.node!==node)return []
  return lista.flatMap(b=>{
    const w=stan.bramki?.find(x=>x.nazwa===b.nazwa&&x.ok===true)
    const r=w&&ocen(b,{status:0,stdout:log(b.nazwa)??'',stderr:''})
    return r?.ok?[{...w,...r}]:[]
  })
}
export function werdykt({czyste,zrodla,bramki},wymagane=BRAMKI){
  const brak=[]
  if(czyste!==true)brak.push('drzewo robocze z niezatwierdzonymi zmianami')
  for(const z of ZRODLA)if(zrodla?.find(x=>x.sha===z.sha)?.ok!==true)brak.push('źródło '+z.nazwa)
  for(const b of wymagane)if(bramki?.find(x=>x.nazwa===b.nazwa)?.ok!==true)brak.push(b.nazwa)
  return {kandydat:brak.length===0,wydanie:false,brak,blokady:BLOKADY.map(b=>b.id)}
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  if(process.platform!=='linux')throw Error('Pełny odbiór wymaga Linux. Na Windows użyj odbior-windows.py.')
  if(!(await import('../supabase-test/postgres.mjs')).jestPostgres)throw Error('Brak PostgreSQL. Odbiór zatrzymany przed pierwszą próbą.')
  const glowny=fileURLToPath(new URL('../../',import.meta.url))
  const git=(...a)=>spawnSync('git',a,{cwd:glowny,encoding:'utf8',maxBuffer:1e8})
  const wymagane=process.argv.includes('--mutacje')?[...BRAMKI,...MUTACJE]:BRAMKI
  const wersja=readFileSync(new URL('../.node-version',import.meta.url),'utf8').trim()
  if(process.version.replace('v','')!==wersja)throw Error('Odbiór wymaga Node '+wersja+', uruchomiono '+process.version)
  const plytkie=git('rev-parse','--is-shallow-repository').stdout.trim()!=='false'
  const raport={commit:git('rev-parse','HEAD').stdout.trim(),node:wersja,
    czyste:git('status','--porcelain').stdout==='',
    zrodla:ZRODLA.map(z=>{
      const {status}=git('merge-base','--is-ancestor',z.sha,'HEAD')
      return {nazwa:z.nazwa,sha:z.sha,ok:wSkladzie(z,status,plytkie),...(z.obcy?{uwaga:'celowo niewłączony'}:{})}
    }),bramki:[]}
  if(!raport.commit)throw Error('Odbiór wymaga repozytorium git')
  if(!raport.czyste)throw Error('Odbiór wymaga czystego drzewa. Przerwany przebieg mutacji mógł zostawić zmieniony plik: użyj świeżej kopii tego commita')
  const nrLogi=process.argv.indexOf('--logi')
  if(nrLogi>0&&(!process.argv[nrLogi+1]||(resolve(process.argv[nrLogi+1])+sep).startsWith(glowny)))throw Error('Katalog logów musi leżeć poza repozytorium')
  const logi=nrLogi>0?resolve(process.argv[nrLogi+1]):mkdtempSync(join(tmpdir(),'kandydat-'))
  mkdirSync(logi,{recursive:true})
  const plikLogu=nazwa=>join(logi,nazwa.replace(/[^\p{L}\d]+/gu,'-')+'.log'),plikStanu=join(logi,'stan.json')
  const czytaj=p=>existsSync(p)?readFileSync(p,'utf8'):null
  const poprzednie=doWznowienia(JSON.parse(czytaj(plikStanu)??'null'),raport,wymagane,nazwa=>czytaj(plikLogu(nazwa)))
  console.log('Commit '+raport.commit+' · logi '+logi)
  for(const b of wymagane){
    const wczesniej=poprzednie.find(x=>x.nazwa===b.nazwa)
    if(wczesniej){
      raport.bramki.push(wczesniej)
      console.log('wcześniej    '+wczesniej.nazwa+' · '+wczesniej.wynik+' · '+wczesniej.sekundy+' s · '+wczesniej.zakonczono)
      continue
    }
    // Wyjście idzie prosto do pliku. Przez potok program, który kończy się od razu po wypisaniu wyniku, potrafił zgubić ostatnie wiersze, a z nimi dowód.
    const start=Date.now(),log=plikLogu(b.nazwa),wyjscie=openSync(log,'w')
    // Windows ma dłuższe operacje dyskowe. W Linuksie pozostaje 3000 s na grupę.
    const r=spawnSync(b.polecenie[0],b.polecenie.slice(1),{cwd:glowny,encoding:'utf8',maxBuffer:1e9,timeout:process.platform==="win32"?7.2e6:3e6,env:{...process.env,TZ:'Europe/Warsaw'},stdio:['ignore',wyjscie,'pipe']})
    closeSync(wyjscie)
    r.stdout=readFileSync(log,'utf8')
    appendFileSync(log,['',r.stderr,r.error].join('\n'))
    const w={...ocen(b,r),sekundy:Math.round((Date.now()-start)/1000),zakonczono:new Date().toISOString()}
    raport.bramki.push(w)
    writeFileSync(plikStanu,JSON.stringify({commit:raport.commit,node:wersja,bramki:[...raport.bramki]},null,1)+'\n')
    console.log((w.ok?'zaliczona    ':'NIEZALICZONA ')+w.nazwa+' · '+w.wynik+(w.powod?' · '+w.powod:'')+' · '+w.sekundy+' s')
  }
  // Próby nie mogą zostawiać śladów w drzewie, na którym wydają wynik.
  raport.czyste=raport.czyste&&git('status','--porcelain').stdout===''
  raport.werdykt=werdykt(raport,wymagane)
  const {kandydat,brak}=raport.werdykt
  console.log(kandydat?'KANDYDAT: komplet prób laboratoryjnych przeszedł. Można przekazać do odbioru.':'TO NIE JEST KANDYDAT. Brakuje: '+brak.join(', '))
  if(USTALENIA.length)console.log('Otwarte ustalenia niezależnego odbioru: '+USTALENIA.length+'\n'+USTALENIA.map(u=>'  '+u.proba+' · '+u.opis+' · '+u.kto).join('\n'))
  console.log('WYDANIE: nie. Otwarte blokady: '+BLOKADY.length+' (KANDYDAT-BETA.md)')
  if(process.argv.includes('--zapisz'))writeFileSync(new URL('./KANDYDAT.json',import.meta.url),JSON.stringify(raport,null,1)+'\n')
  process.exitCode=kandydat?0:1
}
