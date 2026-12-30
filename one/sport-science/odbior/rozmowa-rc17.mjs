// Rozmowa na silniku wydania 1.4.4 z nałożoną propozycją łatki: trzy ustalenia XVII-03–05 od pytania do zdania.
import test from 'node:test'
import assert from 'node:assert/strict'
const K=process.env.KOPIA,{swiat}=await import(K+'/one/convergence/swiat-fit.mjs')
test('XVII-03–05 w rozmowie',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),pytaj=async(tekst,s)=>(await x.s.ok('czeslaw',{tekst,miejsce:'ogolne'},s)).tresc
  const rozmowy=[
    [['Ile zajmie 400 m przy 8:00 na milę?',/1:59/,/3:12/],['a 800 m?',/3:59/]],
    [['400 m przy 8:00 min/mi',/1:59/,/3:12/],['a 2 mile?',/16:00/]],
    [['Ile potrwa 800 m w tempie 4:30/km?',/3:36/],['A w tempie 4:75?',/najwyżej 59|jeszcze raz/,/5:15/],['a 1200 m?',/5:24/],['4:45',/5:42/]],
    [['1,05 km w tempie 5:00/km to ile?',/1,05 km.*5:15/,/1,1 km/],['1,609 km w tempie 5:00/km',/1,609 km.*8:03/,/1,6 km w/]],
    [['półmaraton w tempie 5:00/km to ile czasu?',/21,0975 km.*1:45:29/],['maraton w tempie 4:16/km',/42,195 km.*3:00:02/]],
    [['5 km przy 12 km/h',/25:00/],['5 km przy 7,5 mph',/24:51/],['bieżnia ustawiona na 12, ile zajmie 5 km',/kilometry na godzinę czy mile/]],
    [['1500 m w tempie 0:30 na 100 m',/7:30/],['5 okrążeń po 200 m w tempie 4:00/km',/1 km.*4:00\./,/0:48/],['400 jardów przy 5:00/km',/Nie liczę w jednostce/]],
    [['1 mila i 200 m przy 5:00/km',/9:03/,/1:00\./],['5 km przy 8:00 na godzinę',/nie policzę tempa/,/40:00/]],
    // Dotychczasowe kryteria S01–S06 Cloud III muszą zostać.
    [['Przebiegnij 400 metrów w tempie 4:30/km',/1:48/],['a przy 5:00?',/2:00/],['a 800 metrów?',/4:00/]],
    [['ile potrwa 800 m w tempie 4:00/km?',/3:12/],['nie, 600 metrów',/2:24/],['pomyliłem się, tempo 5:00',/3:00/]],
    [['przebiegnij 400 metrów',/jakim tempie/],['4:30',/1:48/]],
    [['ile wyjdzie czterysta metrów po cztery trzydzieści',/1:48/],['Ile trwa kółko na stadionie przy 4:30/km?',/1:48/]]]
  const wyniki=[]
  for(const r of rozmowy){
    const s=await x.wejdz('ania')
    await x.s.ok('czeslawZapomnij',{potwierdzam:true},s)
    for(const [tekst,wzor,zakaz] of r){
      const w=await pytaj(tekst,s),ok=wzor.test(w)&&!(zakaz&&zakaz.test(w))
      wyniki.push((ok?'OK   ':'ZLE  ')+tekst+' → '+w)
    }
  }
  console.log(wyniki.join('\n'))
  assert.equal(wyniki.filter(w=>w.startsWith('ZLE')).length,0)
})
