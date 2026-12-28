import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const {dzis,dodaj,dzienTygodnia,poniedzialek,chwila}=await import(pathToFileURL(resolve('one/zywe/zycie.mjs')))
const cases=[
 ['2028-02-28','2028-02-29'],['2028-02-29','2028-03-01'],
 ['2026-12-31','2027-01-01'],['2027-01-31','2027-02-01'],
 ['2026-03-29','2026-03-30',23],['2026-10-25','2026-10-26',25]]
for(let n=0;n<7;n++){
 const d='2027-01-'+String(4+n).padStart(2,'0')
 assert.equal(dzienTygodnia(d),n)
 assert.equal(poniedzialek(d),'2027-01-04')
}
for(const [a,b,h=24] of cases){
 assert.equal(dodaj(a,1),b)
 const start=chwila(a,'23:57'),finish=start+360000
 assert.equal(dzis(start),a)
 assert.equal(dzis(finish),b)
 assert.equal(chwila(b,'00:00')-chwila(a,'00:00'),h*3600000)
}
console.log('Zegar kontrolowany 13/13',Intl.DateTimeFormat().resolvedOptions())
