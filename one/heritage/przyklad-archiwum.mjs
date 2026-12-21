import {wyzwania} from '../odznaki.mjs'
import {archiwum} from './przeniesienie.mjs'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

export function przyklad(){
  const konta=['a','b'].map(org=>({org,uid:'u',athlete:'z',proba:true}))
  const zdarzenia=konta.flatMap(k=>{
    const wpis=(rodzaj,nr,d,autor='z')=>({...k,rodzaj,id:rodzaj+nr,autor,widocznosc:rodzaj==='tablica'?'grupa':'prywatny',
      dane:{klucz:'x',nr,czas:Date.UTC(2026,0,nr),...d}})
    const post=(n,stan,autor)=>wpis('tablica',n,{stan,zasieg:'grupa'},autor)
    const medal=(n,status)=>wpis('próba',n,{id:'pierwszy_krok',status,zrodlo:'import',wersja:n},'system')
    return [post(1,'publikacja'),post(2,'reakcja','druga'),post(3,'wsparcie','druga'),post(4,'wycofanie'),
      medal(1,'przyznana'),medal(2,'unieważniona'),
      wpis('wyzwanie',1,{...wyzwania[0],klucz:wyzwania[0].id}),
      wpis('world',1,{stan:'archiwum',zrodlo:'gra',zaliczono:false})]
  })
  return {konta,zdarzenia}
}
export const zgodnosc={brak:[],inne:[],nadmiar:[]}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const z=przyklad(),dir=mkdtempSync(join(tmpdir(),'heritage-beta-'))
  const a=archiwum(join(dir,'cel.db'))
  try{
    assert.equal(a.przenies('beta',z),16)
    assert.equal(a.przenies('beta',z),0)
    await a.kopia(join(dir,'przed.db'))
    a.schemat(2)
    assert.deepEqual(a.porownaj(z),zgodnosc)
    console.log(dir,a.porownaj(z))
    a.schemat(1)
    assert.deepEqual(a.porownaj(z),zgodnosc)
    assert.equal(a.cofnij('beta'),16)
    console.log('Po wycofaniu',a.porownaj(z).brak.length)
    const b=archiwum(join(dir,'przed.db'))
    try{
      await b.kopia(join(dir,'odtworzona.db'))
    }finally{b.zamknij()}
    const c=archiwum(join(dir,'odtworzona.db'))
    try{assert.deepEqual(c.porownaj(z),zgodnosc)}finally{c.zamknij()}
  }finally{a.zamknij()}
}
