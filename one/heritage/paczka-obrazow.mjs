// Katalog i zatwierdzony spis przekazuje operator poza żądaniami HTTP.
// Nazwa pliku na dysku jest zawsze skrótem, nigdy ścieżką z dawnej bazy.
import {constants} from 'node:fs'
import {lstat,open} from 'node:fs/promises'
import {join,isAbsolute} from 'node:path'
import {createHash} from 'node:crypto'

export function czytnikObrazow(katalog,spis){
  if(!isAbsolute(katalog))throw Error('Podaj pełną ścieżkę eksportu')
  const indeks=new Map()
  const klucz=({org,autor,magazyn,sciezka})=>{
    const pola=[org,autor,magazyn,sciezka]
    if(!pola.every(x=>typeof x==='string'&&x.length))throw Error('Niepełny opis obrazu')
    return JSON.stringify(pola)
  }
  for(const w of spis){
    const k=klucz(w)
    if(!/^[a-f0-9]{64}$/.test(w.sha256)||indeks.has(k))throw Error('Niejednoznaczny spis obrazów')
    indeks.set(k,w.sha256)
  }
  return async w=>{
    const sha=indeks.get(klucz(w))
    if(!sha)return null
    const plik=join(katalog,sha)
    if(!(await lstat(plik)).isFile())throw Error('Nieprawidłowy plik eksportu')
    const f=await open(plik,constants.O_RDONLY|(constants.O_NOFOLLOW??0))
    try{
      const info=await f.stat()
      if(!info.isFile()||info.size<1||info.size>1048576)throw Error('Nieprawidłowy rozmiar obrazu')
      const b=Buffer.alloc(info.size)
      const {bytesRead}=await f.read(b,0,b.length,0)
      if(bytesRead!==b.length||createHash('sha256').update(b).digest('hex')!==sha)throw Error('Niezgodny skrót obrazu')
      return b
    }finally{await f.close()}
  }
}
