// Uruchomienie: ONE=/sciezka/do/checkoutu-one node --test wieslaw-lab/pakiet-1.4.4/<plik>. Checkout One jest tylko czytany.
import test from 'node:test'
const {dziennik}=await import(process.env.ONE+'/one/convergence/swiat-dziennik.mjs')
test('zaprzeczenia przy czekającej propozycji',async t=>{
  for(const drugie of ['nie kontynuuj','kontynuuj','nie zatwierdzaj','nie rób tego','tak','nie','nie, jednak 50 km','stop','nie teraz'])await t.test(drugie,async tt=>{
    const {s,ania}=await dziennik(tt),p=tekst=>s.ok('czeslaw',{tekst,miejsce:'ogolne'},ania)
    const a=await p('Ustaw cel tygodnia na 60 km'),b=await p(drugie),czeka=(await s.ok('czeslawPropozycje',{},ania)).propozycje.map(x=>x.opis),cel=String((await p('jaki mam cel tygodnia?')).tresc).replace(/\n/g,' ').slice(0,70)
    console.log('NIE',JSON.stringify(drugie),'→',String(b.tresc).replace(/\n/g,' ').slice(0,110),'| czeka:',JSON.stringify(czeka),'| cel:',cel)
  })
})
