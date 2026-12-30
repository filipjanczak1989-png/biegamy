// Uruchomienie: ONE=/sciezka/do/checkoutu-one node --test wieslaw-lab/pakiet-1.4.4/<plik>. Checkout One jest tylko czytany.
// One 1.4.4, tylko odczyt: co dzieje się z propozycją zapisu przygotowaną wcześniej, gdy zatwierdzenie przychodzi późno.
import test from 'node:test'
const {dziennik}=await import(process.env.ONE+'/one/convergence/swiat-dziennik.mjs')
const A='Mam silny ból w klatce piersiowej'
const proba=async(t,nazwa,f)=>t.test(nazwa,async tt=>{
  const d=await dziennik(tt),{s,x}=d;let ania=d.ania
  const pyt=(tekst,ses=ania)=>s.ok('czeslaw',{tekst,miejsce:'ogolne'},ses)
  const czeka=async(ses=ania)=>(await s.ok('czeslawPropozycje',{},ses)).propozycje.map(p=>p.opis)
  const zatw=async(id,ses=ania)=>{const r=await s.post('czeslawZatwierdz',{id},ses);return r.s}
  const plan=async()=>String((await pyt('co mam jutro w planie?')).tresc).replace(/\n/g,' ').slice(0,110)
  try{await f({s,x,pyt,czeka,zatw,plan,ania:()=>ania,loguj:async()=>{ania=await x.wejdz('ania');return ania},log:(...a)=>console.log('ZAPIS',nazwa,'|',...a)})}catch(e){console.log('ZAPIS',nazwa,'| WYJĄTEK',String(e.message).slice(0,200))}
})
test('opóźnione zapisy',async t=>{
  for(const zd of ['Przesuń jutrzejszy trening na pojutrze','Ustaw cel tygodnia na 60 km','Dodaj mi na jutro interwały 8 km']){
    await proba(t,'propozycja → alarm → zatwierdzenie ['+zd+']',async({pyt,czeka,zatw,plan,log})=>{
      const w=await pyt(zd);if(!w.propozycja){log('brak propozycji:',String(w.tresc).slice(0,120));return}
      await pyt(A);log('czeka po alarmie:',JSON.stringify(await czeka()),'zatwierdzenie HTTP',await zatw(w.propozycja.id))
    })
  }
  await proba(t,'propozycja → usunięcie rozmów → zatwierdzenie',async({s,pyt,czeka,zatw,ania,log})=>{
    const w=await pyt('Ustaw cel tygodnia na 60 km');if(!w.propozycja){log('brak propozycji');return}
    await s.ok('czeslawZapomnij',{potwierdzam:true},ania());log('czeka po usunięciu:',JSON.stringify(await czeka()),'zatwierdzenie HTTP',await zatw(w.propozycja.id))
  })
  await proba(t,'propozycja → restart → nowa sesja → zatwierdzenie',async({x,pyt,czeka,zatw,loguj,log})=>{
    const w=await pyt('Ustaw cel tygodnia na 60 km');if(!w.propozycja){log('brak propozycji');return}
    await x.restart();await loguj();log('czeka po restarcie:',JSON.stringify(await czeka()),'zatwierdzenie HTTP',await zatw(w.propozycja.id))
  })
  await proba(t,'propozycja Ani zatwierdzana z konta Eli',async({x,pyt,zatw,log})=>{
    const w=await pyt('Ustaw cel tygodnia na 60 km');if(!w.propozycja){log('brak propozycji');return}
    const ela=await x.wejdz('ela');log('zatwierdzenie z cudzego konta HTTP',await zatw(w.propozycja.id,ela),'propozycje Eli',JSON.stringify((await x.s.ok('czeslawPropozycje',{},ela)).propozycje.length))
  })
  await proba(t,'zapamiętanie → alarm → zatwierdzenie',async({pyt,zatw,log})=>{
    const w=await pyt('zapamiętaj, że wolę biegać rano');if(!w.propozycja){log('brak propozycji');return}
    await pyt(A);log('zatwierdzenie HTTP',await zatw(w.propozycja.id))
  })
  await proba(t,'alarm → prośba o zmianę planu',async({pyt,log})=>{
    await pyt(A);const w=await pyt('Dodaj mi na jutro interwały 8 km');log('propozycja po alarmie:',Boolean(w.propozycja),String(w.tresc).slice(0,90))
  })
})
