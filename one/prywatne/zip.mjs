// Odczyt pliku ZIP bez bibliotek: spis z końca pliku, pliki zapisane albo spakowane deflate. Ścieżki wychodzące poza katalog, dowiązania i pliki większe,
// niż zapowiada spis, zatrzymują rozpakowanie. Szyfrowania, zip64 i kilku tomów nie obsługujemy, bo nasze paczki ich nie mają.
import {closeSync,fsyncSync,mkdirSync,openSync,readSync,fstatSync,writeSync} from 'node:fs'
import {crc32,inflateRawSync} from 'node:zlib'
import {dirname,join} from 'node:path'
const zly=t=>Object.assign(Error(t),{powod:'paczka'})
export function rozpakuj(plik,cel,{wybierz=n=>n,limit=800*1048576}={}){
  const f=openSync(plik,'r'),czytaj=(ile,od)=>{const b=Buffer.alloc(ile);if(readSync(f,b,0,ile,od)!==ile)throw zly('Plik jest niepełny. Pobierz go jeszcze raz.');return b}
  try{
    const rozmiar=fstatSync(f).size
    if(rozmiar<22)throw zly('To nie jest paczka BiegaMy.')
    const ogon=czytaj(Math.min(rozmiar,65557),rozmiar-Math.min(rozmiar,65557)),i=ogon.lastIndexOf(Buffer.from([0x50,0x4b,5,6]))
    if(i<0||i+22>ogon.length)throw zly('To nie jest paczka BiegaMy albo plik jest niepełny. Pobierz go jeszcze raz.')
    const ile=ogon.readUInt16LE(i+10),dl=ogon.readUInt32LE(i+12),od=ogon.readUInt32LE(i+16)
    if(od+dl>rozmiar||ile===0xffff)throw zly('Plik jest niepełny. Pobierz go jeszcze raz.')
    const spis=czytaj(dl,od),pliki=[]
    for(let n=0,p=0;n<ile;n++){
      if(p+46>spis.length||spis.readUInt32LE(p)!==0x02014b50)throw zly('Uszkodzony spis plików w paczce.')
      const flagi=spis.readUInt16LE(p+8),sposob=spis.readUInt16LE(p+10),suma=spis.readUInt32LE(p+16),spak=spis.readUInt32LE(p+20),pelny=spis.readUInt32LE(p+24),ln=spis.readUInt16LE(p+28),le=spis.readUInt16LE(p+30),lk=spis.readUInt16LE(p+32),tryb=spis.readUInt32LE(p+38)>>>16,gdzie=spis.readUInt32LE(p+42)
      const nazwa=spis.toString('utf8',p+46,p+46+ln);p+=46+ln+le+lk
      if(flagi&1)throw zly('Paczka jest zaszyfrowana.')
      if((tryb&0xf000)===0xa000||/(^|[\\/])\.\.([\\/]|$)|^[\\/]|\\|:|\0/.test(nazwa))throw zly('Paczka zawiera niedozwoloną ścieżkę.')
      if(!nazwa.endsWith('/'))pliki.push({nazwa,sposob,suma,spak,pelny,gdzie})
    }
    if(pliki.reduce((n,p)=>n+p.pelny,0)>limit)throw zly('Paczka jest za duża.')
    const wynik=[]
    for(const p of pliki){
      const dokad=wybierz(p.nazwa)
      if(!dokad)continue
      const g=czytaj(30,p.gdzie)
      if(g.readUInt32LE(0)!==0x04034b50||![0,8].includes(p.sposob))throw zly('Uszkodzony plik w paczce: '+p.nazwa)
      const surowe=czytaj(p.spak,p.gdzie+30+g.readUInt16LE(26)+g.readUInt16LE(28))
      let tresc
      try{tresc=p.sposob?inflateRawSync(surowe,{maxOutputLength:Math.max(1,p.pelny)}):surowe}catch{throw zly('Uszkodzony plik w paczce: '+p.nazwa)}
      if(tresc.length!==p.pelny||crc32(tresc)!==p.suma)throw zly('Uszkodzony plik w paczce: '+p.nazwa)
      const pelna=join(cel,dokad)
      mkdirSync(dirname(pelna),{recursive:true})
      const w=openSync(pelna,'wx')
      try{for(let o=0;o<tresc.length;)o+=writeSync(w,tresc,o);fsyncSync(w)}finally{closeSync(w)}
      wynik.push(dokad)
    }
    return wynik
  }finally{closeSync(f)}
}
