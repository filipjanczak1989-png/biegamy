import {wymagaj} from './reguly.mjs'

const uuid='[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
const format=new RegExp('^('+uuid+')/'+uuid+'[.]jpg$')
// Wyłącznie zaufany endpoint zdjęć po sprawdzeniu RLS. Brak ścieżki, URL i tokenu w odpowiedzi.
export function magazyn({widoczny,odczytaj,zweryfikuj}){
  return async function pobierz(s,id){
    wymagaj(typeof id==='string'&&id.length>0)
    function zgoda(){
      const w=widoczny(s,id)
      wymagaj(w?.id===id&&w.org&&w.konto&&w.autor&&w.rewizja===s.rewizja&&
        w.zdjecie_status==='zatwierdzone'&&format.exec(w.zdjecie_sciezka)?.[1]===w.autor)
      return [w.org,w.konto,w.autor,w.rewizja,w.zdjecie_sciezka]
    }
    const przed=zgoda()
    const bytes=await odczytaj('wpisy-zdjecia',przed[4],1048576)
    wymagaj(bytes instanceof Uint8Array&&bytes.length>0&&bytes.length<=1048576)
    const kopia=Uint8Array.from(bytes)
    wymagaj(await zweryfikuj(kopia,'image/jpeg')===true)
    wymagaj(JSON.stringify(zgoda())===JSON.stringify(przed))
    return {typ:'image/jpeg',cache:'private, no-store',bytes:kopia}
  }
}
