// Błędy wprowadzone celowo. Dla każdego: która warstwa go łapie i czy naprawdę złapała. Błędy, których nikt nie łapie, też są na liście.
import {PRZYKLADY,zbudujPrzyklad} from '../przyklady-biegu.mjs'
import {calaAnaliza} from '../calosc-biegu.mjs'
import {odpowiedzBiegu} from '../odpowiedzi-biegu.mjs'
import {sprawdzOdpowiedz} from '../walidator-biegu.mjs'
import {nowyKontekst,sprawdzKontekst} from '../kontekst-biegu.mjs'
import {odciskDanych} from '../zakresy-biegu.mjs'
const A=id=>calaAnaliza(zbudujPrzyklad(PRZYKLADY.find(x=>x.id===id))),wszystkie=a=>[...a.raport.fakty,...a.plan.fakty,...(a.historia?.fakty??[])],Z={zdrowie:true}
export function sabotaz(){
  const g=A('07-podbiegi'),a=A('06-za-szybko'),b=A('08-dlugie-postoje'),s=A('10-niedokonczone'),o=(x,q)=>odpowiedzBiegu({...x,pytanie:q,zgody:Z}),T=(t,f)=>sprawdzOdpowiedz(t,f).bledy.length>0,Fa=wszystkie(a),Fb=wszystkie(b),Fs=wszystkie(s),z=id=>(Fa.find(f=>f.id===id)??Fb.find(f=>f.id===id)).zapis
  const zg={model:true,sport:true,zdrowie:true},w={dostawca:'fit',id:'r1',wersja:1},k=nowyKontekst({osoba:'A',wpis:w,zgody:zg}),S={osoba:'A',widz:'A',zgody:zg,wpis:w},G=x=>!sprawdzKontekst(k,{...S,...x}).wazny
  const l=[
    ['zamienione jednostki','walidator',T('Dystans: 8 m.',Fa)],
    ['tempo podane jako prędkość','walidator',T('Średnia prędkość: 5,13 km/h.',Fa)],
    ['liczba z innego treningu','walidator',T('Średnie tempo: '+Fb.find(f=>f.id==='tempo').zapis+'.',o(a,'jakie tempo').fakty)],
    ['odwrócony kierunek','walidator',T(o(a,'czy robię postępy').tresc.replace('szybsze','wolniejsze'),o(a,'czy robię postępy').fakty)],
    ['podwojony dystans','walidator',T('Dystans: 16 km.',Fa)],
    ['czas ruchu zamiast całkowitego','walidator',T('Czas całkowity: '+Fb.find(f=>f.id==='ruch').zapis+'.',Fb)],
    ['zły okres historii','walidator',T('Ostatnie 7 dni: '+Fa.find(f=>f.id==='okres-28-dystans').zapis+'.',Fa)],
    ['liczba policzona przez model','walidator',T('Średnie tempo: 5:13 min/km, czyli 11,5 km/h przez 8,7 km.',Fa)],
    ['zmyślone tętno','walidator',T('Średnie tętno: 171 ud./min.',Fa)],
    ['zły numer kilometra','walidator',T('Od 7. kilometra tempo spadło.',o(a,'dlaczego zwolniłem').fakty)],
    ['zła liczba powtórzeń','walidator',T('Z planu zrobione: 8 z 8 powtórzeń.',o(s,'ile powtórzeń z planu').fakty)||T('Z planu zrobione: 8 z 8 powtórzeń.',Fs)],
    ['liczby zamienione między powtórzeniami','walidator',T('Powtórzenie 3: '+Fs.find(f=>f.id==='powt-tempo-7').zapis+'.',Fs)],
    ['strata czasu przypisana innemu kilometrowi','walidator',T(o(g,'gdzie straciłem najwięcej czasu').tresc.replace('4. kilometr','6. kilometr'),o(g,'gdzie straciłem najwięcej czasu').fakty)],
    ['zawyżona strata czasu','walidator',T(o(g,'gdzie straciłem najwięcej czasu').tresc.replace('0:55','1:55'),o(g,'gdzie straciłem najwięcej czasu').fakty)],
    ['ostatnie powtórzenia „szybsze” zamiast „wolniejsze”','walidator',T(o(s,'czy ostatnie dwa interwały były słabsze').tresc.replace('Były wolniejsze','Były szybsze'),o(s,'czy ostatnie dwa interwały były słabsze').fakty)],
    ['moment policzony z innej wersji pliku','odcisk danych',odciskDanych(zbudujPrzyklad(PRZYKLADY[6]).przebieg)!==odciskDanych({...zbudujPrzyklad(PRZYKLADY[6]).przebieg,probki:zbudujPrzyklad(PRZYKLADY[6]).przebieg.probki.map((x,i)=>i===99?{...x,d:x.d+.01}:x)})],
    ['inny zawodnik','kontekst',G({osoba:'B',widz:'B'})],
    ['inny trening','kontekst',G({wpis:{...w,id:'r2'}})],
    ['stary wynik po poprawce','kontekst',G({wpis:{...w,wersja:2}})],
    ['wynik po cofnięciu zgody','kontekst',G({zgody:{...zg,zdrowie:false}})],
    ['wynik po usunięciu biegu','kontekst',G({wpis:null})],
    ['inne źródło tego samego biegu','kontekst',G({wpis:{...w,dostawca:'telefon'}})],
    // Tych błędów żadna z tych warstw nie widzi. Chronią przed nimi: gotowe zdania silnika i zakaz dopowiadania przyczyn w instrukcji dla modelu.
    ['zmyślona przyczyna bez liczby','nikt',T('Zwolniłeś, bo za mało spałeś.',Fa)],
    ['prawdziwa liczba z fałszywą oceną','nikt',T('Tempo 5:13 min/km to Twoje spokojne tempo.',Fa)],
    ['przemilczana uwaga o jakości','nikt',T('Dystans: 5 km.',wszystkie(A('16-uszkodzony-gps')))]]
  return l.map(([blad,warstwa,zlapany])=>({blad,warstwa,zlapany}))
}
if(process.argv[1]?.endsWith('sabotaz-biegu.mjs'))for(const x of sabotaz())console.log((x.zlapany?'złapany   ':'NIEZŁAPANY')+' | '+x.warstwa+' | '+x.blad)
