import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const root=new URL('./',import.meta.url)
export function wymagajNode(wersja=process.versions.node){
  const cel=readFileSync(new URL('.node-version',root),'utf8').trim()
  if(wersja!==cel)throw Error('One wymaga Node.js '+cel+'. Wykryto '+wersja+'.')
}
export function zgodnoscThree(){
  const pakiet=JSON.parse(readFileSync(new URL('world/node_modules/three/package.json',root)))
  const licencja=readFileSync(new URL('world/node_modules/three/LICENSE',root))
  if(pakiet.version!=='0.180.0'||pakiet.license!=='MIT'||
     createHash('sha256').update(licencja).digest('hex')!=='bfe119ea4fd413f5f7ca3fcd63adb0c4a073ed39daa2fe7d3e6b769e21272601'){
    throw Error('Sprawdź wersję i licencję Three.js.')
  }
}
