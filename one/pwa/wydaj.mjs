import {mkdirSync,copyFileSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pakiet} from './pakiet.mjs'
const cel=resolve(process.argv[2])
mkdirSync(cel)
const live=process.argv[3]==='--live'
const {wersja}=pakiet(join(cel,'www'),live)
for(const f of ['BiegaMy One.vbs','start.mjs','serwer.mjs'])copyFileSync(new URL(f,import.meta.url),join(cel,f))
if(live){
  const plik=join(cel,'start.mjs')
  writeFileSync(plik,readFileSync(plik,'utf8').replace('BiegaMy-One-Demo','BiegaMy-Czeslaw-Live'))
}
// Oryginalny PNG bez przeskalowania w kontenerze ikony Windows.
const png=readFileSync(join(cel,'www/icon-192.png'))
const ico=Buffer.from([0,0,1,0,1,0,192,192,0,0,1,0,32,0,0,0,0,0,22,0,0,0])
ico.writeUInt32LE(png.length,14)
writeFileSync(join(cel,'one.ico'),Buffer.concat([ico,png]))
console.log(wersja,cel)
