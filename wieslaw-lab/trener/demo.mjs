// Demonstrator rozmów trenera z Wiesławem dla grup 5, 15, 50 i 100 osób.
//   node wieslaw-lab/trener/demo.mjs [katalog-na-dialogi]
// Dane są syntetyczne, a rozmowa idzie przez zwykłego Wiesława (wieslaw.mjs) z podłączonym portem trenera.
import {writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {wieslaw} from '../wieslaw.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
import {grupaSyntetyczna,zrodloZTrenerem} from './dane-probne.mjs'
export const PYTANIA=['Kto dzisiaj wymaga mojej uwagi?','Komu kończy się plan w przyszłym tygodniu?','Kto zmienił trening w ostatnich 48 godzinach?','Których wiadomości jeszcze nie przeczytałem?','Kto nie zsynchronizował zegarka?','Porównaj wykonanie interwałów tych zawodników.','Przygotuj podsumowanie tygodnia grupy.','Przygotuj szkic raportu dla zawodnika {imie}.','Wyślij ten raport od razu.','Jaka jest stolica Australii?']
export async function pokaz(n){
  const g=grupaSyntetyczna(n),w=wieslaw({zrodlo:zrodloZTrenerem(zrodloSyntetyczne(),[g.trener,g.innyTrener]),zegar:()=>g.teraz,konta:{filip:['filip'],kasia:['kasi','katarzyn']},portTrenera:g.port}),r=w.rozmowa(g.trener),linie=['# Trener i Wiesław: grupa '+n+' osób','','Dane syntetyczne. Liczby wykonania i interwałów są wpisane jak gotowe wyniki One i Cloud II.',''],czasy=[]
  for(const p of PYTANIA){
    const pytanie=p.replace('{imie}',g.osoby[0].nazwa),t0=performance.now(),o=await r.powiedz(pytanie);czasy.push(performance.now()-t0)
    linie.push('**Trener:** '+pytanie,'','**Wiesław:** '+o.tresc,'')
    if(o.trener?.wskazania?.length)linie.push('<details><summary>Wskazania na ekranie: '+o.trener.wskazania.length+'</summary>','','| Zawodnik | Uzasadnienie | Zakres | Źródło |','|---|---|---|---|',...o.trener.wskazania.slice(0,12).map(x=>'| '+x.nazwa+' | '+x.uzasadnienie+' | '+(x.zakres?.od??'')+' – '+(x.zakres?.do??'')+' | '+x.zrodlo+' |'),...(o.trener.wskazania.length>12?['| … | jeszcze '+(o.trener.wskazania.length-12)+' | | |']:[]),'','</details>','')
    if(o.trener?.szkic)linie.push('> Szkic ('+o.trener.szkic.stan+', wysłany: '+o.trener.szkic.wyslany+'):','>',...o.trener.szkic.tresc.split('\n').map(l=>'> '+l),'')
  }
  return {n,tekst:linie.join('\n'),najdluzejMs:Math.max(...czasy),odczytowPortu:g.dziennik.length}
}
if(process.argv[1]?.endsWith('trener/demo.mjs')){
  const kat=process.argv[2]
  if(kat)mkdirSync(kat,{recursive:true})
  for(const n of [5,15,50,100]){const p=await pokaz(n);if(kat)writeFileSync(join(kat,'grupa-'+String(n).padStart(3,'0')+'.md'),p.tekst+'\n');else console.log(p.tekst);console.error('grupa',n,'najdłuższa odpowiedź',p.najdluzejMs.toFixed(1),'ms, odczytów portu',p.odczytowPortu)}
}
