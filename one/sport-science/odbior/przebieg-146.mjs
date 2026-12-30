// Przebieg rozmów z macierzy 1.4.6 przez rozmowę z Wiesławem na silniku One. KOPIA: katalog z wydaniem. WYNIK: plik JSON.
//   KOPIA=/sciezka/do/wydania WYNIK=wynik.json node --test odbior/przebieg-146.mjs
// Kroki oznaczone tylkoPort sprawdzają stan portu tekstowego i w rozmowie z Wiesławem są pomijane (tam odpowiada silnik rozmów).
// Konto syntetyczne ze świata testowego wydania, pusty dziennik, pamięć rozmowy czyszczona przed każdym przypadkiem.
import test from 'node:test'
import {writeFileSync} from 'node:fs'
import {ROZMOWY,ocenRozmowe} from './macierz-146.mjs'
const K=process.env.KOPIA,{swiat}=await import(K+'/one/convergence/swiat-fit.mjs')
test('macierz 1.4.6: rozmowy',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),w=[]
  for(const p of ROZMOWY){
    const kroki=[],s=await x.wejdz('ania')
    await x.s.ok('czeslawZapomnij',{potwierdzam:true},s)
    for(const [tekst,o] of p.rozmowa){
      let tresc
      try{tresc=(await x.s.ok('czeslaw',{tekst,miejsce:'ogolne'},s)).tresc}catch(e){tresc='BŁĄD: '+e.message}
      if(!o.tylkoPort)kroki.push({pytanie:tekst,odpowiedz:tresc,...ocenRozmowe(tresc,null,o)})
    }
    if(kroki.length)w.push({grupa:p.grupa,nazwa:p.nazwa,ok:kroki.every(k=>k.ok),kroki})
  }
  if(process.env.WYNIK)writeFileSync(process.env.WYNIK,JSON.stringify(w,null,1))
  for(const g of [...new Set(w.map(p=>p.grupa))]){const y=w.filter(p=>p.grupa===g);console.log(g,y.filter(p=>p.ok).length+'/'+y.length)}
  console.log('RAZEM',w.filter(p=>p.ok).length+'/'+w.length)
})
