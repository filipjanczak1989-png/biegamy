// Zatwierdzone preferencje: to, co Wiesław pamięta o osobie na stałe. Powstają wyłącznie za zgodą: Wiesław rozpoznaje zdanie
// („najchętniej biegam we wtorki i czwartki”), przygotowuje propozycję zapamiętania, a zapis następuje dopiero po „Zatwierdź”.
// Osoba widzi wszystko, co jest zapamiętane, poprawia to i usuwa. Jedna wartość na rodzaj: nowa zastępuje starą, nie ma historii zmian.
// Zakres: jedna osoba w jednej organizacji. Nikt inny tego nie czyta, także trener i właściciel. Do modelu nie trafia.
// Zdrowie: preferencje nie przyjmują informacji o zdrowiu ani z rozmowy, ani z ręcznej poprawki. Pilnuje tego sam zapis.
// Aktualność: zapis niepotwierdzony od 180 dni nie wpływa na odpowiedzi, dopóki osoba go nie potwierdzi albo nie poprawi.
import {kasowanie} from '../ochrona/kasowanie.mjs'

export const WAZNOSC_PREFERENCJI=180*86400000,LIMIT_WARTOSCI=160
export const RODZAJE=Object.freeze({dni:'Preferowane dni treningowe',czas:'Dostępny czas',cel:'Cel sportowy',dystanse:'Ulubione dystanse',styl:'Długość odpowiedzi',
  doswiadczenie:'Doświadczenie',pory:'Preferowane godziny',sprzet:'Sprzęt',trening:'Preferencje treningowe',
  // Ustawienia osobowości Wiesława (wieslaw.mjs). Wartości z zamkniętych list, poza imieniem.
  imie:'Jak się do Ciebie zwracać',tryb:'Styl Wiesława',humor:'Humor',docinki:'Przyjacielskie docinki',bezposredniosc:'Bezpośredniość',motywowanie:'Motywowanie'})
export const WARTOSCI=Object.freeze({tryb:['profesjonalny','przyjazny','swojski','motywator','kumpel','analityk','minimalista'],humor:['wyłączony','rzadko','umiarkowanie','często'],docinki:['tak','nie'],
  bezposredniosc:['łagodnie','wprost'],motywowanie:['rzadko','często']})
export const STYLE=Object.freeze(['krótko','szczegółowo'])
export const DNI=Object.freeze(['poniedziałek','wtorek','środa','czwartek','piątek','sobota','niedziela'])
const RDZENIE_DNI=['poniedzial','wtor','srod','czwart','piat','sobot','niedziel']

export const plaski=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').replace(/Ł/g,'L').toLowerCase()
// Słowa, po których zdanie mówi o zdrowiu. Lista jest szeroka celowo: fałszywy alarm oznacza tylko, że Wiesław czegoś nie zapamięta.
const ZDROWIE=/\bbol|\bboli|\bkontuzj|\buraz|\bchor[oua]|\blek(i|ow|u|arstw\w*|arz\w*)?\b|\btablet|\bastm|\bcukrzyc|\bserc|\bcisnien|\bciaz|\bciezarn|\boperacj|\bzabieg|\brehabilit|\bfizjo|\bdepres|\bnerwic|\btetn|\bhrv\b|\bpuls|\bbezsenn|\bsen\b|\bsnu\b|\bspie\b|\bsypiam|\bwag[aeiu]\b|\bschudn|\bodchudz|\bkilogram|\b\d+ ?kg\b|\bkolan|\bachilles|\bplecy\b|\bplecow|\bplecach|\bkregoslup|\bbiodr|\bstaw[uyo]?\b|\bsciegn|\bmiesni|\balergi|\bmiesiaczk|\bokres(u|em)?\b|\bmenopauz|\bdiagnoz|\bbadani|\bwynik\w* krwi|\bzelaz|\banemi|\bmigren|\bzawal|\bnadcisn|\binsulin|\bzlaman|\bskrecen|\bnaderwan|\bzapaleni|\bgoraczk|\bprzeziebi|\bcovid|\bgryp|\bpsych|\bterapi|\bdiet[aeyo]\b|\bkalori|\bposcie|\bglodow/
export const oZdrowiu=tekst=>ZDROWIE.test(plaski(tekst))

// Wartość, którą wolno zapisać. Zwraca oczyszczony tekst albo powód odmowy.
export function sprawdzPreferencje(rodzaj,wartosc){
  if(!Object.hasOwn(RODZAJE,rodzaj))return {powod:'nieznany-rodzaj'}
  if(typeof wartosc!=='string')return {powod:'zla-wartosc'}
  const w=wartosc.replace(/\s+/g,' ').trim()
  if(!w||w.length>LIMIT_WARTOSCI||/[\u0000-\u001f\u007f<>]/.test(w))return {powod:'zla-wartosc'}
  // Pas do pomiaru tętna to sprzęt, nie informacja o zdrowiu.
  if(oZdrowiu(rodzaj==='sprzet'?plaski(w).replace(/\bpas\w*( piersiow\w+)?( na| do)?( pomiaru)? (tetn\w+|puls\w*|hr)\b/g,'pas'):w))return {powod:'zdrowie'}
  if(rodzaj==='styl'&&!STYLE.includes(w))return {powod:'zla-wartosc'}
  if(Object.hasOwn(WARTOSCI,rodzaj)&&!WARTOSCI[rodzaj].includes(w))return {powod:'zla-wartosc'}
  if(rodzaj==='imie'&&!/^\p{Lu}[\p{L}-]{1,19}$/u.test(w))return {powod:'zla-wartosc'}
  if(rodzaj==='dni'){
    const dni=w.split(/,\s*/)
    if(!dni.every(d=>DNI.includes(d))||new Set(dni).size!==dni.length)return {powod:'zla-wartosc'}
    return {wartosc:DNI.filter(d=>dni.includes(d)).join(', ')}
  }
  return {wartosc:w}
}

const PYTANIE=/^(co|kiedy|ile|jak|jaka|jaki|jakie|czy|dlaczego|czemu|gdzie|kto|ktory|ktora|ktore|po co)\b/
const WYRAZNIE=/^(prosze,? )?(zapamietaj|pamietaj|zanotuj sobie|zapisz sobie|zapamietaj sobie)( sobie)?,?\s*(ze|iz|to:?)?\s*/
const BIEGANIE=/\bbiega|\btrenowa|\btrenuj|\bcwicz|\btrening/
// Rozpoznawacze. Każdy dostaje zdanie spłaszczone (p) i oryginał tej samej długości (o), z którego wycina słowa człowieka.
const ROZPOZNAJ=[
  ['dni',(p)=>{
    if(/\bnie (moge|lubie|biegam|trenuje|chce)\b/.test(p)||!(BIEGANIE.test(p)&&/\b(najchetniej|najlepiej|wole|lubie|moge|zwykle|zazwyczaj|zawsze|pasuj\w+)\b/.test(p)||/\b(moje )?dni (treningowe|biegowe)\b/.test(p)))return null
    const dni=DNI.filter((d,i)=>new RegExp('\\b'+RDZENIE_DNI[i]).test(p))
    return dni.length?dni.join(', '):null
  }],
  ['czas',(p,o)=>{
    const m=/\b(\d{1,3}) ?(min\b|minut\w*|h\b|godzin\w*)( dziennie| na trening\w*| na bieganie| w tygodniu| na tydzien| na dzien)/.exec(p)??/\b(\d) (razy|dni|treningi|treningow) (w tygodniu|na tydzien)/.exec(p)
      ??/\b(godzin[ea]|pol godziny|poltorej godziny|dwie godziny)( dziennie| na trening\w*| na bieganie)/.exec(p)
    return m&&/\b(mam|moge|znajde|dysponuje|daje rade)\b/.test(p)?o.slice(m.index,m.index+m[0].length):null
  }],
  ['cel',(p,o)=>{
    const m=/\b(moj cel to|moim celem jest|moj cel:|celuje w|chce (?:przebiec|zlamac|pobiec|ukonczyc|zrobic|pobic)|chcialbym (?:przebiec|zlamac|pobiec|ukonczyc)|chcialabym (?:przebiec|zlamac|pobiec|ukonczyc)|marze o)\s+(.{3,120})$/.exec(p)
    if(!m||/\b(jutro|dzis|dzisiaj|pojutrze|wieczorem|rano|teraz)\b/.test(m[2]))return null
    // „Chcę pobiec nad jeziorem” to plan na dziś, nie cel. Po „chcę…” celem jest tylko zdanie z dystansem, czasem albo wynikiem.
    if(!/^(moj cel|moim celem|celuje)/.test(m[1])&&!/maraton|\bkm\b|kilometr|\d ?k\b|dych|piatk|ultra|minut|godzin|\d:\d\d|zyciow|rekord|\bmil[ae]/.test(m[2]))return null
    return o.slice(m.index+m[0].length-m[2].length)
  }],
  ['dystanse',(p,o)=>{
    const m=/\b(moj ulubiony dystans to|ulubiony dystans:?|moje ulubione dystanse to|najbardziej lubie (?:biegac |startowac na )?|najlepiej czuje sie na)\s*(.{2,60})$/.exec(p)
    return m&&/\bkm\b|\d ?k\b|maraton|dych|piatk|ultra|\d+ ?m\b|\bmil[ae]|kilometr/.test(m[2])?o.slice(m.index+m[0].length-m[2].length):null
  }],
  ['styl',p=>/\b(odpowiadaj|pisz|mow|tlumacz)( mi| do mnie)? (krotko|krocej|zwiezle|konkretnie)|\bwole (krotkie|zwiezle|konkretne) odpowiedzi|\bbez lania wody/.test(p)?'krótko'
    :/\b(odpowiadaj|pisz|mow|tlumacz)( mi| do mnie)? (szczegolowo|dokladnie|obszernie)|\bwole (dlugie|szczegolowe|dokladne|pelne) odpowiedzi/.test(p)?'szczegółowo':null],
  ['doswiadczenie',(p,o)=>{
    const m=/\bbiegam (juz )?od (\d{1,2}|roku|dwoch|trzech|kilku|wielu|paru) ?(lat|roku|miesiec\w*|tygodni)?|\bjestem (poczatkujac\w+|zaawansowan\w+|srednio ?zaawansowan\w+|amator\w+)|\bdopiero zaczynam\b|\bzaczynam (biegac|przygode z bieganiem)/.exec(p)
    return m?o.slice(m.index,m.index+m[0].length):null
  }],
  ['pory',(p,o)=>{
    if(/\bnie (moge|lubie|biegam|trenuje|chce)\b/.test(p)||!BIEGANIE.test(p)||!/\b(najchetniej|najlepiej|wole|lubie|moge|zwykle|zazwyczaj|zawsze)\b/.test(p))return null
    const m=[...p.matchAll(/\b(rano|rankiem|z rana|wieczor\w*|po pracy|przed praca|w poludnie|po poludniu|w nocy|o swicie)\b/g)]
    return m.length?[...new Set(m.map(x=>o.slice(x.index,x.index+x[0].length).toLowerCase()))].join(', '):null
  }],
  ['sprzet',(p,o)=>{
    const m=/\b(?:biegam|trenuje|cwicze) z (.{3,60})$/.exec(p)??/\bmam (.{3,60})$/.exec(p)
    return m&&/garmin|polar|coros|suunto|apple watch|zegar|pasem|pas hr|pas piersiow|stryd|sluchawk|biezni|kijk|plecak|kamizelk/.test(m[1])?o.slice(m.index+m[0].length-m[1].length):null
  }],
  ['trening',(p,o)=>{
    const m=/\b(nie lubie|nie cierpie|nie znosze|uwielbiam|lubie|wole)\s+(.{3,80})$/.exec(p)
    return m&&/interwal|podbieg|biezni|dlugi|wybiegan|tempow|rytm|las|asfal|stadion|teren|gor[ya]|grup|samotn|sam\b|sama\b|muzyk|krotki|szybki|spokojn/.test(m[2])?o.slice(m.index,m.index+m[0].length):null
  }]
]
// Zdanie człowieka → preferencje do zaproponowania. null: to nie jest zdanie o preferencjach. {zdrowie:true}: zdanie o zdrowiu, nie zapisujemy.
// {niejasne:true}: wyraźna prośba „zapamiętaj”, ale nie wiadomo, co z listy rodzajów.
export function rozpoznajPreferencje(tekst){
  let o=String(tekst).replace(/\s+/g,' ').trim().replace(/[.!]+$/,''),p=plaski(o)
  // Spłaszczenie nie może zmienić długości zdania: wycinamy słowa człowieka po pozycjach.
  if(p.length!==o.length)o=p
  const wyraznie=WYRAZNIE.exec(p)
  if(wyraznie){o=o.slice(wyraznie[0].length);p=p.slice(wyraznie[0].length)}
  else if(p.includes('?')||PYTANIE.test(p))return null
  const znalezione=[]
  for(const [rodzaj,f] of ROZPOZNAJ){
    const w=f(p,o)
    if(w)znalezione.push({rodzaj,wartosc:w})
  }
  if(!znalezione.length)return wyraznie?oZdrowiu(p)?{zdrowie:true}:{niejasne:true}:null
  const dobre=znalezione.flatMap(z=>{const s=sprawdzPreferencje(z.rodzaj,z.wartosc);return s.wartosc?[{rodzaj:z.rodzaj,wartosc:s.wartosc}]:[]}).slice(0,2)
  // Zdanie pasuje do preferencji, ale mówi o zdrowiu (całe albo sama wartość): odmowa zamiast cichego pominięcia.
  if(!dobre.length||oZdrowiu(znalezione.some(z=>z.rodzaj==='sprzet')?p.replace(/\bpas\w*( piersiow\w+)?( na| do)?( pomiaru)? (tetn\w+|puls\w*|hr)\b/g,'pas'):p))return {zdrowie:true}
  return {preferencje:dobre}
}

const blad=(kod,powod)=>Object.assign(Error('Wiesław: '+powod),{kod,powod})
export function preferencje(db,{zegar=Date.now}={}){
  db.exec(`CREATE TABLE IF NOT EXISTS czeslaw_preferencje(
    org TEXT NOT NULL,konto TEXT NOT NULL,rodzaj TEXT NOT NULL,wartosc TEXT NOT NULL,zrodlo TEXT NOT NULL CHECK(zrodlo IN('rozmowa','reczne')),
    zapisano INTEGER NOT NULL,potwierdzono INTEGER NOT NULL,PRIMARY KEY(org,konto,rodzaj)) STRICT`)
  const kasuj=kasowanie(db)
  const wstaw=db.prepare(`INSERT INTO czeslaw_preferencje VALUES(?1,?2,?3,?4,?5,?6,?6)
    ON CONFLICT(org,konto,rodzaj) DO UPDATE SET wartosc=excluded.wartosc,zrodlo=excluded.zrodlo,zapisano=CASE WHEN wartosc=excluded.wartosc THEN zapisano ELSE excluded.zapisano END,potwierdzono=excluded.potwierdzono`)
  const osoby=db.prepare('SELECT rodzaj,wartosc,zrodlo,zapisano,potwierdzono FROM czeslaw_preferencje WHERE org=? AND konto=?')
  const jedna=db.prepare('DELETE FROM czeslaw_preferencje WHERE org=? AND konto=? AND rodzaj=?'),wszystkie=db.prepare('DELETE FROM czeslaw_preferencje WHERE org=? AND konto=?')
  const konta=db.prepare('DELETE FROM czeslaw_preferencje WHERE konto=?'),calosc=db.prepare('SELECT org,rodzaj,wartosc,zrodlo,zapisano,potwierdzono FROM czeslaw_preferencje WHERE konto=? ORDER BY org,rodzaj')
  const lista=k=>{
    const w=new Map(osoby.all(k.org,k.konto).map(r=>[r.rodzaj,r])),teraz=zegar()
    return Object.keys(RODZAJE).filter(r=>w.has(r)).map(r=>({...w.get(r),nazwa:RODZAJE[r],doPotwierdzenia:teraz-w.get(r).potwierdzono>WAZNOSC_PREFERENCJI}))
  }
  return {
    lista,
    // Do odpowiedzi trafiają tylko zapisy aktualne. Zapis do potwierdzenia jest widoczny w pamięci, ale niczego nie zmienia.
    aktualne:k=>Object.fromEntries(lista(k).filter(p=>!p.doPotwierdzenia).map(p=>[p.rodzaj,p.wartosc])),
    zapisz(k,rodzaj,wartosc,zrodlo='reczne'){
      const s=sprawdzPreferencje(rodzaj,wartosc)
      if(!s.wartosc)throw blad(s.powod==='zdrowie'?422:400,s.powod)
      if(!['rozmowa','reczne'].includes(zrodlo))throw blad(400,'zle-zrodlo')
      wstaw.run(k.org,k.konto,rodzaj,s.wartosc,zrodlo,zegar())
      return {rodzaj,wartosc:s.wartosc}
    },
    usun(k,rodzaj=null){
      if(rodzaj!==null&&!Object.hasOwn(RODZAJE,rodzaj))throw blad(400,'nieznany-rodzaj')
      return kasuj(()=>(rodzaj===null?wszystkie.run(k.org,k.konto):jedna.run(k.org,k.konto,rodzaj)).changes)
    },
    usunKonto:konto=>kasuj(()=>konta.run(konto).changes),
    kopia:konto=>calosc.all(konto)
  }
}

// Sprzeczności między preferencjami a profilem sportowym. Tylko to, co da się pokazać palcem w danych; Wiesław niczego nie rozstrzyga.
const DYSTANS=[[/polmaraton|polowk|21[,.]?1? ?km/,21097],[/ultra|100 ?km|50 ?km/,50000],[/maraton|42 ?km/,42195],[/dych|10 ?km/,10000],[/piatk|5 ?km/,5000]]
export function konflikty(pref,{plan=null,starty=null}={}){
  const w=[]
  if(pref.dni&&plan?.jednostki){
    const lubiane=pref.dni.split(', '),poza=[...new Set(plan.jednostki.filter(j=>j.autor!=='zawodnik'&&j.stan!=='odpoczynek')
      .map(j=>DNI[(new Date(j.data+'T12:00:00Z').getUTCDay()+6)%7]).filter(d=>!lubiane.includes(d)))]
    if(poza.length)w.push({rodzaj:'dni',tekst:'Plan na ten tydzień ma treningi w dni spoza Twoich preferowanych ('+pref.dni+'): '+DNI.filter(d=>poza.includes(d)).join(', ')+'.'})
  }
  if(pref.cel&&starty?.starty){
    const p=plaski(pref.cel),cel=DYSTANS.find(([wzor])=>wzor.test(p))?.[1]??null,przed=starty.starty.filter(s=>s.dzien>=starty.dzis).sort((a,b)=>a.dzien<b.dzien?-1:1)
    const pasuje=m=>cel===50000?m>=50000:Math.abs(m-cel)<=cel*.03
    if(cel&&przed.length&&!przed.some(s=>pasuje(s.metry)))w.push({rodzaj:'cel',tekst:'Zapamiętany cel to „'+pref.cel+'”, a wśród zapisanych startów nie ma takiego dystansu. Najbliższy: '+przed[0].nazwa+', '+przed[0].dzien+'.'})
  }
  if(pref.czas&&plan?.jednostki){
    const m=/(\d{1,3}) ?(min|h|godzin)/.exec(plaski(pref.czas)),minut=m&&/trening|biegan|dzien/.test(plaski(pref.czas))?Number(m[1])*(m[2]==='min'?1:60):null
    const dluzsze=minut?plan.jednostki.filter(j=>j.autor!=='zawodnik'&&Number.isFinite(j.minuty)&&j.minuty>minut):[]
    if(dluzsze.length)w.push({rodzaj:'czas',tekst:'Zapamiętany czas to „'+pref.czas+'”, a plan ma '+(dluzsze.length===1?'jednostkę dłuższą':'jednostki dłuższe')+': '+dluzsze.map(j=>j.typ+' '+j.data+' ('+j.minuty+' min)').join(', ')+'.'})
  }
  return w
}
