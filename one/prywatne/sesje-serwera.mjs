// Otwarte logowania na prywatnym serwerze. Plik leży obok katalogu danych, więc nie wchodzi do kopii One i stara kopia nikogo nie zaloguje z powrotem.
// Zapisujemy skróty żetonów. Kto przeczyta ten plik, nie wejdzie z niego na konto.
import {existsSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
const DZIEN=86400000
// „Nie wylogowuj mnie na tym telefonie”: trzydzieści dni od ostatniego użycia. Bez tego pół doby.
export const ZYCIE_SESJI={trwala:30*DZIEN,zwykla:DZIEN/2}
const SHA=/^[a-f0-9]{64}$/
export function zapisSesji(plik,{zegar,sesje,odswiezenia,konto}){
  const przeterminowana=s=>zegar()-s.ruch>ZYCIE_SESJI[s.trwala?'trwala':'zwykla']
  let ostatnio=null
  // Uszkodzony plik znaczy tyle co brak sesji: wszyscy logują się hasłem.
  try{
    if(existsSync(plik))for(const {konto:id,zetony,...s} of JSON.parse(readFileSync(plik,'utf8')).sesje){
      const k=konto(id),w={...s,konto:k}
      if(!k||typeof s.id!=='string'||!Number.isSafeInteger(s.ruch)||!Array.isArray(s.amr)||s.czynnik&&!k.czynniki.some(c=>c.id===s.czynnik)||przeterminowana(w))continue
      sesje.set(s.id,w)
      for(const [skrot,uzyty,nastepny] of zetony)if(SHA.test(skrot))odswiezenia.set(skrot,{sesja:s.id,uzyty,nastepny})
    }
  }catch{sesje.clear();odswiezenia.clear()}
  return {
    przeterminowana,
    zapisz(){
      for(const [id,s] of sesje)if(przeterminowana(s))sesje.delete(id)
      const poSesji=new Map()
      for(const [skrot,o] of odswiezenia)if(sesje.has(o.sesja))poSesji.set(o.sesja,[...poSesji.get(o.sesja)??[],[skrot,o.uzyty,o.nastepny]])
      // Do wykrycia powtórzonego żetonu wystarcza kilka ostatnich.
      const tresc=JSON.stringify({format:'biegamy-sesje',wersja:1,sesje:[...sesje.values()].map(({konto:k,...s})=>({...s,konto:k.id,zetony:(poSesji.get(s.id)??[]).slice(-6)}))})
      if(tresc===ostatnio)return
      writeFileSync(plik+'.nowy',tresc,{mode:0o600})
      renameSync(plik+'.nowy',plik)
      ostatnio=tresc
    }
  }
}
