// Start usługi na serwerze. Konfiguracja nie zawiera tajemnic: adres wydawcy i klucz publikowalny są publiczne. Haseł ani
// kluczy serwisowych Supabase One nie potrzebuje. Tajemnice leżą obok, w osobnych plikach czytelnych tylko dla tej usługi:
//   klucz-kopii    podpis kopii zapasowych i rejestru usunięć
//   zegarek.json   połączenie z intervals.icu (opcjonalne)
import '../przygotuj.mjs'
import {existsSync,readFileSync,realpathSync} from 'node:fs'
import {basename,dirname,join} from 'node:path'

export function wczytaj(plik,{wydanie=process.cwd()}={}){
  const k=JSON.parse(readFileSync(plik,'utf8')),{tajemnice=dirname(plik),...reszta}=k,obok=n=>join(tajemnice,n),sha=basename(realpathSync(wydanie))
  if(existsSync(obok('klucz-kopii')))reszta.kluczKopii=readFileSync(obok('klucz-kopii'),'utf8').trim()
  if(reszta.zegarek&&existsSync(obok('zegarek.json'))){
    const z=JSON.parse(readFileSync(obok('zegarek.json'),'utf8'))
    reszta.zegarek={...z,klucz:Buffer.from(z.klucz,'hex')}
  }else delete reszta.zegarek
  return {...reszta,commit:/^[0-9a-f]{40}$/.test(sha)?sha:reszta.commit??'nieznany'}
}
if(!process.exitCode&&process.env.BIEGAMY_ONE_KONFIGURACJA){
  const {gospodarz}=await import('./gospodarz.mjs')
  // Odmowa kończy proces, a systemd ponawia start. Dopóki druga lokalizacja nie potwierdzi rejestru usunięć, bazy są zamknięte.
  const usluga=await gospodarz(wczytaj(process.env.BIEGAMY_ONE_KONFIGURACJA))
  // Wyjątek poza żądaniem i tak kończy proces, a systemd startuje go od nowa. Zostaje po nim wpis, w którym miejscu kodu się to stało.
  process.on('uncaughtExceptionMonitor',e=>usluga.diagnostyka.zglos(e,{praca:'proces'}))
  void usluga.koniec.then(()=>process.exit(1))
  for(const s of ['SIGTERM','SIGINT'])process.once(s,()=>usluga.stop().then(()=>process.exit(0),()=>process.exit(1)))
  // Kopia na żądanie obsługi, na przykład przed aktualizacją.
  process.on('SIGUSR2',()=>void usluga.kopia('na-zadanie'))
}else if(!process.exitCode)throw Error('Brak BIEGAMY_ONE_KONFIGURACJA')
