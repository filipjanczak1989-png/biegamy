// Generuje pliki Sports Brain II z kodu: kontrakt (JSON), WIARYGODNOSC.md z rejestru metod i pomiar ekonomii kontekstu.
// node one/sport-science/odbior/generuj-sb2.mjs          zapisuje pliki
// Test (sports-brain-2.test.mjs) sprawdza, że pliki w repozytorium są równe temu, co daje kod.
import {readFileSync,writeFileSync} from 'node:fs'
import {kontraktRozmowy,nowyRejestr,krok} from '../rozmowa.mjs'
import {kontraktOdpowiedzi,odpowiedzSportowa,POZIOMY} from '../poziomy.mjs'
import {kontraktPakietu,pakietDlaModelu,narzedziaDlaModelu,dobierzNarzedzia,rozmiar,INSTRUKCJA} from '../pakiet.mjs'
import {kontraktMetod,METODY,METODY_FUNKCJI} from '../metody.mjs'
import {KONTRAKT_STANU_WIEDZY,STANY_WIEDZY,WYMAGA,stanWiedzy,skrotStanu} from '../stan-wiedzy.mjs'
import {profil,PROFILE_SPORTOWE,opisProfilu} from '../profile.mjs'
const P=p=>new URL(p,import.meta.url),ZGODA={model:true,sport:true},PRZYKLADY=JSON.parse(readFileSync(P('../przyklady/kalkulator-przyklady.json'),'utf8'))
export function kontrakt(){
  return {kontrakt:'biegamy-sports-brain-2-v1',uwaga:'Kontrakty Sports Brain II. Wszystkie dane w przykładach są syntetyczne. Moduł nie jest głosem, pamięcią ani osobowością Wiesława.',
    rozmowa:kontraktRozmowy(),odpowiedz:kontraktOdpowiedzi(),pakiet:kontraktPakietu(),metody:kontraktMetod(),
    stanWiedzy:{kontrakt:KONTRAKT_STANU_WIEDZY,stany:STANY_WIEDZY,wymaga:WYMAGA,profile:PROFILE_SPORTOWE.map(k=>({klucz:k,...opisProfilu(k),skrot:skrotStanu(stanWiedzy(profil(k)))}))}}
}
export function wiarygodnosc(){
  const l=['# Wiarygodność: wzory, źródła, zakres i ograniczenia','','Plik powstaje z rejestru metod (`metody.mjs`) poleceniem `node one/sport-science/odbior/generuj-sb2.mjs`. Nie edytuj go ręcznie.','',
    '**Jak czytać ocenę źródła.** *definicja*: wynika z definicji jednostki. *rekord wydawcy*: opis bibliograficzny i streszczenie potwierdzone w rekordzie wydawcy albo PubMed; pełnego tekstu pracy nie czytano. *źródło wtórne*: opis z opracowania. *niepotwierdzone w źródle*: liczba przypisywana pracy, której w niej nie znaleziono. *fragment wyszukiwarki*: opis i treść widziane tylko we fragmentach wyników wyszukiwania (strony wydawców były niedostępne), bez otwarcia rekordu i pełnego tekstu. *umowa BiegaMy*: decyzja produktu, nie wynik badań.','',
    '**Czego moduł nie robi.** Nie stawia diagnoz, nie ocenia zdrowia ani ryzyka urazu, nie zmienia planu i nie podaje prognozy jako pewnego wyniku. Liczby z modelu formy, monotonii i wzrostu kilometrów opisują trening; nie są progami bezpieczeństwa.','']
  for(const [id,m] of Object.entries(METODY)){
    l.push('## '+m.nazwa+' (`'+id+'`)','','**Wzór.** '+m.wzor,'','**Zakres zastosowania.** '+m.zakres,'','**Źródła.**','',...m.zrodla.map(z=>'- '+z.opis+' *('+z.pewnosc+')*'),'','**Ograniczenia.**','',...m.ograniczenia.map(o=>'- '+o),'',
      '**Funkcje, które z niej korzystają.** '+(Object.entries(METODY_FUNKCJI).filter(([,v])=>v.includes(id)).map(([k])=>'`'+k+'`').join(', ')||'brak'),'')
  }
  return l.join('\n')
}
export function ekonomia(){
  const wyniki=PRZYKLADY.przyklady.map(p=>p.odpowiedz),dane=profil('ambitny','2026-12-17')
  for(const k of PROFILE_SPORTOWE){const d=profil(k);for(const [n,a] of [['statystyki',{skala:'miesiac'}],['obciazenie',{}],['rekordy',{}],['plan_wykonanie',{skala:'miesiac'}],['plan_trenera',{}],['porownaj_start',{}],['dlaczego',{}]])wyniki.push(krok(nowyRejestr(),n,a,{dane:d}).wynik)}
  const suma=f=>wyniki.reduce((s,w)=>s+rozmiar(f(w)).znaki,0),pelne=suma(w=>w),tok=z=>Math.round(z/2.2),sr=x=>Math.round(x/wyniki.length)
  const poz=Object.fromEntries(['krotka','normalna','szczegolowa'].map(p=>[p,sr(suma(w=>pakietDlaModelu(w,{zgody:ZGODA,poziom:p}).pakiet))]))
  const nPelne=rozmiar(narzedziaDlaModelu({zgody:ZGODA})).znaki,nZw=rozmiar(narzedziaDlaModelu({zgody:ZGODA,zwiezle:true})).znaki
  const dobor=PRZYKLADY.przyklady.map(p=>dobierzNarzedzia(p.pytanie,{zgody:ZGODA})),nDobor=Math.round(dobor.reduce((s,d)=>s+rozmiar(d.narzedzia).znaki,0)/dobor.length)
  const trafione=dobor.filter((d,i)=>d.narzedzia.some(n=>n.name==='kalkulator_'+PRZYKLADY.przyklady[i].wywolanie.funkcja)).length
  const bezSportu=rozmiar(narzedziaDlaModelu({zgody:{model:true},zwiezle:true})).znaki
  const tura=(narz,wynik)=>tok(rozmiar(INSTRUKCJA).znaki+narz+wynik)
  return {opis:'Pomiar kontekstu na danych syntetycznych. Tokeny szacowane jak w raporcie RC XXIII Wicedyrektora: 2,2 znaku na token. Żadnego wywołania modelu.',wynikow:wyniki.length,
    wynikNarzedzia:{pelnyZnaki:sr(pelne),pelnyTokeny:tok(sr(pelne)),pakietZnaki:poz,pakietTokeny:Object.fromEntries(Object.entries(poz).map(([k,v])=>[k,tok(v)])),udzialPakietuNormalnego:Math.round(1000*poz.normalna/sr(pelne))/10+'%'},
    definicjeNarzedzi:{liczba:narzedziaDlaModelu({zgody:ZGODA}).length,pelneZnaki:nPelne,pelneTokeny:tok(nPelne),zwiezleZnaki:nZw,zwiezleTokeny:tok(nZw),doborSrednioZnaki:nDobor,doborSrednioTokeny:tok(nDobor),doborTrafiony:trafione+' z '+dobor.length+' przykładów',bezZgodySportZnaki:bezSportu,bezZgodySportTokeny:tok(bezSportu)},
    instrukcja:{znaki:rozmiar(INSTRUKCJA).znaki,tokeny:tok(rozmiar(INSTRUKCJA).znaki)},
    jednaTura:{przed:tura(nPelne,sr(pelne)),po:tura(nDobor,poz.normalna),oszczednosc:Math.round(1000*(1-tura(nDobor,poz.normalna)/tura(nPelne,sr(pelne))))/10+'%'},
    zastrzezenia:['dobór narzędzi stroiłem na 30 przykładowych pytaniach i 8 pytaniach operacji: na innych zdaniach skuteczności nie zmierzono; gdy żadna reguła nie pasuje, model dostaje wszystkie narzędzia','zachowania modelu na zwięzłych schematach i na pakiecie nie sprawdzono: bez płatnych wywołań','liczba tokenów jest szacunkiem z długości tekstu, nie pomiarem tokenizera']}
}
if(import.meta.url==='file://'+process.argv[1]){
  writeFileSync(P('../kontrakt-sports-brain-2.json'),JSON.stringify(kontrakt(),null,1)+'\n')
  writeFileSync(P('../WIARYGODNOSC.md'),wiarygodnosc()+'\n')
  writeFileSync(P('./ekonomia-sb2.json'),JSON.stringify(ekonomia(),null,1)+'\n')
  console.log(JSON.stringify(ekonomia(),null,1))
}
