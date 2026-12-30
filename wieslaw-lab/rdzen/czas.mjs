// Daty i okresy z mowy potocznej. Wszystko względem podanego „dziś” (ISO), nigdy względem zegara systemu.
const DZIEN=86400000
export const iso=ms=>new Date(ms).toISOString().slice(0,10)
export const przesun=(d,n)=>iso(Date.parse(d+'T12:00:00Z')+n*DZIEN)
export const dzienTygodnia=d=>(new Date(d+'T12:00:00Z').getUTCDay()+6)%7
const DNI=[['poniedzial','pon'],['wtor','wt'],['srod','sr'],['czwart','czw'],['piat','pt'],['sobot','sob'],['niedziel','nd','niedz']]
export const NAZWY_DNI=['poniedziałek','wtorek','środa','czwartek','piątek','sobota','niedziela'],W_DZIEN=['w poniedziałek','we wtorek','w środę','w czwartek','w piątek','w sobotę','w niedzielę']
const MIESIACE=['stycz','lut','mar','kwie','maj','czerw','lip','sierp','wrzes','pazdz','listop','grud']
export const MIESIACA=['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia']
export const W_MIESIACU=['w styczniu','w lutym','w marcu','w kwietniu','w maju','w czerwcu','w lipcu','w sierpniu','we wrześniu','w październiku','w listopadzie','w grudniu']
export const poniedzialek=d=>przesun(d,-dzienTygodnia(d))
const koniecMiesiaca=(r,m)=>iso(Date.UTC(r,m+1,0,12))
const PRZESZLY=/\b(?:zeszl|poprzedni|ubiegl|ostatni|tamt|minion)\w*/,PRZYSZLY=/\b(?:przyszl|nastepn|najblizsz|kolejn)\w*/

// Opis dnia słowami względem dziś: „wczoraj”, „we wtorek 22 grudnia”.
export function opisDnia(d,dzis){
  const r=Math.round((Date.parse(d)-Date.parse(dzis))/DZIEN),stale={0:'dziś','-1':'wczoraj','-2':'przedwczoraj',1:'jutro',2:'pojutrze'}
  if(stale[r])return stale[r]
  const [,m,dd]=d.split('-').map(Number)
  return W_DZIEN[dzienTygodnia(d)]+', '+dd+' '+MIESIACA[m-1]
}

// Zwraca {dzien} albo {okres:{od,do,nazwa}} albo null. kierunek: 'wstecz' dla dziennika, 'naprzod' dla planu.
export function kiedy(t,dzis,kierunek='wstecz'){
  const rok=Number(dzis.slice(0,4))
  let m
  if(/\bprzedwczoraj\b/.test(t))return {dzien:przesun(dzis,-2)}
  if(/\bwczoraj\b/.test(t))return {dzien:przesun(dzis,-1)}
  if(/\bpojutrze\b/.test(t))return {dzien:przesun(dzis,2)}
  if(/\bjutro\b/.test(t))return {dzien:przesun(dzis,1)}
  if((m=/\b(\d{4})-(\d{2})-(\d{2})\b/.exec(t)))return {dzien:m[0]}
  if((m=/\b(\d{1,2})\.(\d{1,2})(?:\.(\d{4}))?\b/.exec(t))&&+m[2]>=1&&+m[2]<=12&&+m[1]>=1&&+m[1]<=31)return {dzien:dataBlisko(+m[1],+m[2]-1,m[3]?+m[3]:null,dzis,kierunek)}
  if((m=new RegExp('\\b(\\d{1,2}) ?(?:-?(?:ego|go))? ('+MIESIACE.join('|')+')\\w*(?: (\\d{4}))?').exec(t)))return {dzien:dataBlisko(+m[1],MIESIACE.indexOf(m[2]),m[3]?+m[3]:null,dzis,kierunek)}
  if((m=/\bostatni\w* (\d{1,3}) dni\b/.exec(t)))return {okres:{od:przesun(dzis,1-Number(m[1])),do:dzis,nazwa:'w ostatnich '+m[1]+' dniach'}}
  if(/\btydzien|\btygodni/.test(t)){
    const p=poniedzialek(dzis)
    if(/\b(?:dwa|2) tygodnie temu\b/.test(t))return {okres:{od:przesun(p,-14),do:przesun(p,-8),nazwa:'dwa tygodnie temu'}}
    if(PRZESZLY.test(t)||/\btydzien temu\b/.test(t))return {okres:{od:przesun(p,-7),do:przesun(p,-1),nazwa:'w zeszłym tygodniu'}}
    if(PRZYSZLY.test(t))return {okres:{od:przesun(p,7),do:przesun(p,13),nazwa:'w przyszłym tygodniu'}}
    return {okres:{od:p,do:przesun(p,6),nazwa:'w tym tygodniu'}}
  }
  if((m=new RegExp('\\bw(?:e)? ('+MIESIACE.join('|')+')\\w*').exec(t))){
    const nr=MIESIACE.indexOf(m[1]),r=kierunek==='wstecz'&&nr>Number(dzis.slice(5,7))-1?rok-1:rok
    return {okres:{od:iso(Date.UTC(r,nr,1,12)),do:koniecMiesiaca(r,nr),nazwa:W_MIESIACU[nr]+(r!==rok?' '+r:'')}}
  }
  if(/\bmiesiac/.test(t)){
    const nr=Number(dzis.slice(5,7))-1
    if(PRZESZLY.test(t)||/\bmiesiac temu\b/.test(t)){const r=nr?rok:rok-1,n=(nr+11)%12;return {okres:{od:iso(Date.UTC(r,n,1,12)),do:koniecMiesiaca(r,n),nazwa:'w zeszłym miesiącu'}}}
    return {okres:{od:iso(Date.UTC(rok,nr,1,12)),do:koniecMiesiaca(rok,nr),nazwa:'w tym miesiącu'}}
  }
  if(/\b(?:w tym|tego) roku\b|\bten rok\b/.test(t))return {okres:{od:rok+'-01-01',do:rok+'-12-31',nazwa:'w tym roku'}}
  if(/\bweekend/.test(t)){
    const p=poniedzialek(dzis),ten=dzienTygodnia(dzis)>=5&&!PRZESZLY.test(t),od=przesun(p,kierunek==='naprzod'||ten?5:-2)
    return {okres:{od,do:przesun(od,1),nazwa:'w weekend'}}
  }
  for(let i=0;i<7;i++)if(new RegExp('\\b(?:'+DNI[i].join('\\w*|')+')\\b|\\b'+DNI[i][0]+'\\w*').test(t)){
    const dz=dzienTygodnia(dzis)
    let r=i-dz
    if(PRZYSZLY.test(t))r=r<=0?r+7:r
    else if(PRZESZLY.test(t))r=r>=0?r-7:r
    else if(kierunek==='wstecz')r=r>0?r-7:r
    else r=r<0?r+7:r
    return {dzien:przesun(dzis,r)}
  }
  if(/\bdzis\b|\bteraz\b/.test(t))return {dzien:dzis}
  return null
}
function dataBlisko(d,m,r,dzis,kierunek){
  const rok=Number(dzis.slice(0,4))
  if(r)return iso(Date.UTC(r,m,d,12))
  const ten=iso(Date.UTC(rok,m,d,12))
  if(kierunek==='wstecz'&&ten>dzis)return iso(Date.UTC(rok-1,m,d,12))
  if(kierunek==='naprzod'&&ten<dzis)return iso(Date.UTC(rok+1,m,d,12))
  return ten
}
