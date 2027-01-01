// Wszystkie próby Chromium (One, Heritage, Control Center) pod kontrolą ruchu wychodzącego. Każda próba biegnie przez lokalnego
// pośrednika, który blokuje i zapisuje wszystko poza 127.0.0.1. Nieoczekiwany host to błąd.
import {pozaOdbiorem} from '../moduly.mjs'
import {izolowane} from './siec.mjs'
import {writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

import {warianty} from './warianty.mjs'
// Ekrany zawodnika i studia od lokalnej Astry.
const atleta={'atleta-kalendarz':['--pliki','--kalendarz'],'atleta-gpx':['--pliki','--gpx'],'atleta-wiadomosci':['--zapis','--tekst'],'atleta-generator':['--zapis','--generator'],atleta:['--zapis']}
// Próby Bety Astry Cloud mają własną blokadę sieci (izolacja-beta.py) i zapisują zrzuty do nowego katalogu.
const zrzuty=mkdtempSync(join(tmpdir(),'proby-'))
const beta=n=>['one/heritage/izolacja-beta.py','one/heritage/beta-'+n+'.py',join(zrzuty,n)]
const python={'world-plan':['one/world/qa/plan.py',join(zrzuty,'world-plan')],postac:['one/convergence/proba-postaci.py'],'postac-paczka':['one/convergence/proba-paczki-postaci.py'],przebieg:['one/convergence/proba-przebiegu.py'],sezon:['one/convergence/proba-sezonu.py'],flagship:['one/convergence/proba-flagship.py'],silownia:['one/convergence/proba-silowni.py'],lustro:['one/convergence/proba-lustra.py'],trening:['one/convergence/proba-treningu.py'],narzedzia:['one/convergence/proba-narzedzi.py'],trasa:['one/convergence/proba-trasy.py','1'],'trasa-tydzien':['one/convergence/proba-trasy.py','2'],'jedna-historia':['one/convergence/proba-trasy.py','3'],'world-wyprawa':['one/world/qa/wyprawa.py'],arena:['one/convergence/proba-areny.py'],kalendarz:['one/convergence/proba-kalendarza.py'],'wyglad-jasny':['one/convergence/proba-wygladu.py','jasny'],'wyglad-ciemny':['one/convergence/proba-wygladu.py','ciemny'],signature:['one/convergence/proba-signature.py'],publiczna:['one/convergence/proba-publiczna.py'],dziennik:['one/convergence/proba-dziennika.py'],tydzien:['one/convergence/proba-tygodnia.py'],heritage:['one/heritage/proba.py'],'control-center':['one/convergence/proba.py'],konta:['one/convergence/proba-konta.py'],zegarek:['one/convergence/proba-zegarka.py'],studio:['one/convergence/proba-studia.py'],'studio-os':['one/convergence/proba-studio-os.py'],
  // Przegląd zawodnika jest najdłuższy, więc każda jego perspektywa ma własny limit czasu. Razem to ten sam komplet ról.
  ekrany:['one/convergence/proba-ekranow.py','bez:/zawodnik/'],'ekrany-las-b2':['one/convergence/proba-ekranow.py','las/zawodnik/b2'],'ekrany-las-f1':['one/convergence/proba-ekranow.py','las/zawodnik/f1'],'ekrany-gorka-b2':['one/convergence/proba-ekranow.py','gorka/zawodnik/b2'],
  // Aktualizacja na dwóch telefonach z awariami (Astra III) i niezapisany bieg. Do 28.12.2026 żadna z nich nie należała do odbioru.
  aktualizacje:['one/alpha/mobile/egzamin.py',join(zrzuty,'aktualizacje')],szkic:['one/alpha/mobile/proba-szkicu.py'],lacze:['one/convergence/proba-lacza.py'],odczyt:['one/convergence/proba-odczytu.py'],'odczyt-telefon':['one/convergence/proba-odczytu.py','telefon'],'odczyt-trener':['one/convergence/proba-odczytu.py','trener'],nawigacja:['one/convergence/proba-nawigacji.py'],'nawigacja-ekrany':['one/convergence/proba-nawigacji.py','ekrany'],odswiezenie:['one/convergence/proba-odswiezenia.py'],sesja:['one/convergence/proba-sesji.py'],powrot:['one/convergence/proba-powrotu.py'],rc3:['one/convergence/proba-rc3.py'],'plan-awaria':['one/alpha/mobile/rc3-plan.py'],skaner:['one/skan/odbior.py'],telefony:['one/convergence/proba-parowania.py'],polski:['one/convergence/proba-polski.py','--kto=Kasia'],'polski-trener':['one/convergence/proba-polski.py','--kto=Trener'],miganie:['one/convergence/proba-migania.py'],
  aplikacja:['one/convergence/proba-telefonu.py'],wstrzymanie:['one/convergence/proba-wstrzymania.py'],ochrona:['one/convergence/proba-ochrony.py'],
  // INDEPENDENT ONE: te same ekrany i praca bez Wiesława.
  droga:['one/convergence/proba-drogi.py'],mapy:['one/convergence/proba-map.py'],niezalezne:['one/convergence/proba-niezalezne.py'],'niezalezne-ekrany':['one/convergence/proba-ekranow.py','bez:/zawodnik/'],'niezalezne-las-b2':['one/convergence/proba-ekranow.py','las/zawodnik/b2'],'niezalezne-gorka-b2':['one/convergence/proba-ekranow.py','gorka/zawodnik/b2'],'niezalezne-las-f1':['one/convergence/proba-ekranow.py','las/zawodnik/f1'],https:['one/hosting/proba-https.py'],offline:['one/hosting/proba-offline.py'],fit:['one/convergence/proba-fit.py'],'pelny-ekran':['one/convergence/proba-pokazu.py'],zdjecia:['one/convergence/proba-zdjec.py'],historia:['one/convergence/proba-historii.py'],zdrowie:['one/convergence/proba-zdrowia.py'],czeslaw:['one/convergence/proba-czeslawa.py'],przejscie:['one/hosting/przejscie/proba-pwa.py'],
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
  const wynik=await izolowane(python[nazwa]?['python3','-u',...python[nazwa]]:['node','--no-warnings',...(atleta[nazwa]?['one/convergence/real-athlete.mjs',...atleta[nazwa]]:['one/proba.mjs',...w])],{limit:nazwa==='jedna-historia'?600000:300000,env:{...(nazwa.startsWith('niezalezne')?{BM_BEZ_WIESLAWA:'1'}:{BM_WIESLAW:'1'}),BM_PROBA_LOKALNA:'1',BM_ZRZUT:'bez-zapisu',BM_AWARIE:'1',BM_FILM:'0'}})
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
