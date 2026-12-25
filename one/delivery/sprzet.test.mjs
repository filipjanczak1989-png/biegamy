import test from 'node:test'
import assert from 'node:assert/strict'
import {kanaly,wejscie,proba,recepcja} from './sygnal.mjs'
test('Recepcja cyfrowa · brak samoczynnego wznowienia',()=>{
  const ok={operator:true,polaczenie:true,wolnaStrefa:true}
  for(const blad of [{operator:false},{wolnaStrefa:false},{polaczenie:false},{akcja:'stop'},{akcja:'silnik'}]){
    const krok=recepcja()
    assert.equal(krok({...ok,akcja:'powitaj'}),'blokada')
    krok({...ok,akcja:'reset'})
    assert.equal(krok({...ok,akcja:'powitaj'}),'gest cyfrowy')
    assert.equal(krok({...ok,akcja:'koniec',...blad}),'blokada')
    assert.equal(krok({...ok,akcja:'powitaj'}),'blokada')
  }
})
import {sprawdz,wspolneFolder,wspolneSha} from './rc2.mjs'
import {fileURLToPath} from 'node:url'

test('Symulowane kanały · granica 500 ms, stare próbki, jednostki i zatrzymanie',()=>{
  assert.equal(proba().length,5)
  assert.ok(proba().every(t=>t.endsWith('poprawne')))
  for(const [id,[,jednostka,v]] of Object.entries(kanaly)){
    const krok=wejscie(id)
    const ramka={id,v,t:0,osoby:1}
    assert.equal(krok('probka',0,ramka).jednostka,jednostka)
    assert.equal(krok('tik',500).wartosc,v)
    assert.equal(krok('tik',501).wartosc,null)
    krok('probka',502,ramka)
    assert.equal(krok('wznow',503).stan,'pauza')
    for(const zle of [{v:null},{v:Infinity},{v:-1},{id:'obcy'},...(id==='kinect'?[{osoby:2},{osoby:0}]:[])]){
      krok('probka',510,{...ramka,t:510,...zle})
      assert.equal(krok('wznow',510).wartosc,null)
    }
    krok('stop',511)
    assert.equal(krok('probka',512,{...ramka,t:512}).stan,'stop')
  }
})

test('Przypięty Next · ruch, zajęcia grupowe, oddech i odrzucenie niewiarygodnego obrazu',{skip:process.env.BM_STUDIO!=='1'},async()=>{
  const dir=new URL('../../../'+wspolneFolder+'/',import.meta.url)
  await sprawdz(fileURLToPath(dir),wspolneSha)
  const {plan,sesja,oddech}=await import(new URL('one/next-lokalny/czeslaw-next/body/sesja.mjs',dir))
  assert.deepEqual(plan({program:'mobilnosc'}).map(e=>e.id),['wykrokRotacja','mostek'])
  assert.throws(()=>plan({kamera:true,grupa:true,program:'mobilnosc'}))
  let t=0
  const zegar=()=>t
  const grupa=sesja({grupa:true,zestaw:['przysiad'],sekundy:20},zegar)
  t=5000
  assert.equal(grupa.krok().faza,'praca')
  grupa.krok('pauza')
  t+=30000
  assert.equal(grupa.krok('wznow').wartosc,0)
  t+=20000
  assert.equal(grupa.krok().faza,'koniec')
  assert.equal(grupa.raport()[0].zrodlo,'zegar grupy')
  const kamera=sesja({kamera:true,zestaw:['przysiad']},zegar)
  t+=5000
  kamera.krok()
  const osoba={score:1,keypoints:Array(17).fill({x:1,y:1,score:0})}
  for(const [osoby,wiek] of [[[],0],[[osoba,osoba],0],[[osoba],251],[[osoba],0]]){
    t+=100
    assert.equal(kamera.krok('obraz',osoby,wiek).wartosc,0)
  }
  assert.equal(kamera.krok('stop').wykonane,0)
  const relaks=oddech('spokojny',zegar)
  relaks.start()
  t+=4000
  assert.equal(relaks.krok().faza,'Wydech')
  relaks.stop()
  t+=50000
  assert.equal(relaks.krok().stan,'stop')
})
