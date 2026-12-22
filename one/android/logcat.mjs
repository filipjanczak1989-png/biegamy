// Filtr stdin. Nie uruchamia ADB, nie zapisuje surowych komunikatów.
import {createInterface} from 'node:readline'
import {pathToFileURL} from 'node:url'

export function wynik(linia){
  const kody=linia.match(/\b(?:INSTALL_(?:FAILED|PARSE_FAILED)_[A-Z0-9_]+|STATUS_(?:FAILURE(?:_[A-Z0-9_]+)?|PENDING_USER_ACTION|SUCCESS))\b/g)??[]
  const cel=/(?<![A-Za-z0-9_.])run\.biegamy\.one\.lab(?![A-Za-z0-9_.])/.test(linia)?'ONE':'NIEPRZYPISANY'
  const czas=linia.match(/^\d\d-\d\d \d\d:\d\d:\d\d[.]\d+/)?.[0]??'-'
  return kody.map(kod=>cel+' '+czas+' '+kod)
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  console.error('Filtr kodów instalacji. Ctrl+C kończy odczyt. Brak kodu nie oznacza sukcesu.')
  for await(const linia of createInterface({input:process.stdin,crlfDelay:Infinity})){
    for(const wpis of wynik(linia))console.log(wpis)
  }
}
