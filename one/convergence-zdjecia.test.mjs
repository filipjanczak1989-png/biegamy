import test from 'node:test'
import assert from 'node:assert/strict'
import {zmniejsz,granice} from './heritage/aparat.mjs'
import {srodowisko} from './convergence/srodowisko.mjs'
function urzadzenie(szerokosc,wysokosc,waga=()=>1000,typ='image/jpeg'){
  const proby=[]
  let otwarte=0
  const plotno=()=>{
    const c={getContext:()=>({fillRect(){proby.push([c.width,c.height,'tło',this.fillStyle])},drawImage(){proby.push([c.width,c.height,'zdjęcie'])}}),
      toDataURL:(t,jakosc)=>{
        assert.deepEqual([t,jakosc],['image/jpeg',.8])
        return 'data:'+typ+';base64,'+'A'.repeat(waga(c.width,c.height))
      }}
    return c
  }
  return {proby,otwarte:()=>otwarte,zmniejsz:plik=>zmniejsz(plik,async()=>{otwarte++;return {naturalWidth:szerokosc,naturalHeight:wysokosc}},plotno)}
}
const plik=(size=5e6,type='image/jpeg')=>({size,type})
const powod=tekst=>e=>e.powod?.includes(tekst)
test('Zdjęcie z telefonu maleje do 1920 px, a małe nie jest powiększane',async()=>{
  for(const [w,h,sw,sh] of [[4000,3000,1920,1440],[3000,4000,1440,1920],[8160,6120,1920,1440],[12000,2500,1920,400],[800,600,800,600],[20000,3,1920,1]]){
    const u=urzadzenie(w,h),{jpeg,...rozmiar}=await u.zmniejsz(plik())
    assert.deepEqual(rozmiar,{szerokosc:sw,wysokosc:sh})
    assert.ok(jpeg.startsWith('data:image/jpeg;base64,'))
    assert.deepEqual(u.proby.map(p=>p[2]),['tło','zdjęcie'])
  }
})
test('Za ciężki wynik zmniejsza bok, nigdy jakość, i mieści się w zapasie pod limitem serwera',async()=>{
  const u=urzadzenie(4000,3000,(w,h)=>w*h*.6)
  const {jpeg,szerokosc}=await u.zmniejsz(plik())
  assert.ok(szerokosc<1920&&szerokosc>300)
  assert.ok(jpeg.length*.75<=granice.wynik&&granice.wynik*1.2<1048576)
  await assert.rejects(urzadzenie(4000,3000,()=>2e6).zmniejsz(plik()),powod('Nie udało się zmniejszyć'))
  await assert.rejects(urzadzenie(4000,3000,()=>1000,'image/png').zmniejsz(plik()),powod('Nie udało się zmniejszyć'))
})
test('Za duży plik nie jest czytany, za dużo pikseli nie jest rysowane, a obcy format ma zrozumiały powód',async()=>{
  const ciezki=urzadzenie(4000,3000)
  await assert.rejects(ciezki.zmniejsz(plik(granice.plik+1)),powod('40 MB'))
  assert.equal(ciezki.otwarte(),0)
  const wielki=urzadzenie(12000,9000)
  await assert.rejects(wielki.zmniejsz(plik()),powod('65 mln pikseli'))
  assert.deepEqual(wielki.proby,[])
  for(const [size,type] of [[0,'image/jpeg'],[100,'text/plain'],[100,''],[100,'image/svg+xml']]){
    const u=urzadzenie(10,10)
    await assert.rejects(u.zmniejsz(plik(size,type)),powod('Wybierz plik JPEG do 1 MiB.'))
    assert.equal(u.otwarte(),0,type)
  }
  await assert.rejects(zmniejsz(plik(),async()=>{throw Error('uszkodzony')}),powod('Wybierz plik JPEG do 1 MiB.'))
  await assert.rejects(urzadzenie(0,0).zmniejsz(plik()),powod('Wybierz plik JPEG do 1 MiB.'))
})
test('Przeglądarka dostaje moduł zmniejszania, a limit serwera na zdjęcie się nie zmienił',async t=>{
  const s=srodowisko(t)
  await s.start()
  const r=await fetch(s.adres()+'/heritage/aparat.mjs')
  assert.equal(r.status,200)
  assert.match(r.headers.get('content-type'),/javascript/)
  const duze=await fetch(s.adres()+'/v1/foto',{method:'POST',headers:{origin:s.adres(),'content-type':'application/json'},body:'A'.repeat(1400001)})
  assert.equal(duze.status,413)
})
