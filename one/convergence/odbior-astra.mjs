import test from 'node:test'
import assert from 'node:assert/strict'
import {przegladarka} from './chrome-astra.mjs'
import {swiat} from './swiat-fit.mjs'
import {dane} from '../dane.mjs'

test('A25 A30 A26 • Chrome, zakres danych, powrót do profilu i archiwum',{timeout:100000},async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',wzorzec:dane}})
  const {s}=x
  const wl=await x.wejdz('ewa','wlasciciel')
  await s.termin(wl,[],{nazwa:'Poranny trening',za:1})
  x.czas(Date.parse('2026-12-26T17:00:00Z'))
  const id=await x.wejdz('ania')
  assert.equal(await x.st('importuj',{},id),403)
  assert.deepEqual((await x.dziennik(id)).wpisy,[])
  const {js,czekaj,otworz,foto}=await przegladarka(t,s)
  await otworz(id)
  assert.equal(await js("document.documentElement.hasAttribute('data-beta')&&!/Dane testowe|Panel testowy/.test(document.body.innerText)"),true)
  await js("[...document.querySelectorAll('button')].find(x=>x.textContent==='Profil').click()")
  await czekaj("[...document.querySelectorAll('label')].some(l=>l.textContent.includes('Moja nazwa'))")
  await js(`window.pole=[...document.querySelectorAll('label')].find(l=>l.textContent.includes('Moja nazwa')).querySelector('input')
    pole.value='Niezapisana próba'
    window.zaslon=x=>{Object.defineProperty(document,'hidden',{value:x,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}
    zaslon(true)`)
  const widac="getComputedStyle(document.querySelector('main')).visibility==='visible'"
  assert.equal(await js(widac),false)
  await js('zaslon(false)')
  await czekaj(widac)
  assert.equal(await js("pole.isConnected&&pole.value"),'Niezapisana próba')
  assert.equal(await js("document.querySelector('header select').clientWidth>=330"),true)
  await foto('profil')
  await js('zaslon(true)')
  await s.ok('wyjdz',{},id)
  await js('zaslon(false)')
  await czekaj('!pole.isConnected')
  assert.equal(await x.st('wlasne',{},id),401)
  await otworz(await x.wejdz('ewa','wlasciciel'))
  await czekaj("document.body.innerText.includes('Archiwum terminów (1)')")
  await js("[...document.querySelectorAll('summary')].find(x=>x.textContent.includes('Archiwum terminów')).click()")
  await czekaj("document.body.innerText.includes('Termin minął')")
  await js("document.querySelector('details[open]').scrollIntoView()")
  await foto('archiwum')
})
