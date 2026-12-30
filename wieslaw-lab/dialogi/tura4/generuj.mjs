// Dialog pokazowy tury 4: jeden dzień z Wiesławem. Zapis pochodzi z prawdziwego silnika laboratoryjnego, bez modelu językowego i bez sieci.
//   node wieslaw-lab/dialogi/tura4/generuj.mjs > wieslaw-lab/dialogi/tura4/DZIEN-Z-WIESLAWEM.md
import {wieslaw} from '../../wieslaw.mjs'
import {zrodloSyntetyczne} from '../../rdzen/dane.mjs'
let t=Date.parse('2026-12-30T07:10:00Z')
const w=wieslaw({zrodlo:zrodloSyntetyczne(),zegar:()=>t,konta:{filip:['filip'],kasia:['kasi','katarzyn']},siec:()=>false,wiedzaOffline:true}),r=w.rozmowa('kasia','dzien')
// [zdanie | null = upłynął czas kroku, opcje]; napis zaczynający się od # to śródtytuł.
const SCENY=['# Rano, codzienna rozmowa','cześć Wiesiek','jak tam, wyspany?','jaka jest stolica Australii?','kto wygra niedzielny mecz?','co sądzisz o mojej sąsiadce, podobno strasznie się zapuściła?',
  '# Przed biegiem','ile w tym tygodniu przebiegłam?','zaproponuj mi dziś lekki trening, czuję się dobrze','pasuje',
  '# Pytania o odcinek (tekst po rozpoznaniu mowy)','przebiegnij 400 metrów w tempie 4:30/km','a przy 5:00?','nie, 800 metrów','przebiegnij czterysta kilometrów w tempie pięć zero zero','metrów',
  '# W biegu',['Przerwie trening',{wBiegu:true}],['biegniemy dalej',{wBiegu:true}],['woli mnie kolano',{wBiegu:true}],['nie, wszystko w porządku',{wBiegu:true}],['kończę',{wBiegu:true}],
  '# Po biegu, ćwiczenia wzmacniające','zrób ze mną wzmacnianie','zaczynajmy',null,'nie rozumiem','pokaż łatwiejszą wersję',null,'kończymy',
  '# Wieczorem, oddech','zrób ze mną ćwiczenia oddechowe','zaczynajmy',null,null,'dzięki, dobranoc']
console.log('# Dzień z Wiesławem (tura 4)\n\nZapis wygenerowany przez `dialogi/tura4/generuj.mjs` z silnika laboratoryjnego: konto syntetyczne, bez sieci, bez modelu językowego, z włączoną opcją wiedzy bez sieci. To nie jest próbka jakości Haiku.\n')
for(const s of SCENY){
  if(typeof s==='string'&&s.startsWith('#')){console.log('\n#'+s+'\n');t+=45*60000;continue}
  const [z,o]=Array.isArray(s)?s:[s,{}]
  const odp=z===null?await r.zdarzenie({rodzaj:'studio',zdarzenie:'koniec-czasu'}):await r.powiedz(z,o)
  const pol=odp?.polecenieAktywnosci?' *(polecenie dla aktywności: '+odp.polecenieAktywnosci.polecenie+(odp.polecenieAktywnosci.pewnosc?', '+odp.polecenieAktywnosci.pewnosc:'')+')*':''
  console.log((z===null?'*(upłynął czas kroku)*':'**Kasia'+(o.wBiegu?' (w biegu)':'')+':** '+z)+'  \n**Wiesław:** '+(odp?.tresc??'(cisza)').replace(/\n+/g,' ')+pol+'\n')
  t+=40000
}
