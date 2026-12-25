// Bramka uprawnień: każde polecenie serwera ma sprawdzoną rolę. Nowe polecenie bez wpisu, z wpisem niezgodnym z tym, co robi serwer,
// albo otwarte dla kolejnej roli zatrzymuje tę próbę. Uzupełnia bramkę izolacji (izolacja-polecen.test.mjs): tamta pilnuje wycieku
// danych przy odczycie, ta także poleceń, które zapisują.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {swiat} from './convergence/swiat-fit.mjs'
import {bezSesji,macierz,porownaj} from './convergence/macierz-rol.mjs'

const REJESTR=()=>JSON.parse(readFileSync(new URL('convergence/uprawnienia-rejestr.json',import.meta.url),'utf8')).role
// Polecenia, które najpierw sprawdzają treść żądania, a dopiero potem rolę. Dług, liczbę wolno tylko zmniejszać.
const LIMIT_NIEUSTALONYCH=64

test('uprawnienia: każde polecenie ma sprawdzone role, a serwer przepuszcza dokładnie te, które są w rejestrze',{timeout:240000},async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',dziala:()=>true}})
  assert.deepEqual(await bezSesji(x),['one:czyKod'],'bez sesji odpowiada tylko pytanie o kod próby')
  assert.deepEqual(porownaj(await macierz(x),REJESTR(),LIMIT_NIEUSTALONYCH),[],
    'Zmieniły się role poleceń. Jeśli to zamierzone, popraw one/convergence/uprawnienia-rejestr.json: litera na rolę (zawodnik, trener, właściciel), T korzysta, - odmowa, ? nie widać roli przed treścią.')
})

test('uprawnienia, samokontrola: bramka łapie polecenie bez wpisu, otwarte dla nowej roli, nieaktualny wpis, martwy wpis i rosnący dług',()=>{
  const r=REJESTR()
  assert.deepEqual(porownaj(r,r,LIMIT_NIEUSTALONYCH),[])
  const zmien=(o,limit=LIMIT_NIEUSTALONYCH)=>porownaj({...r,...o},r,limit).join()
  assert.match(zmien({'one:noweTajne':'TTT'}),/bez sprawdzonych ról: one:noweTajne \(zmierzono „TTT”\)/)
  assert.match(zmien({'one:zapiszBol':'??-'}),/otworzyło się dla roli trener: one:zapiszBol/)
  assert.match(zmien({'one:panelTrenera':'-T?'}),/otworzyło się dla roli wlasciciel: one:panelTrenera/)
  assert.match(zmien({'one:panelTrenera':'---'}),/rola trener ma mniej: one:panelTrenera/)
  const bez=structuredClone(r);delete bez['one:panelTrenera']
  assert.match(porownaj(bez,r,LIMIT_NIEUSTALONYCH).join(),/którego nie ma: one:panelTrenera/)
  assert.match(zmien({},LIMIT_NIEUSTALONYCH-1),/limit to 63/)
})
