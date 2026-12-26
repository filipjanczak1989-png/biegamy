// Po stronie Centrum używać zaufanej, przypiętej wersji weryfikatora.
// Lista zgód pochodzi od operatora, nigdy z instalowanej paczki.
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {isDeepStrictEqual} from 'node:util'
import {manifest} from './manifest.mjs'
export const kanaly=Object.freeze(['DEVELOPMENT','INTEGRATION','ALPHA','BETA CANDIDATE','BETA','PRODUCTION'])
export const suma=dane=>createHash('sha256').update(dane).digest('hex')
const sha=s=>typeof s==='string'&&/^[a-f0-9]{40}$/.test(s)
export function opis(m,plik){
  if(!sha(m.wydanie)||!m.czyste||m.skladniki.zmienione.length||m.skladniki.brak.length||m.skladniki.rozbieznosci||!plik.length)throw Error('Sprawdź czystość wydania, składniki i paczkę')
  return {format:1,wersja:'GC-IV.'+m.wydanie.slice(0,12),kanal:'INTEGRATION',sha:m.wydanie,data:m.z,
    wymagania:{node:m.node,three:m.three,git:true},moduly:m.moduly.map(x=>({...x,wersjaWydania:m.wydanie})),dostawy:m.dostawy,
    zmiany:['Opcjonalny profil Identity V i ograniczenie zapisów przy otwieraniu ulic','Lustro M4 i stadion S7 w laboratorium','Opcjonalne przypisanie biegu do jednej ulicy w Soul III','Powrót do zapisanego biegu po wygaśnięciu sesji','Rozdzielenie kanałów wydania w laboratorium'],
    baza:{tryb:'oddzielny katalog',migracje:[],opcjonalneTabeleSoul:['heritage_soul','heritage_przydzial','heritage_redakcja','heritage_identity'],zgodnosc:'Wyłącznie świeże dane syntetyczne. Powrót z własną bazą poprzedniej wersji.'},
    sha256:suma(plik),odbior:'PENDING',zatwierdzenie:'PENDING',powrot:m.dostawy.find(d=>d.nazwa==='GC III')?.sha}
}
// Sprawdzamy dokładne bajty JSON, razem z decyzją o kanale i zgodności.
// Automatyczny wybór jest wyłączony dla rozwoju, integracji i produkcji.
export function dopusc(json,plik,polityka){
  try{
    const m=JSON.parse(json),p=polityka
    return !!(m?.format===1&&sha(m.sha)&&sha(m.powrot)&&p.obecny===m.powrot&&m.sha!==p.obecny&&
      m.kanal===p.kanal&&['ALPHA','BETA CANDIDATE','BETA'].includes(m.kanal)&&
      m.odbior==='PASS'&&m.zatwierdzenie==='APPROVED'&&m.wymagania.node===p.node&&
      m.baza.tryb==='oddzielny katalog'&&isDeepStrictEqual(m.baza.migracje,[])&&
      Array.isArray(m.moduly)&&m.moduly.length&&m.moduly.every(x=>x.wersjaWydania===m.sha)&&
      plik.length&&m.sha256===suma(plik)&&p.zaufanyManifest===suma(json))
  }catch{return false}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  console.log(JSON.stringify(opis(manifest(),readFileSync(process.argv[2])),null,2))
}
// Do istniejącego pola wylaczone operatora. Nie odblokowuje pozycji niedopuszczonych.
export const wylaczeniaCore=Object.freeze(['world','arena','miasto-ulica','czeslaw-next','czeslaw-prowadzenie','czeslaw-rozmowa','studio-os','studio-os-silownia'])
