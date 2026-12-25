// Odpowiedzi lokalne: pytania, na które wystarczają dane i reguły. Bez modelu, bez zgody na AI, bez sieci. Każde zdanie powstaje
// z pola, które przyszło z serwera sesją pytającego. Czego w danych nie ma, tego Czesław nie mówi: zwraca null i silnik idzie dalej.
export const plaski=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').replace(/Ł/g,'L').toLowerCase()
export const km=m=>(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:1})+' km'
export const czas=s=>{const h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=s%60,dwa=n=>String(n).padStart(2,'0');return h?h+':'+dwa(m)+':'+dwa(r):m+':'+dwa(r)}
export const dni=(od,doDnia)=>Math.round((Date.parse(doDnia)-Date.parse(od))/86400000)
const osob=n=>n===1?'1 osoba':n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?n+' osoby':n+' osób'
const wymien=(l,ile=5)=>l.slice(0,ile).join(', ')+(l.length>ile?' i jeszcze '+(l.length-ile):'')

const ASYSTENT=[
  [/dzis|dzisiaj/,k=>{
    const p=k['plan-tygodnia']
    if(!p)return null
    const dzis=p.jednostki.filter(j=>j.data===p.dzis&&j.stan!=='odpoczynek')
    return dzis.length?'Dziś w planie: '+dzis.map(j=>j.typ+(j.metry?' '+km(j.metry):'')).join(', ')+'.':'Dziś nie masz treningu w planie.'
  }],
  [/tydzien|tygodni|kilometr|przebieg/,k=>{
    const t=k['ostatnie-treningi'],c=k['cel-tygodnia']
    if(!t?.tydzienOd)return null
    const b=t.bieg,zdanie=b.ile?'W tygodniu od '+t.tydzienOd+' masz '+b.ile+' '+(b.ile===1?'bieg':b.ile<5?'biegi':'biegów')+', razem '+km(b.metry??0)+'.':'W tygodniu od '+t.tydzienOd+' nie masz jeszcze biegu w dzienniku.'
    return c?.metry?zdanie+' Twój cel tygodnia to '+km(c.metry)+'.':zdanie
  }],
  [/start|zawod/,k=>{
    const s=k['starty']
    if(!s)return null
    const przed=s.starty.filter(x=>x.dzien>=s.dzis).sort((a,b)=>a.dzien<b.dzien?-1:1)[0]
    return przed?'Najbliższy start: '+przed.nazwa+', '+przed.dzien+', '+km(przed.metry)+'. Zostało '+dni(s.dzis,przed.dzien)+' dni.':'Nie masz zapisanego startu przed sobą.'
  }],
  [/rekord|zyciow/,k=>{
    const r=k['rekordy']
    if(!r)return null
    return r.rekordy.length?'Twoje rekordy: '+r.rekordy.map(x=>x.dystans+' '+czas(x.czas)).join(', ')+'.':'Nie masz jeszcze wpisanego rekordu.'
  }],
  [/ostatni|wczoraj|poprzedni/,k=>{
    // Brak odczytu (serwer odmówił) to co innego niż pusty dziennik: o pierwszym Czesław milczy, o drugim mówi wprost.
    const l=k['ostatnie-treningi']?.treningi
    if(!Array.isArray(l))return null
    const t=l[0]
    return t?'Ostatni wpis w dzienniku: '+t.dzien+', '+(t.rodzaj??(t.grupa==='bieg'?'bieg':'trening'))+(t.metry?', '+km(t.metry):'')+(t.czas?', '+czas(t.czas):'')+'.':'W dzienniku nie masz jeszcze żadnego treningu.'
  }]
]
const TRENER=[
  [/czeka|odpowied|wiadomo/,k=>{
    const z=k['zalegle-odpowiedzi']
    if(!z)return null
    return z.osoby.length?'Na odpowiedź czeka '+osob(z.osoby.length)+': '+wymien(z.osoby.map(a=>a.nazwa))+'.':'Nikt nie czeka na Twoją odpowiedź.'
  }],
  [/uwag|sygnal|wymaga|problem/,k=>{
    const p=k['poranny-przeglad']
    if(!p)return null
    return p.uwaga.length?'Uwagi wymaga '+osob(p.uwaga.length)+': '+wymien(p.uwaga.map(a=>a.nazwa+' ('+a.sygnaly.join(', ')+')'),4)+'.':'Nikt z zespołu nie wymaga dziś uwagi.'
  }],
  [/dzis|dzisiaj|trenuje/,k=>{
    const p=k['poranny-przeglad']
    if(!p)return null
    return p.planDzis.length?'Dziś trenuje '+osob(p.planDzis.length)+': '+wymien(p.planDzis.map(a=>a.nazwa+' ('+a.typ+')'))+'.':'Dziś nikt nie ma treningu w planie.'
  }],
  [/start|zawod/,k=>{
    const p=k['poranny-przeglad']
    if(!p)return null
    return p.starty.length?'Najbliższe starty: '+wymien(p.starty.map(a=>a.nazwa+', '+a.start+', '+a.dzien),4)+'.':'W najbliższych dniach nikt z zespołu nie startuje.'
  }],
  [/ilu|zespol|zawodnik|podopieczn/,k=>{
    const z=k['zespol']
    return z?'Masz w zespole '+osob(z.liczba??z.osoby.length)+(z.bezZgody?', w tym bez żadnej zgody: '+z.bezZgody:'')+'.':null
  }]
]
const RECEPCJA=[
  [/woln|miejsc|zajec|grafik/,k=>{
    const g=k['grafik']
    if(!g)return null
    return g.zajecia.length?'Zajęcia: '+wymien(g.zajecia.map(z=>z.nazwa+' '+z.godzina+', wolnych miejsc '+Math.max(0,z.limit-z.zapisanych)+' z '+z.limit),6)+'.':'W grafiku nie ma dziś zajęć.'
  }],
  [/urzadz|online|sprzet/,k=>{
    const u=k['urzadzenia']
    if(!u)return null
    const off=u.urzadzenia.filter(x=>x.online===false)
    return u.urzadzenia.length?'Urządzeń: '+u.urzadzenia.length+', bez połączenia: '+off.length+(off.length?' ('+wymien(off.map(x=>x.typ))+')':'')+'.':'Nie ma zarejestrowanych urządzeń.'
  }],
  [/stanowisk/,k=>{
    const s=k['stanowiska']
    return s?(s.stanowiska.length?'Stanowiska: '+wymien(s.stanowiska.map(x=>x.nazwa),8)+'.':'Nie ma zdefiniowanych stanowisk.'):null
  }]
]
const PODCAST=[
  [/./,k=>{
    const t=k['ostatnie-treningi'],s=k['starty']
    if(!t?.bieg?.ile)return null
    const przed=s?.starty.filter(x=>x.dzien>=s.dzis).sort((a,b)=>a.dzien<b.dzien?-1:1)[0]
    return 'Witam w kolejnym odcinku. Ten tydzień to '+t.bieg.ile+' '+(t.bieg.ile===1?'bieg':t.bieg.ile<5?'biegi':'biegów')+' i '+km(t.bieg.metry??0)+' w nogach.'+(przed?' Przed nami '+przed.nazwa+', za '+dni(s.dzis,przed.dzien)+' dni.':'')
  }]
]
const REGULY={asystent:ASYSTENT,trener:TRENER,recepcjonista:RECEPCJA,podcast:PODCAST,komentator:[]}
// Miejsce, z którego człowiek pyta, rozstrzyga pytania ogólne: „co słychać” w kalendarzu znaczy plan, a w dzienniku ostatni trening.
// To wybór reguły, nie nowe dane: odpowiedź nadal powstaje z tego samego kontekstu.
const Z_MIEJSCA={asystent:{kalendarz:0,trening:4,profil:3},trener:{panel:1}}
export function odpowiedzLokalna(osobowosc,tekst,kontekst,miejsce=null){
  const t=plaski(tekst),reguly=REGULY[osobowosc]??[]
  for(const [wzor,odpowiedz] of reguly)if(wzor.test(t)){
    const w=odpowiedz(kontekst)
    if(w)return w
  }
  const nr=Z_MIEJSCA[osobowosc]?.[miejsce]
  return nr===undefined?null:reguly[nr][1](kontekst)
}
// Komentarz World: zdarzenie z trasy i liczby z symulatora. Żadnych danych osoby poza tym, co właśnie widzi na ekranie.
export function komentarzWorld(z){
  if(!z||typeof z!=='object'||!['start','postep','meta','stop'].includes(z.zdarzenie)||!Number.isFinite(z.metry)||z.metry<0||z.metry>1e6||!Number.isFinite(z.sekundy)||z.sekundy<0||z.sekundy>1e6)return null
  const tempo=z.metry>=100&&z.sekundy>0?czas(Math.round(z.sekundy*1000/z.metry))+' min/km':null
  return {start:'Ruszamy. Trasa czeka.',postep:'Za Tobą '+km(z.metry)+(tempo?', tempo '+tempo:'')+'. Trzymaj rytm.',
    meta:'Meta! '+km(z.metry)+' w '+czas(Math.round(z.sekundy))+(tempo?', średnio '+tempo:'')+'.',stop:'Koniec na dziś po '+km(z.metry)+'.'}[z.zdarzenie]
}
