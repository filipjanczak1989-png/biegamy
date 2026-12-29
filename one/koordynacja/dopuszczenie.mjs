// Dwa różne pytania, które dotąd zlewały się w jedno (przegląd PA3-10):
//   1. Czy działa to wydanie, o którym mówimy? Odpowiada wydanie.mjs, porównując numer.
//   2. Czy wolno mu powierzyć prawdziwe dane ludzi? Odpowiada ten plik. Zgodny numer niczego tu nie dopuszcza.
//   node one/koordynacja/dopuszczenie.mjs dane <numer albo adres One>       kod 0 tylko dla rzeczywistych danych
//   node one/koordynacja/dopuszczenie.mjs manifest <numer>                  opis wydania do powrotu, do zapisania jako alpha/mobile/wydanie.json
//   node one/koordynacja/dopuszczenie.mjs powrot <numer> <nowy numer> <powód>  wpisuje powrót do rejestru
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {sprawdzRejestr} from './wydanie.mjs'

const PLIK=new URL('REJESTR-WYDAN.json',import.meta.url),OPIS='one/alpha/mobile/wydanie.json'
export function dopuszczenie(r,sha){
  const w=r.wydania.find(x=>x.sha===sha),nie=powod=>({rzeczywiste:false,powod})
  if(sprawdzRejestr(r).length)return nie('Rejestr wydań jest błędny.')
  if(!w)return nie('Tego wydania nie ma w rejestrze.')
  if(w.stan!=='dopuszczone')return nie('Wydanie ma stan „'+w.stan+'”. Rzeczywiste dane wymagają niezależnego odbioru.')
  if(w.blokady?.length)return nie('Otwarte blokady: '+w.blokady.join(', ')+'.')
  const z=w.rzeczywisteDane
  if(z?.kto!=='Dyrektor'||!/^\d{4}-\d\d-\d\d$/.test(z.data??'')||!z.zakres)return nie('Brak zapisanej zgody Dyrektora na rzeczywiste dane.')
  return {rzeczywiste:true,powod:'Zgoda Dyrektora z '+z.data+': '+z.zakres+'.'}
}
// Powrót to nowe wydanie: ten sam kod, wyższa sekwencja i znacznik powrotu. Telefon przyjmuje tylko sekwencję wyższą od swojej,
// a rejestr trzyma wpisy od najwyższej, więc cofnięcie numeru albo drugi wpis z tym samym SHA by go zepsuły.
export const opisPowrotu=(r,opis)=>({...opis,sequence:Math.max(...r.wydania.map(w=>w.sekwencja))+1,rollback:true})
export function powrot(r,{sha,nowy,powod}){
  const cel=r.wydania.find(w=>w.sha===sha),zle=r.wydania.find(w=>w.sha===r.biezace)
  if(!cel)throw Error('Nie ma takiego wydania w rejestrze.')
  if(cel===zle)throw Error('To wydanie jest już bieżące.')
  if(cel.stan==='odrzucone'||cel.stan==='kandydat')throw Error('Wracamy tylko do wydania, które przeszło odbiór.')
  if(!powod)throw Error('Podaj powód powrotu.')
  const {blokady,rzeczywisteDane,...reszta}=cel
  const wpis={...reszta,sha:nowy,sekwencja:Math.max(...r.wydania.map(w=>w.sekwencja))+1,stan:'dopuszczone',odbior:cel.odbior,powrotDo:sha,uwagi:'Powrót: '+powod,...(rzeczywisteDane?{rzeczywisteDane}:{}),...(blokady?.length?{blokady}:{})}
  const {wyjatek,...bez}=r,w={...bez,biezace:nowy,kandydat:null,wydania:[wpis,...r.wydania.map(x=>x===zle?{...x,stan:'odrzucone',uwagi:[x.uwagi,'Wycofane: '+powod].filter(Boolean).join(' ')}:x)]}
  const bledy=sprawdzRejestr(w)
  if(bledy.length)throw Error(bledy.join('; '))
  return w
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [,,co,a,b,...powod]=process.argv,r=JSON.parse(readFileSync(PLIK,'utf8')),korzen=fileURLToPath(new URL('../../',import.meta.url))
  const git=(...x)=>execFileSync('git',x,{cwd:korzen,encoding:'utf8'}).trim()
  if(co==='dane'){
    const sha=/^https?:/.test(a??'')?(await fetch(new URL('/alpha/release',a),{signal:AbortSignal.timeout(5000)}).then(x=>x.ok?x.json():null).catch(()=>null))?.sha:a
    const o=dopuszczenie(r,sha)
    console.log('Rzeczywiste dane: '+(o.rzeczywiste?'TAK. ':'NIE. ')+o.powod)
    process.exitCode=o.rzeczywiste?0:1
  }else if(co==='manifest')console.log(JSON.stringify(opisPowrotu(r,JSON.parse(git('show',a+':'+OPIS))),null,2))
  else if(co==='powrot'){
    // Nowy numer może różnić się od starego wyłącznie opisem wydania. Inaczej to nie jest powrót, tylko nowy, nieodebrany kod.
    const zmiany=git('diff','--name-only',a,b)
    if(zmiany!==OPIS)throw Error('Powrót zmienia tylko '+OPIS+', a tu są: '+zmiany.split('\n').join(', '))
    writeFileSync(PLIK,JSON.stringify(powrot(r,{sha:a,nowy:b,powod:powod.join(' ')}),null,1)+'\n')
    console.log('Zapisano powrót do '+a.slice(0,8)+'. Sprawdź: node one/koordynacja/wydanie.mjs')
  }else{console.error('Użycie: dane <numer|adres> · manifest <numer> · powrot <numer> <nowy numer> <powód>');process.exitCode=2}
}
