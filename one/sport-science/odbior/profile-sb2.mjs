// Zrzut profili syntetycznych do niezależnych obliczeń (wzorzec-sb2-rozmowa.py). Same dane wejściowe, bez żadnej liczby policzonej przez moduł.
// node one/sport-science/odbior/profile-sb2.mjs > one/sport-science/odbior/profile-sb2.json
import {PROFILE_SPORTOWE,profil} from '../profile.mjs'
const zrzut=PROFILE_SPORTOWE.map(k=>{const p=profil(k);return {klucz:p.klucz,dzis:p.dzis,
  zapisy:p.zapisy.map(z=>({utc:z.utc,dzien:z.dzien,metry:z.metry??null,czas:z.czas??null,ruch:z.ruch??null,grupa:z.grupa,dostawca:z.dostawca,zrodlo:z.zrodlo,zawody:z.szczegoly?.zawody===true,duplikat:!!z.duplikatOd,tetno:z.pomiary?.tetno??null,podejscia:z.pomiary?.podejscia??null})),
  jednostki:p.jednostki.map(j=>({data:j.data,typ:j.typ,autor:j.autor??null,stan:j.stan}))}})
process.stdout.write(JSON.stringify(zrzut)+'\n')
