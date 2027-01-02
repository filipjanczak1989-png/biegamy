// Filtr stdin. Nie uruchamia ADB, nie zapisuje surowych komunikatów.
import {createInterface} from 'node:readline'
import {pathToFileURL} from 'node:url'

export function wynik(linia){
  const kody=linia.match(/\b(?:INSTALL_(?:FAILED|PARSE_FAILED)_[A-Z0-9_]+|STATUS_(?:FAILURE(?:_[A-Z0-9_]+)?|PENDING_USER_ACTION|SUCCESS))\b/g)??[]
  const cel=/(?<![A-Za-z0-9_.])run\.biegamy\.one\.lab(?![A-Za-z0-9_.])/.test(linia)?'ONE':'NIEPRZYPISANY'
  const czas=linia.match(/^\d\d-\d\d \d\d:\d\d:\d\d[.]\d+/)?.[0]??'-'
  return kody.map(kod=>cel+' '+czas+' '+kod)
}
// Identyfikator VerifyApps jest lokalny dla bieżącej próby, nie dla pakietu.
export function weryfikacja(){
  const proby=new Map()
  return linia=>{
    const wpis=linia.match(/^(\d\d-\d\d \d\d:\d\d:\d\d[.]\d+)\s+(\d+)\s+\d+\s+\w\s+Finsky\s*:\s*.*?\bVerifyApps: (.*)$/)
    if(!wpis)return []
    const [,czas,pid,tresc]=wpis
    const zlecenie=tresc.match(/^Install-time verification requested for package ([\w.]+), PackageManager id = (\d+)\b/)
    if(zlecenie){
      const klucz=pid+'/'+zlecenie[2]
      proby.delete(klucz)
      if(zlecenie[1]==='run.biegamy.one.lab'){
        if(proby.size>=32)proby.delete(proby.keys().next().value)
        proby.set(klucz,true)
      }
      return []
    }
    const wynik=tresc.match(/^Returning package verification result id=(\d+), result=(REJECT|ALLOW)\b/)
    const wybor=tresc.match(/^User selected (REJECT|ALLOW) for id=(\d+)\b/)
    const id=wynik?.[1]??wybor?.[2]
    if(!id||!proby.has(pid+'/'+id))return []
    if(wynik)proby.delete(pid+'/'+id)
    const opis=wynik?'wynik '+wynik[2]:'zarejestrowano wybór '+wybor[1]
    return ['ONE '+czas+' VerifyApps '+id+' · '+opis]
  }
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  console.error('Filtr kodów instalacji. Ctrl+C kończy odczyt. Brak kodu nie oznacza sukcesu.')
  const sprawdz=weryfikacja()
  for await(const linia of createInterface({input:process.stdin,crlfDelay:Infinity})){
    for(const wpis of [...wynik(linia),...sprawdz(linia)])console.log(wpis)
  }
}
