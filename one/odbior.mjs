import {readFileSync,readdirSync,existsSync} from 'node:fs'

const katalog=new URL('./widoki/',import.meta.url)
const obszary={ONE:'Wspólna aplikacja',APP:'Dzień i trening',HER:'Odznaki i wydarzenia',ORG:'Organizacje',BIZ:'Studio i trenerzy',NEXT:'Czesław',WORLD:'World',DATA:'Dane',DEV:'Urządzenia',QA:'Kontrola jakości',FLOW:'Ścieżki użytkowników',JOIN:'Integracje'}

export function stanModulow(tekst){
  const wynik=new Map()
  const ids=new Set()
  for(const wiersz of tekst.split(/\r?\n/)){
    if(!/^[A-Z]+-\d/.test(wiersz))continue
    const [id,nazwa,,,,opis,,,brak]=wiersz.split(' | ')
    const kod=id.split('-')[0]
    if(!obszary[kod]||ids.has(id)||!brak)throw Error('Sprawdź rejestr wymagań')
    ids.add(id)
    const stan=opis.split(' • ')[0]
    if(!wynik.has(kod))wynik.set(kod,{nazwa:obszary[kod],liczba:0,testy:0,pozycje:[]})
    const grupa=wynik.get(kod)
    grupa.liczba++
    if(stan==='Przetestowano integracyjnie')grupa.testy++
    grupa.procent=Math.round(100*grupa.testy/grupa.liczba)
    grupa.pozycje.push({id,nazwa,opis,brak})
  }
  return [...wynik.values()]
}

export function odbior(req,res){
  if(req.method!=='GET'||!req.url.startsWith('/odbior'))return false
  const odpowiedz=(typ,dane)=>res.writeHead(200,{'Content-Type':typ}).end(dane)
  const pliki={'/odbior':['centrum.html','text/html;charset=utf-8'],'/odbior.js':['centrum.mjs','text/javascript;charset=utf-8']}
  if(Object.hasOwn(pliki,req.url)){
    const [plik,typ]=pliki[req.url]
    odpowiedz(typ,readFileSync(new URL(plik,import.meta.url)))
    return true
  }
  const galeria=readdirSync(katalog,{withFileTypes:true}).filter(w=>w.isFile()&&/^[a-z0-9-]+\.jpg$/.test(w.name)).map(w=>w.name).sort()
  if(req.url==='/odbior.json'){
    const moduly=stanModulow(readFileSync(new URL('./BIEGAMY_MASTER_REQUIREMENTS.md',import.meta.url),'utf8'))
    const f=new URL('../WERSJA.txt',import.meta.url)
    const sha=existsSync(f)?readFileSync(f,'utf8').trim():''
    odpowiedz('application/json',JSON.stringify({moduly,galeria,wersja:/^[a-f0-9]{40}$/.test(sha)?sha.slice(0,8):'kopia robocza'}))
  }else if(galeria.some(n=>req.url==='/odbior/'+n)){
    odpowiedz('image/jpeg',readFileSync(new URL(req.url.slice(8),katalog)))
  }else res.writeHead(404).end()
  return true
}
