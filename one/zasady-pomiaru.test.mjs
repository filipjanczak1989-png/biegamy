// Cztery zasady pomiaru (Dyrektor, 31.12.2026; ZASADY-POMIARU.md, Cloud II) w prawdziwych ścieżkach One. BEFORE 1.4.6: zostawał pierwszy zapis, a akcja liczyła oba.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {klub} from './klub.mjs'
import {odpowiedzi} from './wybor-pomiaru.mjs'
import {skrot} from './rekordy.mjs'

const T=Date.UTC(2026,5,7,6),ORG='bm'
async function osoba(t){
  const dir=mkdtempSync(join(tmpdir(),'pomiar-')),db=klub(join(dir,'klub.sqlite'))
  // Najpierw baza, potem katalog: Windows nie usunie otwartego pliku.
  t.after(()=>{db.zamknij();rmSync(dir,{recursive:true,force:true})})
  const p={kontekst:()=>({org:ORG,konto:'ania',rola:'zawodnik',rewizja:1}),odbiorcaOceny:()=>JSON.stringify(['piotr',0]),wykonaj(){
    const w=db.importy.odczyt(ORG,'ania'),h=new Map()
    for(const z of w){const k=z.dostawca+'/'+z.id;if(!h.has(k))h.set(k,{id:z.id,dostawca:z.dostawca,wersje:[]});h.get(k).wersje.push(z)}
    return {wersja:w.length,historia:[...h.values()],wpisy:[...h.values()].map(x=>x.wersje.at(-1)).filter(z=>z.aktywny)}
  }}
  const stan=()=>p.wykonaj()
  const zegarek=(id,metry,o={},decyzja=null)=>db.importy.zrodlo(p,'s','intervals',[{id,utc:T,strefa:'Europe/Warsaw',metry,czas:12600,ruch:12500,zrodlo:'sprzet',...o,...(decyzja?{decyzja:{wybor:decyzja,dziennik:stan().wersja}}:{})}])[0]
  const dane=(id,metry,o={})=>({id,utc:T+20000,strefa:'Europe/Warsaw',metry,czas:12590,ruch:12490,...o})
  return {db,p,stan,zegarek,dane,telefon:(id,metry,o,opcje)=>db.importy.telefon(p,'s',dane(id,metry,o),opcje),
    podpowiedz:(nowy,k)=>db.importy.podpowiedz(p,'s',nowy,k),liczby:()=>stan().wpisy.map(w=>[w.dostawca,w.metry,w.czas])}
}
const pyta=fn=>{try{fn()}catch(e){return e.kolizje}throw Error('Brak pytania')}

test('zegarek 42 195 m i telefon 42 192 m: w obu kolejnościach podpowiedź wskazuje zegarek, a wpis po wyborze jest jeden',async t=>{
  await t.test('najpierw zegarek',async t=>{
  const a=await osoba(t)
  a.zegarek('z',42195)
  const k=pyta(()=>a.telefon('t',42192))
  assert.deepEqual([a.podpowiedz({...a.dane('t',42192),dostawca:'telefon',zrodlo:'gps'},k).co,a.podpowiedz({...a.dane('t',42192),dostawca:'telefon',zrodlo:'gps'},k).powod],['duplikat','źródło'])
  })
  const b=await osoba(t)
  b.telefon('t',42192)
  const w=b.zegarek('z',42195)
  assert.equal(w.stan,'kolizja')
  assert.equal(b.podpowiedz({...b.dane('z',42195),utc:T,czas:12600,dostawca:'intervals',zrodlo:'sprzet'},w.kolizje).co,'nowy')
  assert.equal(b.zegarek('z',42195,{},'nowy').stan,'duplikat')
  assert.deepEqual(b.liczby(),[['telefon',42195,12600]],'ten sam wpis, liczby z zegarka')
  assert.deepEqual(b.stan().historia[0].wersje.map(z=>z.metry),[42192,42195,42195],'poprzednie liczby zostają w historii')
  assert.equal(b.stan().wpisy[0].pomiarZ.zrodlo,'sprzet')
  assert.equal(skrot([{metry:42195,setne:1260000,dzien:'2026-06-07',zrodlo:'trening'}]).dystanse.find(d=>d.dystans==='maraton').wyniki.length,1)
  assert.equal(skrot([{metry:42192,setne:1260000,dzien:'2026-06-07',zrodlo:'trening'}]).dystanse.find(d=>d.dystans==='maraton').wyniki.length,0,'bez tolerancji')
})
test('pełniejszy pomiar wygrywa z lepszym źródłem, a dłuższy z powodu skoku GPS nie wygrywa',async t=>{
  await t.test('rozładowany zegarek',async t=>{
  const a=await osoba(t)
  a.zegarek('z',35020,{czas:10500,ruch:10400})
  const n={...a.dane('t',42260),dostawca:'telefon',zrodlo:'gps'},k=pyta(()=>a.telefon('t',42260))
  assert.deepEqual([a.podpowiedz(n,k).co,a.podpowiedz(n,k).powod],['nowy','pełniejszy'])
  a.telefon('t',42260,{},{zamiast:true})
  assert.deepEqual(a.liczby(),[['intervals',42260,12590]])
  })
  const b=await osoba(t)
  b.telefon('t',45100)
  const w=b.zegarek('z',42240)
  assert.equal(b.podpowiedz({...b.dane('z',42240),utc:T,czas:12600,dostawca:'intervals',zrodlo:'sprzet'},w.kolizje).co,'nowy')
})
test('pomiaru nie przejmuje wpis z pliku FIT ani kilka wpisów naraz, a dłuższy nie zachodzi na inny bieg',async t=>{
  const a=await osoba(t)
  a.telefon('t1',10000,{czas:3000,ruch:3000});a.telefon('t2',9000,{utc:T+3100000,czas:3000,ruch:3000})
  const w=a.zegarek('z',19000,{czas:6200,ruch:6200})
  assert.equal(w.kolizje.length,2)
  assert.equal(a.podpowiedz({...a.dane('z',19000),dostawca:'intervals',zrodlo:'sprzet'},w.kolizje),null)
  assert.throws(()=>a.zegarek('z',19000,{czas:6200,ruch:6200},'nowy'),e=>e.kod===409)
  assert.equal(a.podpowiedz(a.dane('z',1),[{dostawca:'fit',wpis:'x'}]),null)
  assert.deepEqual(a.liczby(),[['telefon',10000,3000],['telefon',9000,3000]])
})
test('ekran: podpowiadany pomiar stoi pierwszy, oba dystanse widać, a osobny trening jest zawsze do wyboru',()=>{
  const o=odpowiedzi({metry:42195,czas:12600},{co:'nowy',powod:'źródło',metry:42192,czas:12590})
  assert.deepEqual(o.lista.map(x=>x[0]),['nowy','duplikat','osobny'])
  assert.match(o.zdanie,/42,192 km.*42,195 km.*Wybierasz Ty/)
  assert.deepEqual(odpowiedzi({metry:1,czas:1},{co:'duplikat',powod:null,metry:1,czas:1}).lista.map(x=>x[0]),['duplikat','nowy','osobny'])
  assert.deepEqual(odpowiedzi({metry:1,czas:1},null).lista.map(x=>x[0]),['duplikat','osobny'])
})
