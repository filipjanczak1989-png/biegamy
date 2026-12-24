//   DRZEWO=<drzewo codex/biegamy-rc3-zlozenie> ILE=120 node --test wybor-biegu-losowo.test.mjs
// Losowe dni: plany, biegi, przypisania, zmiany planu, zgody, trenera, wycofania i restarty. Niezmienniki po każdym kroku.
import test from 'node:test'
import assert from 'node:assert/strict'
const D=process.env.DRZEWO,ILE=+(process.env.ILE??25)
const {swiat}=await import(D+'/one/convergence/swiat-fit.mjs')
let ziarno=+(process.env.ZIARNO??20261224);const los=n=>{ziarno=(ziarno*48271)%2147483647;return ziarno%n},jeden=l=>l[los(l.length)]
for(let nr=0;nr<ILE;nr++)test('dzień losowy '+nr,async t=>{
  const x=await swiat(t),s=x.s,slad=[]
  try{
    let trener='piotr',tr=await x.wejdz('piotr','trener'),a=await x.wejdz('ania'),stare=null
    const st=(typ,q,id)=>s.post(typ,q,id),dni=['2026-12-14','2026-12-15']
    const plan=async()=>(await s.ok('historiaSerii',{},a)).biegi
    const zlec=async(id=null,p={})=>{const b=await plan();const r=await st('zlecBieg',{cel:'ania',id,wersja:b.wersja,data:jeden(dni),metry:jeden([5000,8000,10000]),typ:jeden(['Spokojny bieg','Interwały','Tempo']),opis:'j'+los(99),...p},tr);slad.push(['zlec',id,r.s]);return r}
    for(let i=0;i<3+los(2);i++)await zlec()
    let godz=0,zgoda=true
    const wpis=async()=>{const m=await x.dziennik(a),r=await st('zapiszReczny',{utc:Date.parse(jeden(dni)+'T00:00Z')+(6+(godz++))*3600000,metry:jeden([4000,5000,8000,10000]),czas:1500+los(900),wersja:m.wersja,potwierdzam:true},a);slad.push(['wpis',r.s])}
    for(let i=0;i<3;i++)await wpis()
    let wybory=new Map()   // id biegu -> {plan, wersja} | null
    const suma=async()=>(await x.dziennik(a)).wpisy.reduce((q,w)=>q+w.metry,0)
    const kroki=async()=>{
      const h=await s.ok('historiaSerii',{},a),op=los(12),przed=await suma()
      if(op<5&&h.wybory?.length){
        const w=jeden(h.wybory),cel=los(4)?(w.plany.length?jeden(w.plany):null):null
        const r=await st('koryguj',{operacja:'przypisz',dostawca:w.dostawca,id:w.id,wersja:w.wersja,plan:cel,stan:w.stan},a);slad.push(['wybierz',w.id.slice(0,6),cel,r.s])
        assert.equal(r.s,200,JSON.stringify(slad.slice(-4)));wybory.set(w.id,cel===null?null:{plan:cel,wersja:h.biegi.plan.find(b=>b.id===cel).wersja});stare={w,cel}
        assert.equal(await suma(),przed,'kilometry po wyborze')
      }else if(op===5&&stare){const r=await st('koryguj',{operacja:'przypisz',dostawca:stare.w.dostawca,id:stare.w.id,wersja:stare.w.wersja,plan:stare.cel,stan:stare.w.stan},a);slad.push(['stara karta',r.s]);assert.ok([200,409].includes(r.s))
        if(r.s===200)assert.deepEqual((await s.ok('historiaSerii',{},a)).wybory?.find(w=>w.id===stare.w.id)?.wersja,stare.w.wersja,'stara karta zapisuje tylko bez zmian')}
      else if(op===6){const b=jeden((h.biegi?.plan??[]).filter(b=>!b.dawny));if(b)await zlec(b.id,{data:b.data,metry:b.metry+(los(2)?1000:0)})}
      else if(op===7){const m=await x.dziennik(a),w=jeden(m.wpisy);if(w){const r=await st('koryguj',{operacja:'wycofaj',dostawca:w.dostawca,id:w.id,wersja:m.wersja},a);slad.push(['wycofaj',r.s]);assert.equal(r.s,200)}}
      else if(op===8){const m=await x.dziennik(a),u=m.historia.filter(w=>!w.wersje.at(-1).aktywny);if(u.length){const w=jeden(u),r=await st('koryguj',{operacja:'przywroc',dostawca:w.dostawca,id:w.id,wersja:m.wersja},a);slad.push(['przywróć',r.s]);if(r.s===200){const moj=wybory.get(w.id);if(moj&&m.wpisy.some(q=>{const i=wybory.get(q.id);return i&&q.przypisanie&&JSON.stringify(q.przypisanie)===JSON.stringify(w.wersje.at(-1).przypisanie)}))wybory.set(w.id,null)}}}
      else if(op===9){const z={org:'bm',odbiorca:trener,zakresy:['plan']};if(zgoda)x.g.cofnijZgody('ania',z);zgoda=!zgoda||los(3)>0;if(zgoda)x.g.udzielZgody('ania',{...z,tekst:'proba-zgody'});slad.push(['zgoda',zgoda]);wybory=new Map([...wybory].map(([k,v])=>[k,v&&{...v,nieaktualne:true}]));a=await x.wejdz('ania');tr=await x.wejdz(trener,'trener')}
      else if(op===10){await x.restart();a=await x.wejdz('ania');tr=await x.wejdz(trener,'trener');slad.push(['restart'])}
      else await wpis()
    }
    const sprawdz=async()=>{
      const h=await s.ok('historiaSerii',{},a),m=await x.dziennik(a),opis=JSON.stringify(slad.slice(-8))
      const aktywne=new Set(m.wpisy.map(w=>w.id)),r=h.realizacja??[]
      const wyk=r.filter(b=>b.wykonanie).map(b=>b.wykonanie.id)
      assert.equal(new Set(wyk).size,wyk.length,'jeden bieg przy dwóch jednostkach '+opis)
      assert.ok(wyk.every(id=>aktywne.has(id)),'wycofany bieg nadal wykonuje plan '+opis)
      for(const b of r)if(b.wykonanie)assert.equal(m.wpisy.find(w=>w.id===b.wykonanie.id).metry,b.wykonanie.metry,opis)
      for(const [id,w] of wybory){
        if(!aktywne.has(id)||!h.realizacja)continue
        const gdzie=r.find(b=>b.wykonanie?.id===id)?.id??null
        if(w===null)assert.equal(gdzie,null,'„bez przypisania” wykonuje plan '+opis)
        else{const b=h.biegi.plan.find(q=>q.id===w.plan&&!q.dawny),wazny=!w.nieaktualne&&b&&b.wersja===w.wersja&&b.data===new Date(m.wpisy.find(q=>q.id===id).utc).toISOString().slice(0,10)
          assert.equal(gdzie,wazny?w.plan:null,'wybór '+JSON.stringify(w)+' '+opis)}
      }
      const sp=await st('heritage',{typ:'sport'},a);assert.equal(sp.s,200,'społeczność '+opis);assert.equal(sp.j.biegi.reduce((q,w)=>q+w.metry,0),m.wpisy.reduce((q,w)=>q+w.metry,0),'kilometry w społeczności '+opis)
      const tv=await st('historiaSerii',{cel:'ania'},tr);if(tv.s===200&&h.realizacja){assert.deepEqual(tv.j.realizacja?.map(b=>[b.id,b.wykonanie?.id??null]),r.map(b=>[b.id,b.wykonanie?.id??null]),'trener widzi co innego '+opis);assert.equal(tv.j.wybory,undefined)}
      const rb=await st('raportBiegu',{cel:'ania'},tr);if(rb.s===200)for(const w of rb.j.historia)for(const z of w.wersje)if(z.przypisanie&&wybory.get(w.id)?.nieaktualne)assert.fail('trener widzi wybór z poprzedniego okresu '+opis)
    }
    await sprawdz()
    for(let i=0;i<14;i++){await kroki();await sprawdz()}
  }finally{await s.stop()}
})
