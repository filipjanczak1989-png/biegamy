import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {czytnikObrazow} from './heritage/paczka-obrazow.mjs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {jestPostgres} from './supabase-test/postgres.mjs'
import {ath,scena,TERAZ} from './migracja/swiat-probny.mjs'
import {wczytaj} from './migracja/wczytaj.mjs'
import {plikiW} from './hosting/kopie.mjs'
import {rozlicz} from './migracja/rozliczenie.mjs'
import {przeniesObrazy} from './heritage/import-obrazow.mjs'

test('Dawne zdjęcia i awatary • prawdziwa paczka, ponowienie, granica autora, wycofanie',{skip:!jestPostgres&&'wymagany PostgreSQL'},async t=>{
  const s=scena()
  t.after(()=>s.zamknij())
  const {paczka}=s.eksportuj(),katalog=s.nowy(),wlasciciel=ath('trener')
  const zdj=paczka.dane.wpisy.find(x=>x.zdjecie_sciezka)
  assert.equal(zdj.athlete_id,wlasciciel)
  const obraz=readFileSync(new URL('./widoki/konta.jpg',import.meta.url))
  const folder=join(s.nowy(),'obrazy')
  mkdirSync(folder,{recursive:true})
  const sha256=createHash('sha256').update(obraz).digest('hex')
  const zdjecie={org:'biegamy',autor:wlasciciel,magazyn:'wpisy-zdjecia',sciezka:zdj.zdjecie_sciezka,sha256}
  const avatar={...zdjecie,magazyn:'biegamy-assets',sciezka:'avatars/'+wlasciciel+'.jpg'}
  const odczytajMedia=czytnikObrazow(folder,[zdjecie,avatar])
  assert.throws(()=>czytnikObrazow(folder,[avatar,avatar]),/Niejednoznaczny/)
  assert.equal(await odczytajMedia({...avatar,org:'inne'}),null)
  assert.equal(await odczytajMedia({...zdjecie,autor:ath('ala')}),null)
  writeFileSync(join(folder,sha256),'x')
  await assert.rejects(odczytajMedia(avatar),/Niezgodny/)
  writeFileSync(join(folder,sha256),obraz)
  const wczytanie=()=>wczytaj({paczka,katalog,wlasciciel,zegar:()=>TERAZ,odczytajMedia})
  const r=await wczytanie()
  assert.deepEqual(r.uwagi.obrazy,{zdjecia:1,awatary:1,brakZdjecia:0,pominiete:0,wycofane:0})
  assert.equal(rozlicz({paczka,katalog}).ok,true)
  const db=new DatabaseSync(plikiW(katalog).heritage)
  t.after(()=>db.close())
  const stan=()=>db.prepare('SELECT id,wpis,autor,stan,length(mini) n FROM hv_media ORDER BY wpis').all()
  const przed=stan(),konto=przed[0].autor
  assert.ok(przed.every(w=>w.n>0&&w.autor===konto))
  assert.equal(przed.find(w=>w.wpis===zdj.id).stan,'zatwierdzone')
  assert.equal(przed.find(w=>w.wpis==='awatar:'+konto).stan,'oczekuje')
  await wczytanie()
  assert.deepEqual(stan(),przed)
  const opcje={db,org:'biegamy',konta:new Map([[wlasciciel,konto]]),teraz:TERAZ,odczytaj:()=>assert.fail('Odczyt cudzej ścieżki')}
  const wynik=await przeniesObrazy({...opcje,wpisy:[{...zdj,zdjecie_sciezka:'../inne.jpg'}]})
  assert.equal(wynik.wycofane,1)
  assert.equal(wynik.pominiete,1)
  await wczytanie()
  assert.equal(stan().find(w=>w.wpis===zdj.id).n,null)
})
