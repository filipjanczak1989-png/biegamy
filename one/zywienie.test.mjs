import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {klub} from './klub.mjs'
import {platforma} from './platforma.mjs'
import {dane} from './dane.mjs'
import {dniPosilkow,bilansPosilkow,przelicz,kuchnia} from './posilki.mjs'

test('Daty bez przesuwania dni przy zmianie czasu i roku',()=>{
  const dni=data=>dniPosilkow({data},data)
  assert.equal(dni('2026-01-05')[0],'2025-12-30')
  assert.equal(dni('2024-03-06')[0],'2024-02-29')
  for(const data of ['2026-03-29','2026-10-25']){
    assert.equal(new Set(dni(data)).size,7)
    assert.equal(dni(data)[6],data)
  }
  assert.throws(()=>dni('2025-02-29'))
  const daty=dni('2026-01-05')
  const wyniki=daty.map(data=>({data,...przelicz([])}))
  assert.equal(bilansPosilkow(daty,wyniki).kcal,null)
  assert.equal(bilansPosilkow(daty,wyniki).makro,null)
  assert.throws(()=>bilansPosilkow(daty,wyniki.reverse()),{kod:503})
})

test('Tydzień tylko własnych wpisów po restarcie, zero kcal różne od braku pomiaru',()=>{
  const plik=join(mkdtempSync(join(tmpdir(),'one-jedzenie-')),'klub.db')
  let k=klub(plik)
  let teraz=Date.parse('2025-12-29T11:00Z')
  const p=platforma(dane,()=>teraz)
  const sesja=()=>p.otworz('b2','bm','zawodnik')
  const dodaj=(data,n,kcal)=>{
    teraz=Date.parse(data+'T11:00Z')
    const q={data,klucz:String(n).repeat(32),pora:0,kcal}
    return k.wykonaj(p,sesja(),'porcja',{...q,gramy:100,bialko:0,tluszcz:0,wegle:kcal?1.1:0})
  }
  try{
    dodaj('2025-12-29',1,20)
    dodaj('2025-12-30',2,0)
    dodaj('2026-01-01',3,170)
    assert.ok(dodaj('2026-01-01',3,170).powtorzenie)
    const data='2026-01-05'
    dodaj(data,4,50)
    k.wykonaj(p,sesja(),'posilek',{data,kcal:300,pora:1,klucz:'a'.repeat(32)})
    const bilans=(s=sesja(),q={data})=>k.wykonaj(p,s,'tydzienPosilkow',q)
    const stan=bilans()
    assert.equal(stan.kcal,520)
    assert.equal(stan.wpisy,4)
    assert.equal(stan.porcje,3)
    assert.deepEqual(stan.makro,[0,0,2.2])
    assert.deepEqual(stan.dni.map(w=>w.kcal),[0,null,170,null,null,null,350])
    k.zamknij()
    k=klub(plik)
    assert.deepEqual(bilans(),stan)
    assert.equal(bilans(p.otworz('demo','bm','zawodnik')).kcal,null)
    assert.equal(bilans(p.otworz('f1','fit','zawodnik')).kcal,null)
    assert.throws(()=>bilans(p.otworz('demo','bm','trener'),{data,cel:'b2'}),{kod:403})
    assert.throws(()=>bilans(sesja(),{data,cel:'demo'}))
    assert.throws(()=>bilans(sesja(),{data:'2026-01-06'}))
  }finally{k.zamknij()}
})

test('Własne produkty, przepis wagowy, cele od daty i prywatność po otwarciu bazy',async()=>{
  const {celEnergii,celMakro}=await import('./posilki.mjs')
  const plik=join(mkdtempSync(join(tmpdir(),'kuchnia-')),'klub.db')
  let k=klub(plik)
  try{
    const data='2026-01-05'
    const p=platforma(dane,()=>Date.parse(data+'T09:00Z'))
    const s=p.otworz('b2','bm','zawodnik')
    const zapisz=(q={},id=s)=>k.wykonaj(p,id,'kuchnia',q)
    const a={title:'Płatki',wersja:0,data,kcal:300,bialko:10,tluszcz:5,wegle:55}
    zapisz(a)
    assert.equal(zapisz(a).wersja,1)
    assert.throws(()=>zapisz({...a,title:'Inna nazwa'}),{kod:409})
    assert.throws(()=>zapisz({...a,wersja:1,title:'Źle',bialko:80}),{kod:400})
    zapisz({...a,title:'Jogurt',wersja:1,kcal:100,bialko:5,tluszcz:4,wegle:10})
    const przepis={title:'Owsianka',instrukcja:'Wymieszaj.',wersja:2,data,ingredients:[{id:1,gramy:50},{id:2,gramy:150}]}
    assert.throws(()=>zapisz({...przepis,ingredients:[{id:3,gramy:1}]}),{kod:400})
    const x=zapisz(przepis).przepisy[0]
    assert.deepEqual([x.kcal,x.gramy,x.bialko,x.tluszcz,x.wegle],[150,200,6.25,4.25,21.25])
    const cel={wersja:3,celKcal:2000,data}
    zapisz(cel)
    k.zamknij()
    k=klub(plik)
    const stan=zapisz()
    assert.deepEqual(stan.przepisy[0],x)
    assert.equal(celEnergii(stan,'2026-01-04'),null)
    assert.equal(celEnergii(stan,data),2000)
    assert.equal(celEnergii(zapisz({...cel,wersja:4,celKcal:null}),data),null)
    assert.equal(zapisz({},p.otworz('demo','bm','zawodnik')).wersja,0)
    assert.throws(()=>zapisz({cel:'b2'},p.otworz('demo','bm','trener')),{kod:403})
    assert.throws(()=>zapisz({...cel,wersja:5,celKcal:-1}),{kod:400})
    const makro={wersja:5,data,celMakro:[80,60,220]}
    for(const zle of [[1],[],[-2,2,2],[0,20,20],[1,2,3,4],['1',2,3]])assert.throws(()=>zapisz({...makro,celMakro:zle}),{kod:400})
    assert.throws(()=>zapisz(makro,p.otworz('demo','bm','trener')),{kod:403})
    zapisz(makro)
    assert.equal(zapisz(makro).wersja,6)
    const edycja={...przepis,wersja:6,przepisId:x.id,ingredients:[{id:2,gramy:100}]}
    assert.throws(()=>zapisz({...edycja,przepisId:100}),{kod:409})
    zapisz(edycja)
    assert.throws(()=>zapisz({...edycja,title:'Inna'}),{kod:409})
    k.zamknij()
    k=klub(plik)
    const wynik=zapisz()
    assert.equal(wynik.przepisy.length,1)
    assert.equal(wynik.przepisy[0].id,x.id)
    assert.equal(wynik.przepisy[0].kcal,100)
    assert.equal(celMakro(wynik,'2026-01-04'),null)
    assert.deepEqual(celMakro(wynik,data),makro.celMakro)
    assert.equal(celMakro(zapisz({wersja:7,data,celMakro:null}),data),null)
  }finally{k.zamknij()}
})

test('Porównanie uwzględnia zmianę celu, brak etykiety, pusty dzień i wyłączenie',async()=>{
  const {porownajMakro}=await import('./posilki.mjs')
  const k={celeMakro:[{data:'2025-12-30',gramy:[60,40,120]},{data:'2026-01-01',gramy:[80,60,240]},{data:'2026-01-03',gramy:null}]}
  const dni=['2025-12-29','2025-12-30','2025-12-31','2026-01-01','2026-01-02','2026-01-03'].map((data,i)=>({data,wpisy:i===4?0:1,porcje:i===2?0:1,makro:[0.1,4,50]}))
  assert.deepEqual(porownajMakro(k,dni),{ile:2,puste:1,braki:1,cel:[140,100,360],zapis:[0.2,8,100]})
})

test('Energia porównuje tylko dni z celem i wpisem, również przy zmianie roku',async()=>{
  const {porownajEnergie}=await import('./posilki.mjs')
  const k={cele:[{data:'2025-12-31',kcal:2100},{data:'2026-01-02',kcal:2300},{data:'2026-01-03',kcal:null}]}
  const dni=['2025-12-30','2025-12-31','2026-01-01','2026-01-02','2026-01-03'].map((data,i)=>({
    data,wpisy:i===2?0:1,kcal:[555,0,null,1800,600][i]
  }))
  assert.deepEqual(porownajEnergie(k,dni),{ile:2,puste:1,zapis:1800,cel:4400})
  assert.deepEqual(porownajEnergie(k,[dni[2]]),{ile:0,puste:1,zapis:null,cel:null})
  assert.throws(()=>porownajEnergie(k,[dni[1],dni[1]]),{kod:503})
  assert.throws(()=>porownajEnergie(k,[{...dni[1],kcal:null}]),{kod:503})
})

test('Siedem dni spożycia na przełomie roku i zmiana przepisu bez zmiany historii',async()=>{
  const {porownajEnergie,porownajMakro}=await import('./posilki.mjs')
  const plik=join(mkdtempSync(join(tmpdir(),'one-tydzien-')),'klub.db')
  let k=klub(plik)
  const dni=dniPosilkow({data:'2026-01-04'},'2026-01-04')
  let data=dni[0]
  const p=platforma(dane,()=>Date.parse(data+'T09:00Z'))
  const dzien=(typ,q={})=>k.wykonaj(p,p.otworz('b2','bm','zawodnik'),typ,q)
  const dodaj=q=>dzien('kuchnia',{wersja:dzien('kuchnia').wersja,data,...q})
  try{
    dodaj({title:'Płatki',kcal:300,bialko:10,tluszcz:5,wegle:55})
    dodaj({title:'Jogurt',kcal:100,bialko:5,tluszcz:4,wegle:10})
    const przepis={title:'Porcja',instrukcja:'Wymieszaj.',ingredients:[{id:1,gramy:100}]}
    const id=dodaj(przepis).przepisy[0].id
    dodaj({celKcal:2000})
    dodaj({celMakro:[80,60,220]})
    for(const [i,d] of dni.entries()){
      data=d
      if(i===3){
        dodaj({...przepis,przepisId:id,ingredients:[{id:2,gramy:100}]})
        dodaj({celKcal:2100})
      }
      const {gramy,kcal,bialko,tluszcz,wegle}=dzien('kuchnia').przepisy[0]
      const q={data,gramy,kcal,bialko,tluszcz,wegle,pora:1,klucz:String(i).repeat(32)}
      assert.equal(dzien('porcja',q).powtorzenie,false)
      assert.equal(dzien('porcja',q).powtorzenie,true)
      assert.equal(dzien('dzien').kcal,i<3?300:100)
    }
    const przed=dzien('tydzienPosilkow',{data})
    k.zamknij()
    k=klub(plik)
    const b=dzien('tydzienPosilkow',{data})
    assert.deepEqual(b,przed)
    assert.deepEqual(b.dni.map(w=>w.kcal),[300,300,300,100,100,100,100])
    assert.equal(b.kcal,1300)
    assert.deepEqual(porownajEnergie(dzien('kuchnia'),b.dni),{ile:7,puste:0,zapis:1300,cel:14400})
    assert.deepEqual(porownajMakro(dzien('kuchnia'),b.dni),{ile:7,braki:0,puste:0,zapis:[50,31,205],cel:[560,420,1540]})
    assert.equal(dzien('posilkiDnia',{data:dni[0]}).kcal,300)
  }finally{k.zamknij()}
})

test('Korekta etykiety zachowuje identyfikator, przepis i spożycie do jawnego przeliczenia receptury',t=>{
  const plik=join(mkdtempSync(join(tmpdir(),'one-etykieta-')),'klub.db')
  let k=klub(plik)
  t.after(()=>k.zamknij())
  const data='2026-03-29'
  const p=platforma(dane,()=>Date.parse(data+'T09:00Z'))
  const s=p.otworz('b2','bm','zawodnik')
  const zapisz=(q={},id=s)=>k.wykonaj(p,id,'kuchnia',q)
  const a={title:'Płatki',wersja:0,data,kcal:300,bialko:10,tluszcz:5,wegle:55}
  zapisz(a)
  zapisz({...a,title:'Inny',wersja:1})
  const danie={title:'Owsianka',wersja:2,data,ingredients:[{id:1,gramy:150}],instrukcja:'Wymieszaj.'}
  const stare=zapisz(danie).przepisy[0]
  k.wykonaj(p,s,'porcja',{gramy:150,kcal:300,bialko:10,tluszcz:5,wegle:55,pora:0,data,klucz:'a'.repeat(32)})
  const korekta={...a,title:'Nowa etykieta',produktId:1,wersja:3,kcal:320,bialko:15}
  for(const z of [{produktId:5},{title:'INNY'},{wersja:1}]){
    assert.throws(()=>zapisz({...korekta,...z}),{kod:409})
  }
  assert.throws(()=>zapisz({...korekta,tluszcz:99}),{kod:400})
  assert.throws(()=>zapisz(korekta,p.otworz('demo','bm','trener')),{kod:403})
  assert.throws(()=>zapisz(korekta,p.otworz('demo','bm','zawodnik')),{kod:409})
  const stan=zapisz(korekta)
  k.zamknij()
  k=klub(plik)
  assert.deepEqual(zapisz(korekta),stan)
  assert.deepEqual(stan.produkty.map(x=>[x.id,x.kcal]),[[1,320],[2,300]])
  assert.deepEqual(stan.przepisy[0],{...stare,zmianaEtykiety:true})
  const zmien={...danie,wersja:4,przepisId:stare.id}
  assert.throws(()=>zapisz(zmien),{kod:409})
  const nowy=zapisz({...zmien,przelicz:true}).przepisy[0]
  assert.equal(nowy.id,stare.id)
  assert.equal(nowy.kcal,320)
  assert.equal(nowy.ingredients[0].item,korekta.title)
  assert.equal(nowy.zmianaEtykiety,undefined)
  const tydzien=k.wykonaj(p,s,'tydzienPosilkow',{data})
  assert.equal(tydzien.kcal,450)
  assert.deepEqual(tydzien.makro,[15,7.5,82.5])
})

test('Składnik sprzed wprowadzenia identyfikatorów nie przechodzi na nowy produkt o dawnej nazwie',()=>{
  const data='2026-03-29'
  const a={title:'Mleko',kcal:60,bialko:4,tluszcz:3,wegle:5}
  const produkt={...a,id:1}
  const przepis={...a,title:'Napój',id:2,ingredients:[{item:'Mleko',gramy:100}],instrukcja:''}
  const stare={wersja:2,cele:[],produkty:[produkt],przepisy:[przepis]}
  const korekta=kuchnia(stare,{...a,data,title:'Mleko 1',kcal:50,produktId:1,wersja:2},data)
  assert.deepEqual(przepis.ingredients,[{item:'Mleko',gramy:100}])
  assert.equal(korekta.przepisy[0].ingredients[0].id,1)
  const stan=kuchnia(korekta,{...a,data,wersja:3},data)
  assert.equal(stan.przepisy[0].kcal,60)
  assert.equal(stan.przepisy[0].ingredients[0].id,1)
  assert.equal(stan.produkty[1].id,4)
  assert.throws(()=>kuchnia(stan,{...a,data,wersja:4,produktId:1,przepisId:2},data))
})

test('Powrót zegara przez Nowy Rok zachowuje nowsze cele i korekty tego samego dnia',async()=>{
  const {celMakro,celEnergii,porownajMakro}=await import('./posilki.mjs')
  const starsza='2026-12-31',nowsza='2027-01-01'
  let k=kuchnia(null,{})
  const zapisz=(data,celMakro,celKcal)=>{
    for(const cel of [{celMakro},{celKcal}]){
      const q={data,wersja:k.wersja,...cel}
      k=kuchnia(k,q,data)
      assert.equal(kuchnia(k,q,data),k)
    }
  }
  zapisz(nowsza,[90,60,250],2200)
  zapisz(starsza,[80,50,180],2000)
  k=JSON.parse(JSON.stringify(k))
  assert.deepEqual(celMakro(k,nowsza),[90,60,250])
  assert.equal(celEnergii(k,nowsza),2200)
  const dni=[starsza,nowsza].map(data=>({data,wpisy:1,porcje:1,makro:[10,5,20]}))
  assert.deepEqual(porownajMakro(k,dni).cel,[170,110,430])
  zapisz(nowsza,null,null)
  zapisz(starsza,[70,40,130],1900)
  assert.equal(celMakro(k,nowsza),null)
  assert.equal(celEnergii(k,nowsza),null)
  assert.deepEqual(porownajMakro(k,dni).cel,[70,40,130])
  assert.equal(celEnergii(k,starsza),1900)
})
