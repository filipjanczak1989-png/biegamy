// Demonstrator Studia Wiesława w terminalu: prowadzona sesja sterowana głosem (tu: zdaniami), bez kamery, bez grafiki robota.
//   node wieslaw-lab/studio/demo.mjs                 gotowy scenariusz pokazowy
//   node wieslaw-lab/studio/demo.mjs --rozmowa       sesja interaktywna (wpisuj to, co powiedział(a)byś na głos; pusta linia = upłynął czas kroku)
import {createInterface} from 'node:readline'
import {wieslaw} from '../wieslaw.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
export const SCENARIUSZ=['zrób ze mną mobilność','zaczynajmy',null,'nie rozumiem','pokaż łatwiejszą wersję',null,'poczekaj','dalej',null,'powtórz','zróbmy przerwę','wracamy',null,'kończymy']
export function studio(konto='kasia'){
  const w=wieslaw({zrodlo:zrodloSyntetyczne(),zegar:()=>Date.parse('2026-12-30T08:00:00Z'),konta:{filip:['filip'],kasia:['kasi','katarzyn']}}),r=w.rozmowa(konto)
  return {async krok(zdanie){const o=zdanie===null?await r.zdarzenie({rodzaj:'studio',zdarzenie:'koniec-czasu'}):await r.powiedz(zdanie);return {tresc:o?.tresc??null,scena:o?.studio?.scena??null,zamiar:o?.zamiar}}}
}
const opisSceny=s=>s?'   [scena: robot '+s.robot.stan+(s.robot.poza?', poza '+s.robot.poza+(s.robot.wariant==='latwiejszy'?' (łatwiejsza)':''):'')+(s.animacja?', animacja '+s.animacja.cwiczenie:'')+', krok '+s.postep.nr+'/'+s.postep.z+']':''
if(process.argv[1]?.endsWith('studio/demo.mjs')){
  const s=studio()
  const pokaz=async z=>{const o=await s.krok(z);console.log((z===null?'(upłynął czas kroku)':'Ty: '+z)+'\nWiesław: '+(o.tresc??'(cisza)')+(o.scena?'\n'+opisSceny(o.scena):'')+'\n')}
  if(process.argv.includes('--rozmowa')){const rl=createInterface({input:process.stdin,output:process.stdout});console.log('Studio Wiesława. Powiedz na przykład: „zrób ze mną rozgrzewkę”.');for await(const l of rl)await pokaz(l.trim()===''?null:l.trim())}
  else for(const z of SCENARIUSZ)await pokaz(z)
}
