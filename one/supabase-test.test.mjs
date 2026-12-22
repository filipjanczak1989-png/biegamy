import test from 'node:test'
import assert from 'node:assert/strict'
import {klient,ZAKAZANE} from './supabase-test/klient.mjs'
import {LOGOWANIE,porownaj,przygotuj} from './supabase-test/ustawienia.mjs'
import {odbior} from './supabase-test/odbior.mjs'
import {jestPostgres} from './supabase-test/postgres.mjs'
import {supabaseProbny} from './supabase-test/probny.mjs'

const kod=k=>e=>e.kod===k,STRONA='https://test.one.biegamy.run',pomin=jestPostgres?false:'brak Postgresa na tym komputerze'
async function projekt(t,o={}){
  const czas={skok:0},zegar=()=>Date.now()+czas.skok,p=await supabaseProbny({zegar,...o})
  t.after(()=>p.zamknij())
  // Oczekiwanie przesuwa zegar atrapy zamiast czekać naprawdę.
  return {p,zegar,czekaj:async ms=>{czas.skok+=ms},k:klient({zeton:p.zeton,projekt:p.ref,zarzad:p.adres,strona:p.adres})}
}

test('narzędzie odmawia projektom, których nie wolno mu dotknąć, zanim cokolwiek wyśle',()=>{
  const pobierz=()=>{throw Error('sieć')}
  for(const projekt of Object.keys(ZAKAZANE))assert.throws(()=>klient({zeton:'x'.repeat(40),projekt,pobierz}),e=>e.kod===403&&/Odmowa/.test(e.message))
  for(const projekt of ['','AFQOJGKAVEYKXBLTXZWM','abc','abcdefghijklmnopqrst/../afqojgkaveykxbltxzwm',undefined])assert.throws(()=>klient({zeton:'x'.repeat(40),projekt,pobierz}),kod(400),String(projekt))
  assert.throws(()=>klient({zeton:'',projekt:'abcdefghijklmnopqrst'}),kod(400))
})

test('przygotowanie pustego projektu: ustawienia, zamknięta baza, powtórka bez skutków',{skip:pomin},async t=>{
  const {p,k,czekaj}=await projekt(t),opis=[]
  assert.ok((await porownaj(k,STRONA)).some(r=>r.pole==='disable_signup'))
  const w=await przygotuj(k,{strona:STRONA,czekaj,pisz:x=>opis.push(x)})
  assert.deepEqual(w,{wydawca:p.adres+'/auth/v1',klucz:p.publiczny,sprawdzanie:'wydawca',strona:STRONA})
  assert.deepEqual([p.ustawienia.disable_signup,p.ustawienia.site_url,p.ustawienia.password_min_length],[true,STRONA,LOGOWANIE.password_min_length])
  assert.ok(![...opis,JSON.stringify(w)].some(x=>x.includes(p.tajny)||x.includes(p.zeton)),'tajemnice nie wychodzą')
  await przygotuj(k,{strona:STRONA,czekaj})
  assert.deepEqual(await porownaj(k,STRONA),[])
  p.ustawienia.disable_signup=false
  assert.deepEqual(await porownaj(k,STRONA),[{pole:'disable_signup',ma:true,jest:false}],'ręczna zmiana w panelu wychodzi na jaw')
})

test('projekt z danymi, z prawdziwymi kontami albo o innej nazwie zostaje nietknięty',{skip:pomin},async t=>{
  for(const [opis,o,re] of [['tabela',{przygotujBaze:'create table public.athletes (id uuid);'},/są tabele/],['konto',{przygotujBaze:"insert into auth.users values (gen_random_uuid(),'ktos@gmail.com');"},/konta spoza domeny/],
    ['nazwa',{nazwa:'BiegaMy'},/nie wygląda/]]){
    const {p,k,czekaj}=await projekt(t,o)
    await assert.rejects(przygotuj(k,{strona:STRONA,czekaj}),e=>re.test(e.message),opis)
    assert.equal(p.ustawienia.disable_signup,false,opis+': ustawienia bez zmian')
    assert.equal(p.baza.zapytaj("select has_schema_privilege('anon','public','usage') as x")[0].x,true,opis+': baza bez zmian')
  }
})

test('odbiór przechodzi na poprawnym projekcie i wykrywa projekt otwarty',{skip:pomin},async t=>{
  for(const algorytm of ['ES256','HS256']){
    const {p,k,zegar,czekaj}=await projekt(t,{algorytm})
    await przygotuj(k,{strona:STRONA,czekaj})
    const w=await odbior(k,{strona:STRONA,tryb:'proba',zegar,czekaj})
    assert.deepEqual(w.kroki.filter(x=>x.wynik!=='zaliczony'),[],algorytm)
    assert.ok(w.ok&&w.wszystkie>=17)
    assert.ok(!JSON.stringify(w).includes(p.tajny)&&!JSON.stringify(w).includes(p.publiczny))
    assert.equal(p.auth.konta().length,0)
    if(algorytm==='HS256')continue
    p.ustawienia.disable_signup=false
    assert.deepEqual((await odbior(k,{strona:STRONA,tryb:'proba',zegar,czekaj})).kroki.filter(x=>x.wynik!=='zaliczony').map(x=>x.nazwa),['Projekt: ustawienia logowania takie, jak zapisane w repozytorium'])
  }
})
