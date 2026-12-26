// Wszystkie próby Chromium (One, Heritage, Control Center) pod kontrolą ruchu wychodzącego. Każda próba biegnie przez lokalnego
// pośrednika, który blokuje i zapisuje wszystko poza 127.0.0.1. Nieoczekiwany host to błąd.
import {pozaOdbiorem} from '../moduly.mjs'
import {izolowane} from './siec.mjs'
import {writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const warianty=[[],['--biegi','--fit'],['--telefon'],['--wizyta','--kolejka'],['--cykl'],['--podcast'],['--pokaz'],['--world'],['world-wyprawa'],['world-plan'],['arena'],['kalendarz'],['wyglad-jasny'],['wyglad-ciemny'],['heritage'],['control-center'],['konta'],['zegarek'],['studio'],['studio-os'],['silownia'],['lustro'],['flagship'],['ekrany'],['ekrany-las-b2'],['ekrany-las-f1'],['ekrany-gorka-b2'],['trening'],['narzedzia'],['przebieg'],['sezon'],['signature'],['publiczna'],['aplikacja'],['https'],['offline'],['fit'],['tydzien'],['pelny-ekran'],['zdjecia'],['historia'],['przejscie'],['beta-relacje'],['beta-foto'],['atleta-kalendarz'],['atleta-gpx'],['atleta-wiadomosci'],['atleta-generator'],['atleta'],['zdrowie'],['dziennik'],['czeslaw'],['postac'],['postac-paczka'],['trasa'],['trasa-tydzien'],['jedna-historia']]
// Ekrany zawodnika i studia od lokalnej Astry.
const atleta={'atleta-kalendarz':['--pliki','--kalendarz'],'atleta-gpx':['--pliki','--gpx'],'atleta-wiadomosci':['--zapis','--tekst'],'atleta-generator':['--zapis','--generator'],atleta:['--zapis']}
// Próby Bety Astry Cloud mają własną blokadę sieci (izolacja-beta.py) i zapisują zrzuty do nowego katalogu.
const zrzuty=mkdtempSync(join(tmpdir(),'proby-'))
const beta=n=>['one/heritage/izolacja-beta.py','one/heritage/beta-'+n+'.py',join(zrzuty,n)]
const python={'world-plan':['one/world/qa/plan.py',join(zrzuty,'world-plan')],postac:['one/convergence/proba-postaci.py'],'postac-paczka':['one/convergence/proba-paczki-postaci.py'],przebieg:['one/convergence/proba-przebiegu.py'],sezon:['one/convergence/proba-sezonu.py'],flagship:['one/convergence/proba-flagship.py'],silownia:['one/convergence/proba-silowni.py'],lustro:['one/convergence/proba-lustra.py'],trening:['one/convergence/proba-treningu.py'],narzedzia:['one/convergence/proba-narzedzi.py'],trasa:['one/convergence/proba-trasy.py','1'],'trasa-tydzien':['one/convergence/proba-trasy.py','2'],'jedna-historia':['one/convergence/proba-trasy.py','3'],'world-wyprawa':['one/world/qa/wyprawa.py'],arena:['one/convergence/proba-areny.py'],kalendarz:['one/convergence/proba-kalendarza.py'],'wyglad-jasny':['one/convergence/proba-wygladu.py','jasny'],'wyglad-ciemny':['one/convergence/proba-wygladu.py','ciemny'],signature:['one/convergence/proba-signature.py'],publiczna:['one/convergence/proba-publiczna.py'],dziennik:['one/convergence/proba-dziennika.py'],tydzien:['one/convergence/proba-tygodnia.py'],heritage:['one/heritage/proba.py'],'control-center':['one/convergence/proba.py'],konta:['one/convergence/proba-konta.py'],zegarek:['one/convergence/proba-zegarka.py'],studio:['one/convergence/proba-studia.py'],'studio-os':['one/convergence/proba-studio-os.py'],
  // Przegląd zawodnika jest najdłuższy, więc każda jego perspektywa ma własny limit czasu. Razem to ten sam komplet ról.
  ekrany:['one/convergence/proba-ekranow.py','bez:/zawodnik/'],'ekrany-las-b2':['one/convergence/proba-ekranow.py','las/zawodnik/b2'],'ekrany-las-f1':['one/convergence/proba-ekranow.py','las/zawodnik/f1'],'ekrany-gorka-b2':['one/convergence/proba-ekranow.py','gorka/zawodnik/b2'],
  aplikacja:['one/convergence/proba-telefonu.py'],https:['one/hosting/proba-https.py'],offline:['one/hosting/proba-offline.py'],fit:['one/convergence/proba-fit.py'],'pelny-ekran':['one/convergence/proba-pokazu.py'],zdjecia:['one/convergence/proba-zdjec.py'],historia:['one/convergence/proba-historii.py'],zdrowie:['one/convergence/proba-zdrowia.py'],czeslaw:['one/convergence/proba-czeslawa.py'],przejscie:['one/hosting/przejscie/proba-pwa.py'],
  'beta-relacje':beta('relacje'),'beta-foto':beta('foto')}
const wybrane=process.argv.slice(2).filter(a=>a!=='--zapisz')
// Próba modułu niedopuszczonego w tym wydaniu nie zatrzymuje pozostałych. Wskazana z nazwy uruchomi się i tak.
const obok=pozaOdbiorem().proby
const lista=wybrane.length?warianty.filter(w=>wybrane.includes(w.join(' ')||'domyslna')):warianty.filter(w=>!obok.includes(w.join(' ')))
// Jedna historia biegnie w World cały odcinek do mety i stawia serwer dwa razy, więc ma dwa razy więcej czasu niż pozostałe.
const raport=[]
let blad=false
for(const w of lista){
  const nazwa=w.join(' ')||'domyslna'
  const start=Date.now()
  const wynik=await izolowane(python[nazwa]?['python3','-u',...python[nazwa]]:['node','--no-warnings',...(atleta[nazwa]?['one/convergence/real-athlete.mjs',...atleta[nazwa]]:['one/proba.mjs',...w])],{limit:nazwa==='jedna-historia'?600000:300000,env:{BM_PROBA_LOKALNA:'1',BM_ZRZUT:'bez-zapisu'}})
  const nie=wynik.nieoczekiwane.map(x=>x.host)
  raport.push({proba:nazwa,kod:wynik.kod,sekundy:Math.round((Date.now()-start)/1000),hosty:wynik.lista})
  if(wynik.kod!==0||nie.length)blad=true
  console.log('PROBA',nazwa.padEnd(18),wynik.przerwana?'PRZERWANA, limit czasu':'kod '+wynik.kod,'· nieoczekiwane',nie.length?nie.join(', '):'brak',
    '· inne',wynik.lista.filter(x=>x.rodzaj!=='nieoczekiwany').map(x=>x.host+' ('+x.rodzaj+' '+x.ile+')').join(', ')||'brak')
}
if(process.argv.includes('--zapisz'))writeFileSync(new URL('./SIEC.json',import.meta.url),JSON.stringify(raport,null,1)+'\n')
console.log(blad?'Próby z błędem albo nieoczekiwanym ruchem':'Wszystkie próby czyste: '+raport.length)
rmSync(zrzuty,{recursive:true,force:true})
process.exitCode=blad?1:0
