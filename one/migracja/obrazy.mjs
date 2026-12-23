import {createHash} from 'node:crypto'
import {closeSync,constants,existsSync,fstatSync,mkdirSync,openSync,readFileSync,readSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {czytnikObrazow} from '../heritage/paczka-obrazow.mjs'
import {przeklad} from './przeklad.mjs'

// Zdjęcia przy wpisach i awatary leżą poza bazą, więc nie ma ich w paczce. Pliki pobiera człowiek, a to narzędzie wybiera z nich tylko te,
// które należą do osób z paczki i wolno je pokazać. Bierze treść, a nie nazwy: na dysku zostaje plik o nazwie równej swojemu skrótowi i spis.
// Czytanie i zapis w One: one/heritage/paczka-obrazow.mjs i import-obrazow.mjs.
const LIMIT=1048576,SPIS='spis.json',UUID='[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}'
export const KUBELKI=Object.freeze({zdjecia:'wpisy-zdjecia',awatary:'biegamy-assets'})
// Tylko zwykły plik, bez podążania za dowiązaniem. null: nie ma go.
function odczytaj(plik){
  let f
  try{f=openSync(plik,constants.O_RDONLY|(constants.O_NOFOLLOW??0))}catch(e){if(e.code==='ENOENT'||e.code==='ENOTDIR')return null;throw e}
  try{
    const s=fstatSync(f)
    if(!s.isFile()||!s.size||s.size>LIMIT)return undefined
    const b=Buffer.alloc(s.size)
    return readSync(f,b,0,b.length,0)===b.length?b:undefined
  }finally{closeSync(f)}
}
const jpeg=b=>b[0]===0xff&&b[1]===0xd8&&b[2]===0xff
export function spakujObrazy({paczka,pobrane,cel,org='biegamy'}){
  if(existsSync(cel))throw Error('Katalog już istnieje: '+cel)
  const osoby=new Set(przeklad(paczka).osoby.map(o=>o.ath)),wzor=new RegExp('^'+UUID+'/'+UUID+'\\.jpg$')
  const chciane=paczka.dane.wpisy.filter(w=>w.zdjecie_sciezka&&w.zdjecie_status==='zatwierdzone'&&w.ukryty_at==null&&osoby.has(w.athlete_id)&&wzor.test(w.zdjecie_sciezka)&&w.zdjecie_sciezka.startsWith(w.athlete_id+'/'))
    .map(w=>({autor:w.athlete_id,magazyn:KUBELKI.zdjecia,sciezka:w.zdjecie_sciezka}))
  const w={zdjecia:0,awatary:0,brakZdjec:0,odrzucone:0},spis=[]
  mkdirSync(cel,{recursive:true,mode:0o700})
  for(const o of [...chciane,...[...osoby].sort().map(autor=>({autor,magazyn:KUBELKI.awatary,sciezka:'avatars/'+autor+'.jpg'}))]){
    const zdjecie=o.magazyn===KUBELKI.zdjecia,b=odczytaj(join(pobrane,o.magazyn,o.sciezka))
    // Nie każdy ma awatar. Brak zatwierdzonego zdjęcia do wpisu trzeba już wyjaśnić.
    if(b===null){if(zdjecie)w.brakZdjec++;continue}
    if(!b||!jpeg(b)){w.odrzucone++;continue}
    const sha256=createHash('sha256').update(b).digest('hex')
    writeFileSync(join(cel,sha256),b,{mode:0o600})
    spis.push({org,...o,sha256})
    w[zdjecie?'zdjecia':'awatary']++
  }
  writeFileSync(join(cel,SPIS),JSON.stringify(spis,null,1)+'\n',{mode:0o600})
  return w
}
export const otworzObrazy=katalog=>czytnikObrazow(resolve(katalog),JSON.parse(readFileSync(join(katalog,SPIS),'utf8')))
