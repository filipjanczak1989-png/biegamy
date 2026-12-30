// Zrzut profili sezonowych do niezależnego wzorca (wzorzec-sb3.py): same dane wejściowe, bez żadnej liczby policzonej przez moduł.
// node one/sport-science/odbior/zrzut-sb3.mjs > /tmp/sezony.json
import {PROFILE_SEZONU,PRZYPADKI_GRANICZNE,sezon} from '../profile-sezon.mjs'
export const zrzut=()=>[...PROFILE_SEZONU,...PRZYPADKI_GRANICZNE].map(k=>{const p=sezon(k);return {klucz:k,dzis:p.dzis,niedostepnosci:p.niedostepnosci,zgloszenia:p.zgloszenia,
  zapisy:p.zapisy.map(z=>({dostawca:z.dostawca,id:z.id,utc:z.utc,dzien:z.dzien,metry:z.metry??null,czas:z.czas??null,ruch:z.ruch??null,grupa:z.grupa,rodzaj:z.rodzaj,zawody:z.szczegoly?.zawody===true,teren:z.szczegoly?.teren??null,nazwa:z.nazwa??null,zrodlo:z.zrodlo,
    zapisano:z.zapisano??null,sprzedZgody:z.sprzedZgody===true,duplikat:!!z.duplikatOd,tetno:z.pomiary?.tetno??null,podejscia:z.pomiary?.podejscia??null,temperatura:z.pomiary?.temperatura??null})),
  jednostki:p.jednostki.map(j=>({data:j.data,typ:j.typ,cel:j.cel?.metry??null}))}})
if(import.meta.url==='file://'+process.argv[1])process.stdout.write(JSON.stringify(zrzut())+'\n')
