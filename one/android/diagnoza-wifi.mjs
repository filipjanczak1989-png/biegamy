// Tylko autoryzowane parowanie Android Wireless Debugging i odczyt jednego telefonu.
import {spawnSync} from 'node:child_process'
import {isIPv4} from 'node:net'
import {pathToFileURL} from 'node:url'
import {createInterface} from 'node:readline/promises'
import {Writable} from 'node:stream'
import {setTimeout as czekaj} from 'node:timers/promises'
import {adb,transport,sprawdzTelefon,start} from './diagnoza-usb.mjs'

const poprawnyPort=p=>/^[1-9]\d{0,4}$/.test(p)&&+p<=65535
export function adres(s){
  const [ip,port,...extra]=s.trim().split(':')
  if(!isIPv4(ip)||! /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)||
    extra.length||!poprawnyPort(port))throw Error('Wpisz prywatny adres IPv4 i port z telefonu, np. 192.168.1.15:37123.')
  return {ip,port}
}

export function paruj(cel,kod,uruchom=spawnSync){
  adres(cel)
  if(!/^\d{6}$/.test(kod))throw Error('Kod musi mieć sześć cyfr.')
  // Bez powłoki i bez kodu w argumentach, komunikatach diagnostycznych ani raporcie.
  const r=uruchom(adb,['pair',cel],{windowsHide:true,encoding:'utf8',timeout:30000,input:kod+'\n'})
  const odp=r.stdout??''
  if(r.status!==0||!odp.includes('Successfully paired to '+cel+' ')){
    throw Error('Nie potwierdzono parowania. Sprawdź wspólną sieć Wi-Fi i otwórz nowy kod na telefonie.')
  }
  const guid=odp.match(/\[guid=([a-zA-Z0-9._-]{1,160})\]/)?.[1]
  if(!guid)throw Error('Brak identyfikatora sparowanego telefonu. Zatrzymano odczyt.')
  return guid
}

export function usluga(tekst,ip,guid){
  for(const linia of (tekst??'').split(/\r?\n/)){
    const [nazwa,typ,cel]=linia.trim().split(/\s+/)
    if(nazwa!==guid||!/^_adb-tls-connect\._tcp\.?$/.test(typ))continue
    const [host,port,...reszta]=(cel??'').split(':')
    if(ip===host&&poprawnyPort(port)&&!reszta.length)return port
  }
  return null
}

export async function znajdz(cel,guid,czytaj,pytaj,odczekaj=czekaj){
  const {ip,port}=adres(cel)
  const nazwa=guid+'._adb-tls-connect._tcp'
  let laczenie
  for(let i=0;i<16;i++){
    const lista=czytaj('devices','-l')
    const auto=transport('device',nazwa,lista)??transport('device',nazwa+'.',lista)
    if(auto)return auto
    if(laczenie){
      const id=transport('device',laczenie,lista)
      if(id){
        const zgodny=czytaj('-t',id,'shell','getprop','persist.adb.wifi.guid')
        if(zgodny!==guid)throw Error('Nie potwierdzono tożsamości sparowanego telefonu. Przerwano.')
        return id
      }
    }else{
      let p=usluga(czytaj('mdns','services'),ip,guid)
      if(!p&&i===8){
        p=await pytaj('Nie wykryto portu. Wpisz tylko port z głównego ekranu Debugowanie bezprzewodowe (Adres IP i port): ')
        if(!poprawnyPort(p)||p===port)throw Error('Nieprawidłowy port połączenia. Nie używaj portu parowania.')
      }
      if(p&&p!==port){
        laczenie=ip+':'+p
        czytaj('connect',laczenie)
      }
    }
    await odczekaj(850)
  }
  throw Error('Nie udało się połączyć. Sprawdź sieć Wi-Fi i debugowanie bezprzewodowe. Nie wyłączaj zabezpieczeń.')
}

async function pytaj(tekst,tajne=false){
  if(!process.stdin.isTTY)throw Error('Potrzebne jest lokalne okno konsoli.')
  const wyjscie=tajne?new Writable({write(_d,_e,ok){ok()}}):process.stdout
  const rl=createInterface({input:process.stdin,output:wyjscie,terminal:true,historySize:0})
  try{
    if(tajne)process.stdout.write(tekst)
    return (await rl.question(tajne?'':tekst)).trim()
  }finally{
    rl.close()
    if(tajne)process.stdout.write('\n')
  }
}

async function wifi(pisz,czytaj,monitor){
  console.log('Telefon i komputer muszą być w tej samej zaufanej sieci Wi-Fi.')
  console.log('Na Samsungu: Opcje programisty > Debugowanie bezprzewodowe > Sparuj urządzenie za pomocą kodu.')
  console.log('Pozostaw okno z kodem otwarte. Nie wpisuj kodu w czacie.')
  const cel=await pytaj('Adres IP i port parowania (razem, np. 192.168.1.15:37123): ')
  adres(cel)
  const guid=paruj(cel,await pytaj('Kod parowania (6 cyfr, niewidoczny) i Enter: ',true))
  pisz('Sparowano przez Wi-Fi. Szukam połączenia z tym telefonem.')
  const id=await znajdz(cel,guid,czytaj,pytaj)
  await sprawdzTelefon(id,pisz,czytaj,monitor)
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  if(process.argv[2]&&process.argv[3]==='--odczyt-wifi'){
    try{await start(wifi)}
    finally{console.log('Po próbie wyłącz debugowanie bezprzewodowe. Możesz usunąć parowanie tego komputera w ustawieniach telefonu.')}
  }else console.log('Użyj DIAGNOZA-BIEGAMY-WIFI.cmd z pulpitu.')
}
