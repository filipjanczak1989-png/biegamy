// Sto zamkniętych akcji, 500 osób: ogłoszenie według 1.4.6, przeliczenie, odwołania i drugie przeliczenie. Dane zmyślone, żadnych prawdziwych rozliczeń.
//   node odbior/sto-akcji.mjs [--ile=500] [--wejscie=przedrostek] [--wzorzec=przedrostek] [--wynik=plik]
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {sezon,stoAkcji,KONIEC} from '../symulator-sezonu.mjs'
import {policz,dzis146,wklad146,doPythona,porownajZWzorcem} from './fair-play.mjs'
import {ranking,porownajRankingi,wkladAkcji,przeglad} from '../zasady-wysilku.mjs'
import {zamknij,przelicz,odwolaj,rozpatrz,obowiazuje,czyPrzeliczac} from '../zamkniecie-akcji.mjs'
const Z=n=>process.argv.find(x=>x.startsWith('--'+n+'='))?.slice(n.length+3),R=[KONIEC]
// Nowe sumy potrzebne są tylko na koniec, więc każda akcja ma jedną chwilę: KONIEC.
export const naKoniec=l=>l.map(a=>({...a,chwile:[KONIEC]}))
export function rozlicz100(osoby,l){
  const bez=osoby.map(o=>({...o,zgodaOrganizatora:[]})),K=naKoniec(l),A=policz(bez,K,R),B=policz(osoby,K,R),T=[...new Set(l.map(a=>a.chwile[0]))],stare=new Map(T.map(t=>[t,osoby.map(o=>dzis146(o,t))])),wyn=(P,a)=>P.rankingi[a.nazwa].at(-1)
  const czeka=bez.map(o=>przeglad(o.pomiary,{decyzje:o.decyzje,wybory:new Set(o.wybory),potwierdzone:new Set(o.potwierdzone),chwila:KONIEC}))
  const s={akcji:l.length,przeliczone:0,zamrozone:0,regulaminZabrania:0,regulaminNiesprawdzony:0,zmianaPierwszejTrojki:0,wypadajaZPierwszejTrojki:0,zmienioneMiejsca:0,odwolan:0,uwzglednionych:0,akcjeZDrugaWersja:0,wersji:0,wpisowHistorii:0,wpisyBezPodpisu:0,ogloszoneNaruszone:0,powtorzenieDopisalo:0,spornychKmPozaSuma:0}
  for(const a of l){
    const ogl=ranking(stare.get(a.chwile[0]).map((p,i)=>({id:osoby[i].osoba,metry:wklad146(p,a)}))),przed=JSON.stringify(ogl);let t=KONIEC,k=zamknij(a,ogl,a.chwile[0]);const o=czyPrzeliczac(k)
    const sporne=czeka.flatMap((w,i)=>wkladAkcji(w,a).czeka.map(c=>({...c,osoba:osoby[i].osoba,i})))
    if(o){let odm=null;try{przelicz(k,wyn(A,a),{przyczyna:'x',autor:'x',data:KONIEC})}catch(e){odm=e.powod}
      if(odm!==o||JSON.stringify(obowiazuje(k))!==przed)s.ogloszoneNaruszone++;s[{zamrozona:'zamrozone',zabrania:'regulaminZabrania',niesprawdzony:'regulaminNiesprawdzony'}[o]]++}
    else{
      s.przeliczone++;k=przelicz(k,wyn(A,a),{przyczyna:'nowe zasady liczenia i późne poprawki',autor:'organizator',data:KONIEC});const r=porownajRankingi(ogl,obowiazuje(k));s.zmienioneMiejsca+=r.zmienioneMiejsca;s.wypadajaZPierwszejTrojki+=r.wypadaja.length;if(r.wypadaja.length||r.wchodza.length)s.zmianaPierwszejTrojki++
      s.spornychKmPozaSuma+=sporne.reduce((n,c)=>n+c.metry,0)/1000
      for(const c of sporne){k=odwolaj(k,{osoba:c.osoba,pomiar:c.id},{przyczyna:'odwołanie uczestnika',autor:c.osoba,data:++t});s.odwolan++;const tak=osoby[c.i].zgodaOrganizatora.includes(c.id);k=rozpatrz(k,k.odwolania.length,tak,{przyczyna:tak?'pomiar potwierdzony':'brak potwierdzenia',autor:'organizator',data:++t});s.uwzglednionych+=tak}
      const w=k.wersje.length;k=przelicz(k,wyn(B,a),{przyczyna:'uwzględnione odwołania',autor:'organizator',data:++t});if(k.wersje.length>w)s.akcjeZDrugaWersja++
      const n=k.wersje.length;k=przelicz(k,wyn(B,a),{przyczyna:'kontrola',autor:'organizator',data:++t});if(k.wersje.length!==n)s.powtorzenieDopisalo++
      if(JSON.stringify(k.wersje[0].ranking)!==przed)s.ogloszoneNaruszone++}
    s.wersji+=k.wersje.length;s.wpisowHistorii+=k.dziennik.length;s.wpisyBezPodpisu+=k.dziennik.filter(d=>!d.przyczyna||!d.autor||!d.data).length
  }
  // Ile naprawdę decyzji: jeden pomiar trafia do wielu akcji, które się nakładają.
  const u=czeka.flatMap((w,i)=>w.flatMap(x=>x.doKlasyfikacji.filter(c=>c.klasyfikacja.stan==='do wyjaśnienia').map(c=>({powody:c.klasyfikacja.powody,nieuczciwy:osoby[i].nieuczciwy})))),ile=k=>u.filter(x=>x.powody.includes(k)).length
  s.spornePomiary={roznych:u.length,odNieuczciwych:u.filter(x=>x.nieuczciwy).length,slad:ile('slad'),drugiPomiar:ile('drugi pomiar'),dyscyplina:ile('dyscyplina'),poprawka:ile('poprawka'),predkosc:ile('predkosc'),naOsobeRocznie:Math.round(u.length/osoby.length/2*10)/10}
  s.spornychKmPozaSuma=Math.round(s.spornychKmPozaSuma);return {wynik:s,A,B,bez}
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const ile=+(Z('ile')??500),l=stoAkcji(),osoby=sezon({ile}),{wynik,A,B,bez}=rozlicz100(osoby,l),W=Z('wejscie'),P=Z('wzorzec')
  if(W)for(const [n,os] of [['bez',bez],['po',osoby]])writeFileSync(W+n+'.jsonl',[JSON.stringify({akcje:naKoniec(l),chwileRekordow:R}),...os.map(doPythona)].join('\n')+'\n')
  const w=P?{wzorzec:{bezOdwolan:porownajZWzorcem(A,P+'bez.jsonl'),poOdwolaniach:porownajZWzorcem(B,P+'po.jsonl')}}:{},r={opis:'100 zamkniętych akcji, '+ile+' osób, dane zmyślone. Ogłoszenie według zasad 1.4.6, potem przeliczenie i odwołania.',...wynik,...w}
  console.log(JSON.stringify(r,null,1));if(Z('wynik'))writeFileSync(Z('wynik'),JSON.stringify(r,null,1)+'\n');if(P&&(r.wzorzec.bezOdwolan.rozbieznosci||r.wzorzec.poOdwolaniach.rozbieznosci))process.exitCode=1
}
