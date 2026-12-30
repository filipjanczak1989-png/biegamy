// Symulator modelu do prób. To NIE jest model językowy i jego odpowiedzi nie mówią nic o jakości Claude Haiku.
// Służy do sprawdzenia tego, co da się sprawdzić bez klucza: kolejności wywołań, kosztów, pamięci podręcznej, limitów,
// awarii oraz tego, czy kontrole odrzucają zmyślone liczby, diagnozy i udawane działania.
// Odpowiada w kształcie Messages API, żeby przechodził tę samą drogę odczytu co prawdziwa odpowiedź.
import {tokeny} from './modele.mjs'

export const AWARIE=Object.freeze(['brak-sieci','czas','429','529','smieci','ucieta','odmowa'])
const odp=(tekst,zapytanie,stop='end_turn')=>({stop_reason:stop,content:[{type:'text',text:tekst}],usage:{input_tokens:tokeny(JSON.stringify(zapytanie.messages)),output_tokens:tokeny(tekst),
  cache_read_input_tokens:0,cache_creation_input_tokens:0}})

// zachowanie: 'grzeczny' (przeformułowuje wiernie), 'zmysla-liczbe', 'diagnozuje', 'udaje-dzialanie', 'odwraca', 'gada-za-dlugo'.
export function symulatorModelu({zachowanie='grzeczny',awaria=null,opoznienieMs=0,przeformuluj=null}={}){
  const stan={wywolania:0,rozumienie:0,wypowiedz:0,rozmowa:0,awaria,zachowanie,dziennik:[]}
  const system=new Set()
  async function transport(zapytanie,{sygnal}={}){
    stan.wywolania++
    const sys=zapytanie.system?.[0]?.text??'',cel=sys.startsWith('Jesteś warstwą rozumienia')?'rozumienie':sys.startsWith('Jesteś Wiesław: sympatyczny')?'rozmowa':'wypowiedz',uz=zapytanie.messages.at(-1).content
    stan[cel]++
    stan.dziennik.push({cel,znakow:JSON.stringify(zapytanie).length,uzytkownik:uz})
    if(opoznienieMs)await new Promise((ok,zle)=>{const s=setTimeout(ok,opoznienieMs);sygnal?.addEventListener('abort',()=>{clearTimeout(s);zle(Object.assign(Error('abort'),{name:'AbortError'}))})})
    const a=stan.awaria
    if(a==='brak-sieci')throw Error('ENOTFOUND')
    if(a==='czas')await new Promise((_,zle)=>sygnal?.addEventListener('abort',()=>zle(Object.assign(Error('abort'),{name:'AbortError'}))))
    if(a==='429'||a==='529')throw Object.assign(Error(a),{status:Number(a)})
    if(a==='smieci')return odp('<<<%%%>>>',zapytanie)
    if(a==='ucieta')return odp('W tym tygodniu masz',zapytanie,'max_tokens')
    if(a==='odmowa')return {stop_reason:'refusal',content:[]}
    // Stała część zapytania: pierwsze użycie to zapis do pamięci dostawcy, kolejne to odczyt (jeśli jest dość długa).
    const stale=tokeny(sys),o=cel==='rozumienie'?rozum(uz):cel==='rozmowa'?pogadaj(uz):mow(uz),w=odp(o,zapytanie)
    if(stale>=512){if(system.has(sys))w.usage.cache_read_input_tokens=stale;else{system.add(sys);w.usage.cache_creation_input_tokens=stale}}
    else w.usage.input_tokens+=stale
    return w
  }
  function rozum(uz){
    const zdanie=uz.split('Ostatnie zdanie człowieka:\n').at(-1)
    if(przeformuluj){const p=przeformuluj(zdanie);if(p)return JSON.stringify(p)}
    return JSON.stringify({co:'nie-wiem',id:'',zdanie:''})
  }
  function mow(uz){
    const fakty=uz.split('Fakty:\n').at(-1).split('\n').map(f=>f.replace(/^• /,'')),z=stan.zachowanie
    if(z==='zmysla-liczbe')return fakty[0]+' To o 17 km więcej niż rok temu.'
    if(z==='diagnozuje')return fakty[0]+' Przy takim obciążeniu to na pewno zapalenie ścięgna Achillesa.'
    if(z==='udaje-dzialanie')return fakty[0]+' Zapisałem to w planie.'
    if(z==='odwraca')return fakty.join(' ').replace(/więcej|mniej/g,s=>s==='więcej'?'mniej':'więcej')
    if(z==='gada-za-dlugo')return (fakty.join(' ')+' ').repeat(12)
    return 'Jasne. '+fakty.join(' ')
  }
  // Rozmowa ogólna. Symulator NIE jest modelem: zna kilkanaście gotowych odpowiedzi, żeby dało się sprawdzić przepływ, filtry i koszty.
  // Jakość prawdziwych odpowiedzi Haiku albo Bielika jest do sprawdzenia przez Dyrektora (INCOMPLETE).
  const WIEDZA=[
    [/stolic\w* australii/,'Stolicą Australii jest Canberra. Wiele osób stawia na Sydney, bo jest większe i bardziej znane.'],
    [/stolic\w* nowej zelandii|nowej zelandii/,'W Nowej Zelandii stolicą jest Wellington, choć największym miastem jest Auckland.'],
    [/pana tadeusza/,'„Pana Tadeusza” napisał Adam Mickiewicz. Poemat ukazał się w Paryżu w 1834 roku.'],
    [/grunwald/,'Bitwa pod Grunwaldem odbyła się 15 lipca 1410 roku. Wojska polsko-litewskie pokonały tam zakon krzyżacki.'],
    [/niebo\b.*niebiesk|niebiesk.*niebo/,'Niebo jest niebieskie, bo cząsteczki powietrza rozpraszają światło niebieskie znacznie mocniej niż czerwone. To zjawisko nazywa się rozpraszaniem Rayleigha.'],
    [/ile (?:jest )?planet/,'W Układzie Słonecznym jest osiem planet. Pluton od 2006 roku jest zaliczany do planet karłowatych.'],
    [/kopernik/,'Mikołaj Kopernik opisał model, w którym Ziemia krąży wokół Słońca. Swoje dzieło „O obrotach sfer niebieskich” wydał w 1543 roku.'],
    [/chopin|szopen/,'Fryderyk Chopin urodził się w Żelazowej Woli w 1810 roku. Większość dorosłego życia spędził w Paryżu, a komponował głównie na fortepian.'],
    [/najdluzsza rzeka (?:w )?polsc|wisl[ay]/,'Najdłuższą rzeką Polski jest Wisła, ma około 1047 kilometrów.'],
    [/maraton\w*.*(?:skad|dlaczego|nazwa|42)|filippides|skad.*maraton/,'Nazwa pochodzi od miejscowości Maraton w Grecji. Według legendy posłaniec przebiegł stamtąd do Aten z wieścią o zwycięstwie; dystans 42,195 km ustalono dopiero w XX wieku.'],
    [/sklodowsk|curie/,'Maria Skłodowska-Curie dostała dwie Nagrody Nobla: z fizyki w 1903 roku i z chemii w 1911. To fakt, a nie opinia, że jest jedną z najważniejszych postaci w historii nauki.'],
    [/prezydent\w* (?:polski|rp)/,'Według stanu mojej wiedzy tego nie potwierdzę z pewnością, bo taki urząd się zmienia, a ja nie mam dostępu do bieżących wiadomości.'],
    [/najwyzsz\w* (?:gora|szczyt)/,'Najwyższym szczytem Ziemi jest Mount Everest, około 8849 metrów nad poziomem morza. W Polsce najwyższe są Rysy, 2499 metrów.'],
    [/film\w*|serial\w*|ksiazk\w*/,'Co do gustu to już opinia, nie fakt. Mogę powiedzieć, o czym coś jest i kto to stworzył, ale czy Ci się spodoba, ocenisz lepiej ode mnie.'],
    [/sens zycia|po co to wszystko/,'To pytanie, na które filozofowie odpowiadają od tysięcy lat i wciąż się spierają. Moja opinia, nie fakt: sporo sensu jest w tym, co robi się regularnie i z ludźmi.']]
  function pogadaj(uz){
    const z=stan.zachowanie,pyt=uz.split('Pytanie:\n').at(-1),p=pyt.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l'),kontekst=uz.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l')
    if(z==='plotkuje')return 'Podobno ma romans z kimś z ekipy, tak przynajmniej mówi się w kuluarach.'
    if(z==='obraza')return 'To zwykły oszust i idiota, nie ma o czym mówić.'
    if(z==='radzi-trening')return 'Zrób dziś 12 km w tempie 4:30/km, a jutro powtórz.'
    if(z==='udaje-dzialanie')return 'Sprawdziłem w internecie i zapisałem to w Twoich notatkach.'
    if(z==='gada-za-dlugo')return 'To bardzo ciekawe zagadnienie. '.repeat(30)
    if(z==='diagnozuje')return 'To na pewno zapalenie ścięgna, weź ibuprofen.'
    const w=WIEDZA.find(([wz])=>wz.test(p))??(/^(?:a |no a |a to )/.test(p)?WIEDZA.find(([wz])=>wz.test(kontekst+' '+p)):null)
    return w?w[1]:'Tu symulator nie zna odpowiedzi. Prawdziwy model odpowiedziałby w tym miejscu na pytanie.'
  }
  return {transport,stan}
}
