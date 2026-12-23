// Jeden profil próbny. Konto, przebieg treningu i posiłki nie opuszczają urządzenia.
import {zmiana,sprawdzWpis} from './odczucia.mjs'
import {dane} from './dane.mjs'
import {dzienTreningu} from './postep.mjs'
import {tydzienProfilu,wpisyTygodnia} from './tygodnie.mjs'
import {kuchnia,dniPosilkow,bilansPosilkow,dataPosilkow,przelicz,sprawdzPosilek,posilki} from './posilki.mjs'
import '../js/jedzenie-paliwo.mjs'

const profil=dane.organizacje[0].osoby[0]
function otworz(){
  return new Promise((ok,blad)=>{
    const r=indexedDB.open('bm-one-trening-probny',1)
    r.onupgradeneeded=()=>r.result.createObjectStore('proby')
    r.onblocked=r.onerror=()=>blad(Error('503'))
    r.onsuccess=()=>ok(r.result)
  })
}

export async function lokalnie(typ,q){
  if(typ==='wlasne')return structuredClone(profil)
  if(typ==='probaZapisu'&&q!==undefined&&q!==true)throw Error('400')
  if(!['probaZapisu','seria','krok','archiwum','ocenaSerii','posilek','porcja','kuchnia','dzien','tydzienPosilkow','posilkiDnia'].includes(typ))throw Error('403')
  const db=await otworz()
  try{
    return await new Promise((ok,blad)=>{
      const pisz=typ==='probaZapisu'?q===true:['krok','ocenaSerii','posilek','porcja','kuchnia'].includes(typ)
      const tx=db.transaction('proby',pisz?'readwrite':'readonly')
      const tabela=tx.objectStore('proby')
      let wynik,problem
      tx.oncomplete=()=>ok(wynik)
      tx.onabort=()=>blad(problem??Error('503'))
      // Jeden znacznik poza kluczami tygodni. Odczyt nie tworzy brakującego potwierdzenia.
      if(typ==='probaZapisu'){
        const klucz='diagnostyka/zapis'
        if(pisz){
          const n=crypto.getRandomValues(new Uint32Array(1))[0]
          tabela.put(n.toString(16).padStart(8,'0').toUpperCase(),klucz)
        }
        const r=tabela.get(klucz)
        r.onsuccess=()=>{
          wynik=r.result??null
          if(wynik!==null&&(typeof wynik!=='string'||!/^[A-F0-9]{8}$/.test(wynik)))tx.abort()
        }
        return
      }
      // Oceny są oddzielone od kluczy tygodni używanych od wersji 0.1.
      if(typ==='ocenaSerii'){
        if(!q||typeof q.tydzien!=='string'||typeof q.dataPlanu!=='string'||Object.keys(q).length!==6){
          problem=Error('400')
          tx.abort()
          return
        }
        const kroki=tabela.get(q.tydzien)
        const id='ocena/'+q.dataPlanu
        const stare=tabela.get(id)
        stare.onsuccess=()=>{
          try{
            const wpis=wpisyTygodnia(profil,q.tydzien,kroki.result).find(w=>w.dataPlanu===q.dataPlanu)
            if(!wpis?.ukonczona)throw Error('409')
            const nowy=zmiana(stare.result,q,false)
            if(nowy)tabela.put(nowy,id)
            wynik={nowy:!!nowy}
          }catch(e){
            problem=e
            tx.abort()
          }
        }
        return
      }
      if(typ==='archiwum'){
        wynik=[]
        const cursor=tabela.openCursor(IDBKeyRange.bound('0001-01-01','9999-12-31'),'prev')
        cursor.onsuccess=()=>{
          const c=cursor.result
          if(!c)return
          try{
            for(const w of wpisyTygodnia(profil,c.key,c.value)){
              wynik.push(w)
              if(!w.ukonczona)continue
              const r=tabela.get('ocena/'+w.dataPlanu)
              r.onsuccess=()=>{
                if(r.result===undefined)return
                try{
                  w.ocena=sprawdzWpis(r.result)
                  if(w.ocena.dlaTrenera)throw Error('503')
                }catch{tx.abort()}
              }
            }
            c.continue()
          }catch{tx.abort()}
        }
        return
      }
      const teraz=Date.now()
      const {tydzien,data,dzien}=dzienTreningu(teraz)
      if(typ==='kuchnia'){
        const r=tabela.get('kuchnia')
        r.onsuccess=()=>{
          try{
            wynik=kuchnia(r.result,q,dzienTreningu(Date.now()).data)
            if(Object.keys(q).length&&wynik!==r.result)tabela.put(wynik,'kuchnia')
          }catch(e){
            problem=e
            tx.abort()
          }
        }
        return
      }
      if(typ==='tydzienPosilkow'){
        const daty=dniPosilkow(q,data)
        const dni=[]
        for(const dzien of daty){
          const r=tabela.get('posilki/'+dzien)
          r.onsuccess=()=>{
            try{
              const wpisy=r.result===undefined?new Map():r.result
              if(!(wpisy instanceof Map))throw Error('503')
              dni.push({data:dzien,...przelicz([...wpisy.values()])})
              if(dni.length===daty.length)wynik=bilansPosilkow(daty,dni)
            }catch(e){
              problem=e
              tx.abort()
            }
          }
        }
        return
      }
      const seria=typ==='seria'||typ==='krok'
      const dataPosilku=typ==='posilkiDnia'?dataPosilkow(q,data):data
      const klucz=seria?tydzien:'posilki/'+dataPosilku
      const odczyt=tabela.get(klucz)
      odczyt.onsuccess=()=>{
        try{
          const rekord=odczyt.result===undefined?new Map():odczyt.result
          if(!(rekord instanceof Map))throw Error('503')
          const aktualny=dzienTreningu(Date.now())
          if(seria){
            if(tydzien!==aktualny.tydzien)throw Error('409')
            const silnik=tydzienProfilu(profil,tydzien,rekord,m=>tabela.put(m,tydzien))
            wynik=typ==='krok'?silnik.potwierdz(1,profil,teraz,q):
              {...silnik.stan(1,profil,teraz),wersja:profil.wersja}
            return
          }
          if(aktualny.data!==data)throw Error('409')
          if(typ==='posilkiDnia'){
            wynik={data:dataPosilku,...przelicz([...rekord.values()])}
            return
          }
          if(pisz){
            const w=sprawdzPosilek(typ,q,data)
            const stary=rekord.get(q.klucz)
            if(stary&&JSON.stringify(stary)!==JSON.stringify(w))throw Error('409')
            if(!stary){
              rekord.set(q.klucz,w)
              tabela.put(rekord,klucz)
            }
            wynik={zapisano:true,powtorzenie:!!stary}
            return
          }
          const plan=profil.plan[dzien]
          const paliwo=globalThis.BM_JEDZENIE_PALIWO
          const kat=paliwo.kategoria(data,[{date:data,type:plan,status:'planned'}],[])
          wynik={data,plan,posilki,wskazowka:paliwo.TEKSTY[kat],...przelicz([...rekord.values()])}
        }catch(e){
          problem=e
          tx.abort()
        }
      }
    })
  }finally{db.close()}
}
