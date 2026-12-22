// Start usługi na serwerze. Konfiguracja leży poza kodem i nie zawiera tajemnic: adres wydawcy i klucz
// publiczny są publiczne, haseł ani kluczy serwisowych One nie potrzebuje. Jedyna tajemnica, klucz podpisu
// kopii i rejestru usunięć, leży obok w osobnym pliku klucz-kopii, czytelnym tylko dla tej usługi.
import '../przygotuj.mjs'
import {existsSync,readFileSync} from 'node:fs'
import {dirname,join} from 'node:path'
if(!process.exitCode){
  const plik=process.env.BIEGAMY_ONE_KONFIGURACJA
  if(!plik)throw Error('Brak BIEGAMY_ONE_KONFIGURACJA')
  const {gospodarz}=await import('./gospodarz.mjs')
  const tajny=join(dirname(plik),'klucz-kopii'),kluczKopii=existsSync(tajny)?readFileSync(tajny,'utf8').trim():null
  // Odmowa kończy proces, a systemd ponawia start. Dopóki druga lokalizacja nie potwierdzi rejestru usunięć, bazy są zamknięte.
  const usluga=await gospodarz({...JSON.parse(readFileSync(plik,'utf8')),kluczKopii})
  void usluga.koniec.then(()=>process.exit(1))
  for(const s of ['SIGTERM','SIGINT'])process.once(s,()=>usluga.stop().then(()=>process.exit(0),()=>process.exit(1)))
}
