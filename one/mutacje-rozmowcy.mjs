import './bramka-mutacji.mjs'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {przebieg,usterka} from './genesis/przebieg.mjs'
import {samWzorce} from './wzorce-usterek.mjs'

// Celowe usterki w regułach po 1.4.0: postoje bez dystansu, jedna podstawa tempa i kontrole modelu językowego. Test musi wykryć każdą.
const ES='esc/dogrywka.test.mjs',EG='esc/egzamin.test.mjs',RC='rc8/tempo.test.mjs',NO='nauka-okresow.test.mjs',MO='modele/modele.test.mjs'
const lista=[
  ["rodzaje.mjs","p=b.filter(w=>czasTreningu(w)!==null&&zmierzonyRuch(w))","p=b.filter(w=>metryTreningu(w)!==null&&czasTreningu(w)!==null&&zmierzonyRuch(w))",ES],
  ["rodzaje.mjs","l.length&&l.every(zmierzonyRuch)?'ruch':'calosc'","l.length&&l.some(zmierzonyRuch)?'ruch':'calosc'",RC],
  ["rodzaje.mjs","length>=min?'ruch':'calosc'","length>0?'ruch':'calosc'",EG],
  ["nauka-okresow.mjs","dosc.every(x=>","dosc.some(x=>",NO],
  ["czeslaw/rozmowca.mjs","if(nowe(tekst,fakty).length)return 'nowa-liczba'","",MO],
  ["czeslaw/rozmowca.mjs","if(NIEPEWNE.test(f)&&!NIEPEWNE.test(t))return 'zgubione-zastrzezenie'","",MO],
  ["czeslaw/rozmowca.mjs","return 'odwrocony-kierunek'","continue",MO],
  ["czeslaw/rozmowca.mjs","||nowe(zdanie,cala).length||ZMIANA","||ZMIANA",MO],
  ["czeslaw/rozmowca.mjs","&&!ZMIANA.test(plaski(ost)))return null",")return {co:o.co,zdanie}",MO],
  ["czeslaw/rozmowca.mjs","filter(x=>x.czas>od)","filter(()=>true)",MO],
  ["czeslaw/silnik.mjs","'Odpowiedź na temat: '+slady.get(wynik).intencja","wynik.tresc",MO],
  ["czeslaw/silnik.mjs","if(wynik.zdrowie||wynik.pilne||trudna||zBolu||nastroj.cisza>0)watek.zapomnij()","if(false)watek.zapomnij()",MO],
  ["czeslaw/silnik.mjs","!w&&wolnoZgadywac&&rozmowca?","!w&&rozmowca?",MO],
  ["czeslaw/silnik.mjs","w&&sprawdzWypowiedz(w.tresc,fakty)===null","w",MO],
  ["czeslaw/kontrakty.mjs","...(rozmowa&&p.prywatna?{rozmowa}:{})","...(rozmowa?{rozmowa}:{})",MO],
  ["modele/dostawcy.mjs","if(atrapa!==true)throw","if(false)throw",MO],
  ["modele/dostawcy.mjs","o?.stop_reason==='end_turn'&&","",MO]
]
samWzorce(lista.map(([plik,z])=>[new URL(plik,import.meta.url),z]))
const testy=[ES,EG,RC,NO,MO],adresTestu=n=>fileURLToPath(new URL(n,import.meta.url))
for(const n of testy){const w=await przebieg([adresTestu(n)]);if(!w.czysty)throw Error('Test nie przechodzi na kodzie bez mutacji: '+n+' '+JSON.stringify(w.powod))}
let przezyly=0
for(const [i,[plik,z,na,najpierw]] of lista.entries()){
  const adres=new URL(plik,import.meta.url),oryginal=readFileSync(adres,'utf8')
  const w=await usterka(adres,oryginal,oryginal.replace(z,()=>na),[najpierw,...testy.filter(x=>x!==najpierw)].map(n=>()=>przebieg([adresTestu(n)])))
  if(!w.wykryta)przezyly++
  console.log(i+1,w.opis,plik,z.slice(0,80))
}
console.log(przezyly?'Niewykryte mutacje: '+przezyly:'Wykryto wszystkie '+lista.length)
process.exitCode=przezyly?1:0
