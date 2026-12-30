// Przebieg macierzy przez rozmowę na silniku One. KOPIA: katalog z wydaniem (BEFORE: nietknięte, AFTER: z nałożoną propozycją łatki). WYNIK: plik JSON.
import test from 'node:test'
import {writeFileSync} from 'node:fs'
import {MACIERZ,ocen} from './macierz-rc17.mjs'
const K=process.env.KOPIA,{swiat}=await import(K+'/one/convergence/swiat-fit.mjs')
test('macierz',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),w=[]
  let dziennik=false
  for(const p of [...MACIERZ.filter(p=>p.grupa!=='T'),...MACIERZ.filter(p=>p.grupa==='T')]){
    const s=await x.wejdz('ania')
    // Grupa T idzie na końcu: dopiero wtedy konto dostaje syntetyczny bieg i rekord, żeby wcześniejsze grupy liczyły na pustym dzienniku.
    if(p.grupa==='T'&&!dziennik){
      dziennik=true
      await x.s.ok('zapiszReczny',{utc:Date.parse('2026-12-22T07:00:00Z'),metry:8000,czas:2700,wersja:0,potwierdzam:true},s)
      await x.s.ok('zapiszRekord',{dystans:'10 km',wersja:0,czas:2800,dzien:'2026-10-04'},s)
    }
    await x.s.ok('czeslawZapomnij',{potwierdzam:true},s)
    const kroki=[]
    for(const [tekst,oczekiwanie] of p.rozmowa){
      let tresc
      try{tresc=(await x.s.ok('czeslaw',{tekst,miejsce:'ogolne'},s)).tresc}catch(e){tresc='BŁĄD: '+e.message}
      kroki.push({pytanie:tekst,odpowiedz:tresc,...ocen(tresc,oczekiwanie)})
    }
    w.push({grupa:p.grupa,nazwa:p.nazwa,ok:kroki.every(k=>k.ok),kroki})
  }
  writeFileSync(process.env.WYNIK,JSON.stringify(w,null,1))
  console.log('RAZEM',w.filter(p=>p.ok).length+'/'+w.length)
})
