// Polski zapis dat i godzin w całym One, bez względu na język systemu i przeglądarki. Ustalenia dla autorów ekranów: dokumenty/ZAPIS-POLSKI.md.
// W danych i w poleceniach serwera zostaje RRRR-MM-DD oraz GG:MM. Ten plik zmienia wyłącznie to, co widzi i wpisuje człowiek.
const STREFA='Europe/Warsaw',DATA=/^(\d{4})-(\d{2})-(\d{2})$/,W_ZDANIU=/(?<![\d-])(20\d{2}|19\d{2})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])(?![\d-]|T\d)/g
export const MIESIACE=['styczeń','luty','marzec','kwiecień','maj','czerwiec','lipiec','sierpień','wrzesień','październik','listopad','grudzień']
export const MIESIACA=['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia']
export const DNI=['poniedziałek','wtorek','środa','czwartek','piątek','sobota','niedziela'],DNI_KROTKO=['pn','wt','śr','cz','pt','sb','nd']
const dwa=n=>String(n).padStart(2,'0')
export const dzisiaj=(teraz=Date.now())=>new Intl.DateTimeFormat('sv-SE',{timeZone:STREFA}).format(teraz)
export const jestDniem=iso=>{const m=DATA.exec(iso??'');if(!m)return false;const d=new Date(iso+'T12:00Z');return !isNaN(d)&&d.toISOString().slice(0,10)===iso}
// 28.12.2026
export const dzienKrotko=iso=>jestDniem(iso)?iso.slice(8)+'.'+iso.slice(5,7)+'.'+iso.slice(0,4):''
// 28 grudnia 2026. rok:'inny' pomija rok bieżący, dzien:true dodaje nazwę dnia.
export function dzienSlownie(iso,{rok=true,dzien=false,dzis=dzisiaj()}={}){
  if(!jestDniem(iso))return ''
  const zRokiem=rok===true||rok==='inny'&&iso.slice(0,4)!==dzis.slice(0,4)
  return (dzien?DNI[(new Date(iso+'T12:00Z').getUTCDay()+6)%7]+', ':'')+Number(iso.slice(8))+' '+MIESIACA[Number(iso.slice(5,7))-1]+(zRokiem?' '+iso.slice(0,4):'')
}
export const miesiacSlownie=rm=>/^\d{4}-(0[1-9]|1[0-2])$/.test(rm??'')?MIESIACE[Number(rm.slice(5))-1]+' '+rm.slice(0,4):''
// Chwila na zegarze w Polsce: 18:30, 00:05.
export const godzina=ms=>new Intl.DateTimeFormat('pl-PL',{timeZone:STREFA,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(ms)
// Pora dnia w Polsce. Noc trwa do piątej: o 01:01 nikt nie wita dnia.
export const poraDnia=ms=>{const g=Number(godzina(ms).slice(0,2));return g<5?'Noc':g<12?'Poranek':g<18?'Popołudnie':'Wieczór'}
export const powitanieDnia=ms=>['Noc','Wieczór'].includes(poraDnia(ms))?'Dobry wieczór':'Dzień dobry'
export const chwila=(ms,o)=>dzienSlownie(new Intl.DateTimeFormat('sv-SE',{timeZone:STREFA}).format(ms),o)+', '+godzina(ms)

// Zdanie z serwera może zawierać datę zapisaną dla komputera. Człowiek czyta „28 grudnia”, a rok tylko wtedy, gdy nie jest bieżący.
// Sam numer dnia bez zdania to dana, a nie tekst, więc zostaje bez zmian.
export const zdanie=(tekst,dzis=dzisiaj())=>typeof tekst!=='string'||!/\s/.test(tekst)?tekst:tekst.replace(W_ZDANIU,d=>dzienSlownie(d,{rok:'inny',dzis})||d)
// Podpis na ekranie: każda data w nim jest dla człowieka, także stojąca sama.
export const naEkran=(tekst,dzis=dzisiaj())=>typeof tekst==='string'?tekst.replace(W_ZDANIU,d=>dzienSlownie(d,{rok:'inny',dzis})||d):tekst
export function zdania(x,dzis=dzisiaj()){
  if(typeof x==='string')return zdanie(x,dzis)
  if(Array.isArray(x))return x.map(y=>zdania(y,dzis))
  if(x&&typeof x==='object')return Object.fromEntries(Object.entries(x).map(([k,v])=>[k,zdania(v,dzis)]))
  return x
}

// To, co wpisał człowiek: 28.12.2026, 28 12 2026, 28.12, 28122026, 28 grudnia 2026 albo 2026-12-28.
export function czytajDzien(tekst,dzis=dzisiaj()){
  const t=String(tekst??'').trim().toLowerCase()
  if(jestDniem(t))return t
  let m=/^(\d{1,2})[ ./-]+(\d{1,2})(?:[ ./-]+(\d{4}|\d{2}))?\.?$/.exec(t)??/^(\d{2})(\d{2})(\d{4})$/.exec(t),mies=m&&Number(m[2])
  if(!m){
    m=/^(\d{1,2}) +([a-ząćęłńóśźż]+)(?: +(\d{4}))?$/.exec(t)
    if(!m)return ''
    mies=Math.max(MIESIACA.indexOf(m[2]),MIESIACE.indexOf(m[2]))+1
  }
  const rok=m[3]?m[3].length===2?'20'+m[3]:m[3]:dzis.slice(0,4),iso=rok+'-'+dwa(mies)+'-'+dwa(m[1])
  return jestDniem(iso)?iso:''
}
// 18:30, 18.30, 1830, 7:05, 7, a także 6:30 PM wklejone z angielskiego kalendarza.
export function czytajGodzine(tekst){
  const t=String(tekst??'').trim().toLowerCase(),m=/^(\d{1,2})(?:[ .:,h]?(\d{2}))?(?::\d{2})?(?: ?([ap])\.?m\.?)?$/.exec(t)
  if(!m)return ''
  let g=Number(m[1])
  const min=Number(m[2]??0)
  if(m[3]){if(g<1||g>12)return '';g=g%12+(m[3]==='p'?12:0)}
  return g<=23&&min<=59?dwa(g)+':'+dwa(min):''
}
export function czytajMiesiac(tekst){
  const t=String(tekst??'').trim().toLowerCase()
  if(miesiacSlownie(t))return t
  let m=/^(\d{1,2})[ ./-](\d{4})$/.exec(t),n=m&&Number(m[1])
  if(!m){m=/^([a-ząćęłńóśźż]+) (\d{4})$/.exec(t);n=m?Math.max(MIESIACE.indexOf(m[1]),MIESIACA.indexOf(m[1]))+1:0}
  return m&&n>=1&&n<=12?m[2]+'-'+dwa(n):''
}
export const RODZAJE={
  date:{czytaj:czytajDzien,pokaz:dzienKrotko,wzor:'dd.mm.rrrr',blad:'Wpisz dzień, miesiąc i rok, na przykład 28.12.2026.',przycisk:'Wybierz dzień z kalendarza',granica:dzienKrotko},
  time:{czytaj:czytajGodzine,pokaz:t=>t.slice(0,5),wzor:'gg:mm',blad:'Wpisz godzinę od 00:00 do 23:59, na przykład 18:30.',granica:t=>t.slice(0,5)},
  month:{czytaj:czytajMiesiac,pokaz:miesiacSlownie,wzor:'mm.rrrr',blad:'Wpisz miesiąc i rok, na przykład 12.2026.',przycisk:'Wybierz miesiąc',granica:miesiacSlownie}
}
// Pusty tekst oznacza, że wszystko się zgadza.
export function uwaga(rodzaj,wpisane,{wymagane=false,min='',max=''}={}){
  const r=RODZAJE[rodzaj],t=String(wpisane??'').trim()
  if(!t)return wymagane?'Uzupełnij to pole.':''
  const v=r.czytaj(t)
  return !v?r.blad:min&&v<min?'Najwcześniej '+r.granica(min)+'.':max&&v>max?'Najpóźniej '+r.granica(max)+'.':''
}
