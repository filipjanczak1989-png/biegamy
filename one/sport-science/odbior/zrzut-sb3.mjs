// Zrzut profili do niezależnych wzorców (wzorzec-sb3.py): same dane wejściowe, bez żadnej liczby policzonej przez moduł.
// node one/sport-science/odbior/zrzut-sb3.mjs > sezony.json          profile sezonowe i przypadki graniczne
// node one/sport-science/odbior/zrzut-sb3.mjs --lata > lata.json     dwuletnie historie i przypadki czasu
import {PROFILE_SEZONU,PRZYPADKI_GRANICZNE,sezon} from '../profile-sezon.mjs'
import {PROFILE_LAT,historia} from '../profile-lata.mjs'
import {PRZYPADKI_CZASU,przypadekCzasu} from '../przypadki-czasu.mjs'
export const zrzutOsoby=p=>({klucz:p.klucz,dzis:p.dzis,niedostepnosci:p.niedostepnosci??[],zgloszenia:p.zgloszenia??[],
  zapisy:p.zapisy.map(z=>({dostawca:z.dostawca,id:z.id,utc:z.utc,dzien:z.dzien??null,wersja:z.wersja??1,aktywny:z.aktywny!==false,strefa:z.strefa??'Europe/Warsaw',metry:z.metry??null,czas:z.czas??null,ruch:z.ruch??null,grupa:z.grupa,rodzaj:z.rodzaj,
    zawody:z.szczegoly?.zawody===true,luzno:z.szczegoly?.luzno===true,bieznia:z.szczegoly?.teren==='Bieżnia mechaniczna'||z.szczegoly?.nawierzchnia==='Taśma'||z.bieznia===true,teren:z.szczegoly?.teren??null,nazwa:z.nazwa??null,zrodlo:z.zrodlo,
    zapisano:z.zapisano??null,sprzedZgody:z.sprzedZgody===true,duplikat:!!z.duplikatOd,tetno:z.pomiary?.tetno??null,podejscia:z.pomiary?.podejscia??null,temperatura:z.pomiary?.temperatura??null})),
  jednostki:(p.jednostki??[]).map(j=>({data:j.data,typ:j.typ,cel:j.cel?.metry??null}))})
export const zrzut=()=>[...PROFILE_SEZONU,...PRZYPADKI_GRANICZNE].map(k=>zrzutOsoby(sezon(k)))
export const zrzutLat=()=>[...PROFILE_LAT.map(k=>zrzutOsoby(historia(k))),...PRZYPADKI_CZASU.map(k=>zrzutOsoby(przypadekCzasu(k)))]
if(import.meta.url==='file://'+process.argv[1])process.stdout.write(JSON.stringify(process.argv.includes('--lata')?zrzutLat():zrzut())+'\n')
