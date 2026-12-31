// Koszt sesji rozmowy 5, 15, 30 i 60 minut dla 2, 10, 100, 500 i 1000 użytkowników. Bez wywołań modelu: atrapa przechwytuje żądania, liczone są ich znaki.
// Dwa osobne wyniki: BEZ pamięci podręcznej (policzone z tekstów żądań) i Z pamięcią podręczną (PROGNOZA z tych samych tekstów; niepotwierdzona na żywo).
// Założenia są jawne w wyniku: jedna wymiana co 40 s, każda idzie do modelu (górna granica), 2,2 znaku na token, 60 tokenów odpowiedzi,
// ceny Haiku z ZALOZENIA w ekonomia.mjs. Uruchomienie: node dusza/koszty.mjs [plik wyniku]
import {writeFileSync} from 'node:fs'
import {przebieg,oszacuj,ZALOZENIA} from './ekonomia.mjs'
const GADKI=['Wczoraj oglądałem stary film o pociągach.','W pracy mamy nowy system i nikt go nie lubi.','Sąsiad kupił sobie perkusję.','Zastanawiam się nad nowym plecakiem.','Padało cały dzień, ale las pachniał świetnie.','Brat namawia mnie na wyjazd w góry.','Zepsuł mi się czajnik i piję herbatę z garnka.','A ty co o tym sądzisz?','No właśnie, i co dalej?','Słuchałem w aucie starej płyty.','Myślę o nauce gry na ukulele.','Dzieciaki chcą psa, a ja mam już jednego.','Nie wiem, czy to dobry pomysł.','Opowiedz mi coś ciekawego o ślimakach.','Kupiłem zielone sznurówki.','Szef znowu przesunął termin.']
const FAKTY=['Zapamiętaj, że mój pies wabi się Korek.','Zapamiętaj, że pracuję w księgarni Zakładka.','Zapamiętaj, że moim celem jest półmaraton w Gdyni.','Zapamiętaj, że zbieram stare mapy.','Mój rower nazywa się Szafran.','Lubię muzykę Coltrane’a.']
const MINUTY=[5,15,30,60],UZYTKOWNICY=[2,10,100,500,1000],WARIANTY=['dluga','oszczedna','zwiezla'],SEKUND_NA_WYMIANE=40
const tury=min=>[...FAKTY.map(tekst=>({dzien:0,tekst})),{dzien:0,koniec:true},...Array.from({length:Math.round(min*60/SEKUND_NA_WYMIANE)},(_,i)=>({dzien:1,tekst:GADKI[i%GADKI.length]}))]
const usd=x=>Math.round(x*1e6)/1e6
export async function koszty(){
  const sesje={}
  for(const w of WARIANTY){sesje[w]={}
    for(const m of MINUTY){
      const r=await przebieg(w,tury(m)),pierwszy=Math.min(...r.wywolania.map(x=>x.czas)),sesja=r.wywolania.filter(x=>x.czas-pierwszy<3*36e5||x.czas>pierwszy+12*36e5).filter(x=>x.czas>pierwszy+12*36e5)
      const bez=oszacuj(sesja,{cache:false}),z=oszacuj(sesja,{cache:true})
      sesje[w][m]={wywolan:sesja.length,znakowWejscia:bez.znakow,tokenowWejscia:Math.round(bez.znakow/ZALOZENIA.ZNAKOW_NA_TOKEN),usdBezCache:usd(bez.usdBezCache),usdZCachePrognoza:usd(z.usdZCache)}
    }}
  const skala={}
  for(const w of WARIANTY){skala[w]={}
    for(const m of MINUTY){skala[w][m]={}
      for(const u of UZYTKOWNICY)skala[w][m][u]={dziennieBezCache:usd(sesje[w][m].usdBezCache*u),miesiecznieBezCache:usd(sesje[w][m].usdBezCache*u*30),miesiecznieZCachePrognoza:usd(sesje[w][m].usdZCachePrognoza*u*30)}}}
  const red=(m,pole)=>Math.round((1-sesje.zwiezla[m][pole]/sesje.dluga[m][pole])*1000)/10
  return {uwaga:'Policzone z tekstów żądań do atrapy, bez wywołań modelu. Kolumny „ZCache” to prognoza, niepotwierdzona na żywo. To nie jest miara jakości odpowiedzi.',
    zalozenia:{...ZALOZENIA,sekundNaWymiane:SEKUND_NA_WYMIANE,kazdaWymianaDoModelu:true,sesjiNaUzytkownikaDziennie:1,dniWMiesiacu:30,model:'claude-haiku-5-5',cenyUSDzaMilionTokenow:{wejscie:ZALOZENIA.wejscie,wyjscie:ZALOZENIA.wyjscie}},
    sesje,redukcjaZwiezlaWobecDlugiejProcent:Object.fromEntries(MINUTY.map(m=>[m,{bezCache_znakiWejscia:red(m,'znakowWejscia'),bezCache_koszt:red(m,'usdBezCache'),zCachePrognoza_koszt:red(m,'usdZCachePrognoza')}])),skala}
}
if(import.meta.main){const w=await koszty();if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(w,null,1));console.log(JSON.stringify({sesje:w.sesje,redukcja:w.redukcjaZwiezlaWobecDlugiejProcent},null,1))}
