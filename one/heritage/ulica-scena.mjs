// Ulica Miasta Dobra na ekranie One: droga rośnie z kilometrami, a po drodze stają kolejne miejsca. Rysunki są z biblioteki BiegaMy (assets/ulica
// i assets/miasto). Liczby przychodzą gotowe z licznika, ten plik niczego nie liczy poza szerokością drogi i wyborem obrazków.
const U='/assets/ulica/',M='/assets/miasto/'
// Kolejne miejsca i ich szerokość w procentach sceny. Każde staje po równym odcinku celu.
export const MIEJSCA=[
  {nazwa:'Park z ławką',plik:U+'park.webp',szer:15},{nazwa:'Domek z ogródkiem',plik:U+'domek-1.webp',szer:9},{nazwa:'Kawiarnia na rogu',plik:U+'domek-3.webp',szer:9.5},{nazwa:'Plac zabaw',plik:U+'plac-zabaw.webp',szer:12},
  {nazwa:'Szkoła',plik:M+'szkola.webp',szer:14},{nazwa:'Osiedle',plik:U+'osiedle.webp',szer:12.5},{nazwa:'Domek biegacza',plik:U+'domek-5.webp',szer:9},{nazwa:'Rynek z ławkami',plik:M+'ulica-zbudowana.webp',szer:15}
]
export const zbudowane=(metry,celM)=>Math.min(MIEJSCA.length,Math.floor(metry*MIEJSCA.length/celM))
const km=m=>(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:0})+' km'

export function scenaUlicy(p,{nazwa,metry,celM},{el}){
  const n=zbudowane(metry,celM),czesc=Math.min(1,metry/celM),okno=el(p,'div','','um-okno'),s=el(okno,'div','','um-scena')
  okno.tabIndex=0
  okno.setAttribute('role','img')
  okno.setAttribute('aria-label',nazwa+'. Zbudowane miejsca: '+n+' z '+MIEJSCA.length+(n<MIEJSCA.length?'. W budowie: '+MIEJSCA[n].nazwa:'. Ulica jest gotowa.'))
  const obraz=(plik,klasa,styl={})=>{
    const o=el(s,'img','',klasa)
    o.src=plik
    o.alt=''
    o.draggable=false
    for(const [k,v] of Object.entries(styl))o.style[k]=v
    return o
  }
  obraz(U+'wzgorza.webp','um-wzgorza')
  // Droga: utwardzona do miejsca, do którego doszły kilometry. Dalej jest ziemia.
  el(s,'div','','um-ziemia')
  const droga=el(s,'div','','um-droga')
  droga.style.width=(6+88*czesc)+'%'
  let x=7
  const krok=(92-7)/MIEJSCA.length
  for(const [i,m] of MIEJSCA.entries()){
    const srodek=x+krok*(i+.5)
    if(i<n){
      obraz(m.plik,'um-dom',{left:srodek+'%',width:m.szer+'%'}).style.setProperty('--nr',i)
      if(i%2)obraz(U+'latarnia.webp','um-latarnia',{left:x+krok*i+'%'})
    }else if(i===n)obraz(U+'plac-budowy.webp','um-dom um-plac',{left:srodek+'%',width:'10%'})
    else obraz(U+'slupek.webp','um-slupek',{left:srodek+'%'})
  }
  if(n<MIEJSCA.length){
    const gdzie=6+88*czesc
    obraz(U+'walec.webp','um-walec',{left:gdzie-3.5+'%'})
    obraz(U+'koparka.webp','um-koparka',{left:Math.min(91,gdzie+6)+'%'})
    obraz(U+'budowniczy.webp','um-budowniczy',{left:gdzie+1.6+'%'})
  }else for(const [i,a] of [[0,18],[1,47],[2,78]])obraz(U+'drzewo.webp','um-drzewo',{left:a+'%'}).style.setProperty('--nr',i)
  for(const [klasa,plik,tekst] of [['um-start',U+'tablica-start.webp',nazwa],['um-meta',U+'tablica-meta.webp','Cel '+km(celM)]]){
    const t=el(s,'div','','um-tablica '+klasa)
    const o=el(t,'img')
    o.src=plik
    o.alt=''
    el(t,'b',tekst)
  }
  el(s,'div','','um-przod')
  // Na telefonie scena jest szersza niż ekran, więc zaczynamy od miejsca, w którym trwa budowa.
  requestAnimationFrame(()=>{if(okno.scrollWidth>okno.clientWidth)okno.scrollLeft=okno.scrollWidth*(6+88*czesc)/100-okno.clientWidth*.6})
  return n
}
