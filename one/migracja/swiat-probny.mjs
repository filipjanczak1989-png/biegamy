import {cpSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {czytajPaczke,eksport} from './paczka.mjs'
import {OSOBY,staraBaza,uid} from './stara-probna.mjs'

// Wspólna scena testów: jedna stara baza na plik testów, paczki i kopie baz One w katalogu, który znika po testach.
export const TERAZ=Date.parse('2026-12-22T12:00:00Z'),MIN=60000,DOBA=86400000
export const ath=nazwa=>uid(OSOBY[nazwa])
export function scena(opcje={}){
  const dir=mkdtempSync(join(tmpdir(),'przejscie-')),pg=staraBaza({teraz:TERAZ,...opcje})
  let nr=0
  return {dir,pg,sciezka:nazwa=>join(dir,nazwa),
    eksportuj(ms=TERAZ){const katalog=join(dir,'paczka-'+(++nr));eksport({polaczenie:pg.polaczenie,katalog,zegar:()=>ms});return {katalog,paczka:czytajPaczke(katalog)}},
    kopia(zrodlo){const k=join(dir,'one-'+(++nr));cpSync(zrodlo,k,{recursive:true});return k},
    nowy(){return join(dir,'one-'+(++nr))},
    zamknij(){pg.zamknij();rmSync(dir,{recursive:true,force:true})}}
}
