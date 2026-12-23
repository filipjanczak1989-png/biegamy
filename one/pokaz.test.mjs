import test from 'node:test'
import assert from 'node:assert/strict'
import {setImmediate as chwila} from 'node:timers/promises'
import {scenariusz,pokazScen,calyEkran} from './pokaz.mjs'
import {publiczne} from './glos.mjs'
test('Dwie trasy bez danych zawodników i bez obietnicy dostępności maszyn',()=>{
  const ids=['bieznia-01','bieznia-02','rower-01','rower-02','orbitrek-01']
  const pelna=scenariusz(false,ids)
  assert.equal(pelna.length,10)
  assert.equal(scenariusz(true,ids).length,6)
  assert.equal(scenariusz(true,[]).length,5)
  assert.equal(scenariusz(false,ids.slice(1)).some(w=>w.tytul==='Pięć stanowisk'),false)
  for(const w of pelna){
    assert.ok(publiczne.includes(w.tekst))
    assert.ok(w.tekst.length<=220)
    assert.equal(w.klasa,'promocja')
  }
})
test('Pauza, pominięcie, wznowienie i Stop odrzucają zaległe żądania',()=>{
  const nagrania=[],zegary=[],stany=[]
  const p=pokazScen((w,f)=>nagrania.push(f),()=>{},(s,w)=>stany.push([s,w?.tytul]),(f,ms)=>zegary.push({f,ms}),()=>{})
  p.start(scenariusz(true,[]))
  p.pauza()
  nagrania[0](true)
  p.nastepne()
  assert.deepEqual(stany.at(-1),['pauza','Pierwsza wizyta'])
  assert.equal(nagrania.length,1)
  p.pauza()
  zegary[0].f()
  assert.equal(nagrania.length,2)
  nagrania[1](false)
  assert.ok(zegary.at(-1).ms>=6000)
  zegary.at(-1).f()
  assert.deepEqual(stany.at(-1),['trwa','Smart Mirror'])
  p.stop()
  nagrania[2](true)
  for(const z of zegary.slice())z.f()
  assert.equal(nagrania.length,3)
  assert.equal(stany.at(-1)[0],'koniec')
})
test('Brak syntezy nie blokuje zakończenia i ponownego startu',()=>{
  let akt,stan
  const p=pokazScen(()=>{throw Error()},()=>{},s=>stan=s,f=>{akt=f},()=>{})
  for(const skrot of [true,false]){
    const lista=scenariusz(skrot,[])
    p.start(lista)
    for(const _ of lista){assert.equal(stan,'trwa');akt()}
    assert.equal(stan,'koniec')
  }
})
function przegladarka(odpowiedz,wlaczony=true){
  const dokument=Object.assign(new EventTarget(),{fullscreenEnabled:wlaczony,fullscreenElement:null,wyjscia:0,exitFullscreen(){
    dokument.wyjscia++
    return dokument.pokaz(null)
  }})
  dokument.pokaz=async e=>{dokument.fullscreenElement=e;dokument.dispatchEvent(new Event('fullscreenchange'))}
  const element={dataset:{},requestFullscreen:odpowiedz&&(()=>odpowiedz(()=>dokument.pokaz(element)))}
  const historia=[],zegary=[],koniec=new AbortController()
  let wyjscia=0
  const widok=calyEkran({element,dokument,sygnal:koniec.signal,zmiana:(...z)=>historia.push(z),poWyjsciu:()=>wyjscia++,
    timer:(f,ms)=>zegary.push({f,ms}),anuluj:nr=>{if(nr)zegary[nr-1].f=()=>{}}})
  return {dokument,element,widok,historia,zegary,koniec,wyjscia:()=>wyjscia}
}
test('Pełny ekran: pokaz wypełnia okno od razu, a zgoda przeglądarki przejmuje obraz',async()=>{
  const p=przegladarka(zgoda=>zgoda())
  p.widok.otworz()
  assert.deepEqual(p.historia[0],['okno',''])
  await chwila()
  assert.deepEqual(p.historia.at(-1),['pelny',''])
  assert.equal('widok' in p.element.dataset,false)
  assert.equal(p.zegary.length,1)
  p.zegary[0].f()
  assert.equal(p.historia.length,2)
  p.widok.zamknij()
  assert.equal(p.dokument.wyjscia,1)
  assert.equal(p.wyjscia(),0)
  p.widok.otworz()
  await chwila()
  await p.dokument.pokaz(null)
  assert.deepEqual([p.historia.at(-1)[0],p.wyjscia()],['strona',1])
})
test('Pełny ekran: cisza, odmowa i brak funkcji zostawiają pokaz na całym oknie z powodem',async()=>{
  const cisza=przegladarka(()=>new Promise(()=>{}))
  cisza.widok.otworz()
  cisza.widok.otworz()
  assert.equal(cisza.zegary.length,1)
  assert.equal(cisza.zegary[0].ms,2000)
  cisza.zegary[0].f()
  const odmowa=przegladarka(()=>Promise.reject(TypeError()))
  const wyjatek=przegladarka(()=>{throw Error()})
  const brak=przegladarka(null)
  const wylaczony=przegladarka(zgoda=>zgoda(),false)
  for(const p of [odmowa,wyjatek,brak,wylaczony])p.widok.otworz()
  await chwila()
  for(const [p,powod] of [[cisza,'cisza'],[odmowa,'odmowa'],[wyjatek,'odmowa'],[brak,'brak'],[wylaczony,'brak']]){
    assert.deepEqual(p.historia.at(-1),['okno',powod])
    assert.equal(p.element.dataset.widok,'okno')
    p.widok.zamknij()
    p.widok.zamknij()
    assert.deepEqual(p.historia.at(-1),['strona',''])
    assert.equal('widok' in p.element.dataset,false)
    assert.equal(p.dokument.wyjscia,0)
  }
})
test('Pełny ekran: spóźniona zgoda przejmuje otwarty pokaz, a po zamknięciu jest odsyłana',async()=>{
  let zgoda
  const p=przegladarka(z=>new Promise(ok=>{zgoda=()=>z().then(ok)}))
  p.widok.otworz()
  p.zegary[0].f()
  await zgoda()
  assert.deepEqual(p.historia.at(-1),['pelny',''])
  p.widok.zamknij()
  p.widok.otworz()
  p.widok.zamknij()
  await zgoda()
  await chwila()
  assert.equal(p.dokument.fullscreenElement,null)
  assert.equal(p.historia.at(-1)[0],'strona')
  assert.equal(p.wyjscia(),0)
  p.widok.otworz()
  p.koniec.abort()
  const ile=p.historia.length
  for(const z of p.zegary)z.f()
  assert.equal(p.historia.length,ile)
})
