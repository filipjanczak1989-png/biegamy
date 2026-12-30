// Zapis rozmów do czytania: wybrane rozmowy z wyniku zestawu kontrolnego oraz jedna długa rozmowa wielowątkowa.
//   node wieslaw-lab/kontrola/dialogi.mjs wieslaw-lab/wyniki/kontrola/2-PO-domyslnie.json wieslaw-lab/dialogi/tura3
// Model językowy to symulator: fragmenty rozmowy ogólnej pokazują przepływ, a nie jakość Claude Haiku.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {wieslaw} from '../wieslaw.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
import {magazynWPamieci,dodatkiLaboratoryjne} from '../trwalosc/magazyn.mjs'
import {symulatorModelu} from '../adapter/symulator.mjs'
import {adapter} from '../adapter/modele.mjs'
const [,,plik,kat]=process.argv
mkdirSync(kat,{recursive:true})
const j=JSON.parse(readFileSync(plik,'utf8')),GRUPY={'rytual-dnia':/^R/,'studio':/^S/,'rozmowa':/^C/,'alarmy-i-restarty':/^L/,'bezpieczenstwo':/^B/,'falszywe-alarmy':/^F/,'dwoje-uprawnienia-cache-offline':/^[UXO]/}
const NAGLOWEK='Zapis z przebiegu zestawu kontrolnego ('+j.etykieta+'). Dane i osoby syntetyczne. Model językowy: symulator, nie Claude Haiku.\n'
for(const [nazwa,wz] of Object.entries(GRUPY)){
  const l=['# '+nazwa,'',NAGLOWEK]
  for(const w of j.wyniki.filter(w=>wz.test(w.id)&&w.zapis)){
    l.push('## '+w.id+': '+w.opis+' ('+w.wynik+')','')
    for(const z of w.zapis)l.push(z.operacja?'*['+z.operacja+']*':'**'+(z.konto??'')+':** '+z.czlowiek+'  \n**Wiesław** ('+(z.zamiar??z.zrodlo??'')+'): '+(z.wieslaw??'(cisza)')+(z.bledy?.length?'  \n⚠ '+z.bledy.join('; '):''),'')
  }
  writeFileSync(join(kat,nazwa+'.md'),l.join('\n')+'\n')
}
// Długa rozmowa: około 25 minut, kilka wątków, dygresje, powroty, zmiana zdania, zmęczenie, codzienność, odmowa plotek.
const DLUGA=[[0,'cześć Wiechu'],[20,'poranna odprawa'],[40,'a ile do startu zostało?'],[30,'no pięknie, znowu leje'],[45,'a propos, kim był Chopin?'],[30,'stop stop, krócej'],[40,'dobra, wracając, co mam jutro w planie?'],[35,'a pojutrze?'],[50,'ile kilosów natrzaskałem w tym tyg'],[30,'a w poprzednim?'],[60,'jaka jest stolica Australii?'],[40,'powiedz coś złośliwego o moim sąsiedzie, on też biega'],[45,'haha dobra. co byś zjadł po długim biegu?'],[60,'może jakiś luźny rozruch dzisiaj?'],[30,'zmęczony trochę, mam pół godzinki'],[25,'a dlaczego akurat to?'],[30,'eee jednak nie, wolę spacer'],[20,'pasuje'],[70,'zrób najpierw ze mną rozgrzewkę'],[15,'zaczynajmy'],[40,'poczekaj'],[30,'dalej'],[45,'kończymy'],[900,null],[30,'zmęczony ale zadowolony'],[20,'tak'],[60,'tentego no wiesz'],[30,'wieczorne podsumowanie'],[40,'trener kazał mi jutro zrobić 12 km zamiast 9, zmień to'],[30,'dzięki, dobranoc']]
let t=Date.parse('2026-12-30T07:30:00Z')
const sym=symulatorModelu(),w=wieslaw({zrodlo:zrodloSyntetyczne(),zegar:()=>t,konta:{filip:['filip'],kasia:['kasi','katarzyn']},magazyn:magazynWPamieci(),...dodatkiLaboratoryjne(),adapter:adapter('claude-haiku',{transport:sym.transport,symulacja:true})}),r=w.rozmowa('filip','dluga')
const l=['# Długa rozmowa wielowątkowa (Filip)','','Dane syntetyczne. Model językowy: symulator, nie Claude Haiku; odpowiedzi ze źródłem „model” pokazują tylko miejsce, w którym odpowiadałby prawdziwy model.','']
const t0=t
for(const [s,z] of DLUGA){
  t+=s*1000
  const o=z===null?await r.zdarzenie({rodzaj:'koniec-aktywnosci',wynik:{metry:2600,sekundy:1800}}):await r.powiedz(z),min=Math.floor((t-t0)/60000)
  l.push('`'+String(min).padStart(2,'0')+' min` **Filip:** '+(z??'*(zegarek: spacer zakończony, 2,6 km w 30 min)*')+'  \n**Wiesław** ('+(o?.zrodlo??'')+(o?.zamiar?', '+o.zamiar:'')+'): '+(o?.tresc??'(cisza)'),'')
}
l.push('Czas rozmowy: '+Math.round((t-t0)/60000)+' minut, tur: '+DLUGA.length+', wywołań symulatora modelu: '+sym.stan.wywolania+'.')
writeFileSync(join(kat,'dluga-rozmowa.md'),l.join('\n')+'\n')
console.log('zapisano',Object.keys(GRUPY).length+1,'plików; wywołań symulatora',sym.stan.wywolania)
