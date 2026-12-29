import {pola,sprawdz} from './odczyt.mjs'
import {oblicz,odcinki} from '../wartosci-treningu.mjs'

const tekst={sport:80,dzien:10,start:5,lapy:2000,rodzaj:80,nazwa:200,komentarz:2000,planId:128,
  urzadzenie:120,idZewnetrzne:128,strefa:64,link:512,zalacznikId:128}
const zakres={metry:[1,10000000],utc:[Date.UTC(1999,11,31),Date.UTC(2101,0,1)],odczucie:[1,10],
  wysilek:[1,10],obciazenie:[0,10000],intensywnosc:[0,1000],gap:[1,172800],spadek:[0,20000]}
const pomiary={krok:[0,5],temperatura:[-100,100],oscylacja:[0,500],kontakt:[0,5000]}
const klucze=new Set([...Object.keys(pola),...Object.keys(tekst),...Object.keys(zakres),...Object.keys(pomiary),'odcinkiReczne','feel','casual_effort'])
const rekord=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype
// Jawna projekcja. Nie przechowuj całej odpowiedzi dostawcy ani oryginalnego obrazu.
export function podglad(zrodlo,dane,stany={}){
  if(!['ocr','fit','gpx','tcx','zegarek','reczny'].includes(zrodlo)||!rekord(dane)||!rekord(stany))throw Error('Nieznane wejście.')
  const w={},pochodzenie={},bledy=[]
  for(const [k,v] of Object.entries(dane)){
    if(!klucze.has(k))throw Error('Nieznane pole.')
    if(v==null)continue
    if(k==='feel'&&!['good','mid','bad'].includes(v)||k==='casual_effort'&&typeof v!=='boolean'){bledy.push('Sprawdź pole '+k+'.');continue}
    if(k in tekst&&(typeof v!=='string'||!v.trim()||v.length>tekst[k])){bledy.push('Sprawdź pole '+k+'.');continue}
    if(k in pomiary&&(!Number.isFinite(v)||v<pomiary[k][0]||v>pomiary[k][1])){bledy.push('Sprawdź pole '+k+'.');continue}
    if(k in zakres&&(!Number.isSafeInteger(v)||v<zakres[k][0]||v>zakres[k][1])){bledy.push('Sprawdź pole '+k+'.');continue}
    const stan=stany[k]??(zrodlo==='reczny'?'wpis':'odczyt')
    if(!['odczyt','przeliczone','wpis','niepewne','wyliczone','korekta'].includes(stan))throw Error('Nieznane pochodzenie.')
    w[k]=v
    pochodzenie[k]=stan
  }
  if(w.link){
    try{
      const u=new URL(w.link)
      if(u.protocol!=='https:'||u.username||u.password||/[?#\s\\]/.test(w.link))throw Error()
      w.link=u.href
    }catch{delete w.link;delete pochodzenie.link;bledy.push('Podaj publiczny link HTTPS bez danych logowania, parametrów i fragmentu.')}
  }
  if(w.strefa){
    try{
      const fmt=new Intl.DateTimeFormat('sv-SE',{timeZone:w.strefa,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'})
      if(w.utc){
        const [data,start]=fmt.format(w.utc).split(' ')
        if(w.dzien&&w.dzien!==data||w.start&&w.start!==start)bledy.push('Niezgodność daty lub godziny ze strefą.')
      }
    }catch{bledy.push('Sprawdź strefę czasową.')}
  }
  if(w.metry!=null){
    if(w.km!=null&&w.metry/1000!==w.km)bledy.push('Kilometry i metry są sprzeczne.')
    else if(w.km==null){w.km=w.metry/1000;pochodzenie.km='wyliczone'}
  }else if(Number.isFinite(w.km)){w.metry=Math.round(1000*w.km);pochodzenie.metry='wyliczone'}
  if(w.odcinkiReczne!==undefined){
    try{w.odcinkiReczne=odcinki(w.odcinkiReczne,w).wiersze}catch(e){bledy.push(e.message)}
  }
  bledy.push(...sprawdz(w))
  const wyliczone={}
  if(!bledy.length&&w.metry&&w.czas){
    wyliczone.tempoCalkowite=oblicz({metry:w.metry,czas:w.czas}).tempo
    if(w.ruch)wyliczone.tempoRuchu=Math.round(w.ruch*1000/w.metry)
  }
  return {wersja:1,zrodlo,dane:w,pochodzenie,wyliczone,bledy}
}

// p z przebieg(), m z miary(p). Nie przyjmuj statystyk wycinka jako całej sesji.
export function zPrzebiegu(p,m){
  if(!['FIT','GPX','TCX'].includes(p.format)||m.od!==0||m.do!==p.czas)throw Error('Wybierz cały trening.')
  const zaokr=n=>n==null?undefined:Math.round(n)
  const wartosci={metry:zaokr(m.metry),czas:zaokr(m.czas),ruch:zaokr(m.ruch),
    hr:zaokr(m.tetno?.srednia),max:zaokr(m.tetno?.max),moc:zaokr(m.moc?.srednia),
    kadencja:zaokr(m.kadencja?.srednia),wznios:m.wGore,spadek:m.wDol,
    krok:m.krok?.srednia,temperatura:m.temperatura?.srednia,oscylacja:m.oscylacja?.srednia,kontakt:m.kontakt?.srednia}
  const stany=Object.fromEntries(Object.keys(wartosci).map(k=>[k,'wyliczone']))
  for(const [k,v] of Object.entries({hr:'tetno',max:'tetno',kadencja:'kadencja',moc:'moc',krok:'krok',temperatura:'temperatura',oscylacja:'oscylacja',kontakt:'kontakt'}))
    if(m[v]?.pokrycie<.95)stany[k]='niepewne'
  return podglad(p.format.toLowerCase(),{...wartosci,sport:p.dyscyplina,utc:p.utc},stany)
}

export function zZegarka(w){
  if(!w||w.rodzaj==='bez szczegółów')throw Error('Brak szczegółów aktywności.')
  return podglad('zegarek',{idZewnetrzne:w.id,urzadzenie:w.urzadzenie||undefined,sport:w.nazwa,
    metry:w.metry||undefined,czas:w.czas||undefined,ruch:w.ruch,dzien:w.dzien,utc:w.utc,strefa:w.strefa})
}
