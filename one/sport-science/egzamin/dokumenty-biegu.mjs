// Zapisuje PRZYKLADY-ANALIZ.md i KONTRAKT-ANALIZA-TRENINGU.json z prawdziwych wyników silnika. node egzamin/dokumenty-biegu.mjs
import {readFileSync,writeFileSync} from 'node:fs'
import {PRZYKLADY,zbudujPrzyklad} from '../przyklady-biegu.mjs'
import {calaAnaliza} from '../calosc-biegu.mjs'
import {odpowiedzBiegu,KONTRAKT_ODPOWIEDZI_BIEGU} from '../odpowiedzi-biegu.mjs'
import {pakietBiegu,KONTRAKT_PAKIETU_BIEGU,INSTRUKCJA_BIEGU} from '../pakiet-biegu.mjs'
import {porownajZPrawda} from '../przyklady-opis.mjs'
import {KATEGORIE} from '../fakty-biegu.mjs'
const tu=n=>new URL('../'+n,import.meta.url),P='Co sądzisz o tym biegu?',kom=x=>String(x).replace(/\|/g,'\\|')
const krok=k=>k.stop?'stop stopera '+k.stop+' s':k.postoj?'postój '+k.postoj+' s':(k.m?k.m+' m':k.s+' s')+' po '+k.tempo+(k.tempoDo?'→'+k.tempoDo:'')+' s/km'+(k.bezGps?' bez GPS':'')+(k.kad?' kadencja '+k.kad:'')
const skroc=l=>{const w=[];for(const x of l){const o=w.at(-1);if(o?.x===x)o.n++;else w.push({x,n:1})}return w.map(y=>y.x+(y.n>1?' ('+y.n+'×)':'')).join(', ')}
let md='# Przykłady analiz\n\nDwadzieścia cztery zmyślone biegi. Plik powstał poleceniem `node egzamin/dokumenty-biegu.mjs`, więc pokazuje prawdziwe wyniki silnika. Każdy bieg można otworzyć w `DEMONSTRATOR.html#numer`, na przykład `DEMONSTRATOR.html#09-6x1km`. Przyciski mapy, wykresu i powtórki działają tam tak jak w One.\n\n',zgodne=0,razem=0
const typy=new Map
for(const x of PRZYKLADY){
  const z=zbudujPrzyklad(x),a=calaAnaliza(z),o=odpowiedzBiegu({...a,pytanie:P,zgody:{zdrowie:true}}),pr=porownajZPrawda(x,a),p=pakietBiegu(a,{poziom:'szybki',zgody:{model:true,sport:true,historia:true},pytanie:P}),dalej=a.raport.powtorzenia?['Jakie były przerwy?','Które powtórzenie było najszybsze?']:['Czy biegłem równo?','Który kilometr był najszybszy?']
  for(const f of [...a.raport.fakty,...(a.plan?.fakty??[]),...(a.historia?.fakty??[])]){const k=f.id.replace(/-\d+$/,'-N');if(!typy.has(k))typy.set(k,{id:k,nazwa:f.nazwa.replace(/\d+/,'N'),jednostka:f.jednostka,metoda:f.metoda.replace(/\d{4}-\d\d-\d\d/g,'RRRR-MM-DD'),kategoria:f.kategoria,zgoda:f.zgoda})}
  razem+=pr.length;zgodne+=pr.filter(y=>y.zgodne).length
  md+='## '+x.id+' · '+x.nazwa+'\n\n**Wejście.** '+skroc(x.kroki.map(krok))+'.'+(x.usterka?' Usterka: '+x.usterka+'.':'')+(x.korekta?' Poprawka osoby: '+x.korekta.metry+' m.':'')+(x.rodzaj?' Osoba napisała: '+x.rodzaj+'.':'')+(z.wersjePlanu.length?' Plan: '+z.wersjePlanu.at(-1).typ+'.':'')+'\n\n'
  if(pr.length)md+='| Co | Oczekiwane | Policzone | Zgodne |\n|---|---|---|---|\n'+pr.map(y=>'| '+[y.co,y.oczekiwane,y.policzone,y.zgodne?'tak':'**nie**'].map(kom).join(' | ')+' |').join('\n')+'\n\n'
  md+='**Odpowiedź bez AI.** '+o.tresc+'\n\n**Ograniczenia.** '+((a.raport.jakosc.uwagi??[]).map(u=>u.opis).join(' ')||'Brak zastrzeżeń do pomiaru.')+'\n\n'
  const m=a.raport.momenty.filter(y=>y.typ!=='odcinek').slice(0,3);if(m.length)md+='**Momenty.** '+m.map(y=>y.opis+' `'+Math.round(y.odS)+'–'+Math.round(y.doS)+' s`'+(y.dzialania.mapa?' (mapa, wykres, powtórka)':' (tylko wykres)')).join(' ')+'\n\n'
  md+='**Pytania dalej.** '+dalej.map(q=>'„'+q+'” '+odpowiedzBiegu({...a,pytanie:q,zgody:{zdrowie:true}}).tresc).join(' ')+'\n\n**Pakiet dla Wiesława** (szybki, bez tętna, około '+p.rozmiar.tokeny+' tokenów).\n\n```json\n'+JSON.stringify(p.pakiet)+'\n```\n\n'
}
md=md.replace('\n\n## ','\n\nPorównań z tym, co włożono do biegu: '+razem+', zgodnych: '+zgodne+'.\n\n## ')
writeFileSync(tu('PRZYKLADY-ANALIZ.md'),md.replace(/\u00a0/g,' '))
const z=zbudujPrzyklad(PRZYKLADY.find(x=>x.id==='09-6x1km')),a=calaAnaliza(z),o=odpowiedzBiegu({...a,pytanie:'Które powtórzenie było najszybsze?',zgody:{zdrowie:true}})
const typ=v=>v===null?'null':Array.isArray(v)?(v.length?[typ(v[0])]:[]):typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,y])=>[k,typ(y)])):typeof v
writeFileSync(tu('KONTRAKT-ANALIZA-TRENINGU.json'),JSON.stringify({kontrakt:a.raport.kontrakt??'biegamy-analiza-biegu-v1',odpowiedz:KONTRAKT_ODPOWIEDZI_BIEGU,pakiet:KONTRAKT_PAKIETU_BIEGU,
  wejscie:{wpis:'wpis z api treningi (zWpisu w panel-biegu.mjs)',przebieg:'wynik przebieg.mjs albo null',dziennik:'wpisy osoby albo null',dziennikOd:'dzień, od którego dziennik jest pełny, albo null',wersjePlanu:'wersje jednostki połączonej z biegiem',strefyTetna:'granice podane przez osobę albo null'},
  zasady:['null zawsze ma powód i nigdy nie jest zerem','liczbę pokazuje się polem zapis, nie wartosc','raport nie zawiera współrzędnych','fakt ze zgodą „zdrowie” nie wychodzi bez tej zgody','ocena planu używa wersji z chwili biegu'],
  kategorie:KATEGORIE,fakt:typ(a.raport.fakty[0]),przykladFaktu:a.raport.fakty[0],moment:typ(a.raport.momenty.find(m=>m.typ==='powtorzenie')),przykladMomentu:a.raport.momenty.find(m=>m.typ==='powtorzenie'),typyMomentow:[...new Set([...readFileSync(tu('analiza-biegu.mjs'),'utf8').matchAll(/dodaj\('([a-z-]+)'/g)].map(m=>m[1]))].sort(),
  odpowiedzPrzyklad:{temat:o.temat,czesci:o.czesci,fakty:o.fakty.map(f=>f.id),momenty:o.momenty.map(m=>m.id),watek:o.watek},poziomyPakietu:['szybki','standardowy','poglebiony'],instrukcjaModelu:INSTRUKCJA_BIEGU,fakty:[...typy.values()].sort((x,y)=>x.id<y.id?-1:1)},null,1)+'\n')
console.log('przykłady '+PRZYKLADY.length+', zgodne '+zgodne+' z '+razem+', rodzajów faktów '+typy.size)
