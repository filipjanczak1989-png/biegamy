// Narzędzie operatora: rozmawia z działającą usługą przez to samo gniazdo. Bez usługi nic nie zrobi, bo kasę wolno otworzyć tylko jednemu procesowi.
//   node pomocnik/operator.mjs <gniazdo> stan [org/konto]
//   node pomocnik/operator.mjs <gniazdo> ai wlacz|wylacz                        całkowite wyłączenie AI, trwałe po restarcie
//   node pomocnik/operator.mjs <gniazdo> limit <org/konto> <dzień USD> <miesiąc USD>
//   node pomocnik/operator.mjs <gniazdo> potwierdz <nr> <kwota USD z panelu dostawcy>
import {klientUslugi} from '../towarzysz/klient.mjs'
export async function operator(gniazdo,[co,...a]=[]){
  const liczba=x=>{const v=Number(x);if(x===undefined||x===''||!Number.isFinite(v)||v<0)throw Error('Podaj kwotę w USD');return v},d=
    co==='stan'?{konto:a[0]??null}:co==='ai'&&['wlacz','wylacz'].includes(a[0])?{ai:a[0]==='wlacz'}:
    co==='limit'?{konto:a[0],limitOsoby:{dzienUSD:liczba(a[1]),miesiacUSD:liczba(a[2])}}:co==='potwierdz'?{potwierdz:{nr:liczba(a[0]),usd:liczba(a[1])}}:null
  if(!d)throw Error('Znam: stan, ai wlacz|wylacz, limit, potwierdz')
  return klientUslugi(gniazdo).wyslij('kasa',d,{sygnal:AbortSignal.timeout(5000)})
}
if(import.meta.main)try{console.log(JSON.stringify(await operator(process.argv[2],process.argv.slice(3)),null,1))}catch(e){console.error(e.message);process.exitCode=1}
