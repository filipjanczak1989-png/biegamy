// Katalog z polskimi literami, tak jak u osoby, której nazwa w Windows ma „ł” albo „ż”. Ta próba ma sens przede wszystkim na Windows.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,symlinkSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {kopiuj,usun} from './usun.mjs'
test('usunięcie i kopia działają w folderze z polskimi literami, a brak pliku nie jest błędem',t=>{
  const d=mkdtempSync(join(tmpdir(),'usun-')),k=join(d,'Żółw Łukasza'),w=join(k,'głęboko','niżej');t.after(()=>usun(d))
  mkdirSync(w,{recursive:true});writeFileSync(join(w,'zażółć.txt'),'x');writeFileSync(join(k,'plik.db'),'y');writeFileSync(join(d,'obok.txt'),'z')
  kopiuj(k,join(d,'kopia ś'));assert.equal(readFileSync(join(d,'kopia ś','głęboko','niżej','zażółć.txt'),'utf8'),'x')
  usun(join(k,'plik.db'));assert.ok(!existsSync(join(k,'plik.db')))
  if(process.platform!=='win32')symlinkSync(join(d,'obok.txt'),join(k,'dowiązanie'))
  usun(k);usun(k);usun(join(d,'obok.txt','w-pliku'));assert.deepEqual(readdirSync(d).sort(),['kopia ś','obok.txt'],'dowiązanie znika samo, bez celu')
  usun(join(d,'kopia ś'));assert.ok(!existsSync(join(d,'kopia ś')))
})
test('zapis o powodzie: co robi tu zwykłe rmSync',t=>{
  const d=mkdtempSync(join(tmpdir(),'usun-')),p=join(d,'łódź.txt');t.after(()=>usun(d));writeFileSync(p,'x');rmSync(p,{force:true})
  t.diagnostic(process.platform+', Node '+process.versions.node+': rmSync z polską literą '+(existsSync(p)?'NIE USUNĘŁO pliku i nie zgłosiło błędu':'usunęło plik'))
})
