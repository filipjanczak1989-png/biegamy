// Odbiór rozmowy wieloturowej i profili wobec niezależnych oczekiwań (wzorzec-sb2-rozmowa.py). Wynik: zgodne, niezgodne, lista różnic.
// node one/sport-science/odbior/odbior-sb2-rozmowa.mjs
import {readFileSync} from 'node:fs'
import {krok,nowyRejestr} from '../rozmowa.mjs'
import {profil,PROFILE_SPORTOWE} from '../profile.mjs'
import {stanWiedzy} from '../stan-wiedzy.mjs'
const W=JSON.parse(readFileSync(new URL('./wzorzec-sb2-rozmowa.json',import.meta.url),'utf8')),TOL=.002
const blisko=(a,b)=>typeof a==='number'&&Math.abs(a-b)<=TOL
export function przebiegRozmowy(){
  const roznice=[];let n=0
  for(const p of W.rozmowa){
    let r=nowyRejestr(),k=null;n++
    for(const [nazwa,arg] of p.kroki){k=krok(r,nazwa,arg);r=k.rejestr}
    const w=k.wynik,zle=[]
    if(p.stan){if(w.stan!==p.stan)zle.push('stan '+w.stan+' zamiast '+p.stan);if(p.co&&w.pytanie?.co!==p.co)zle.push('pytanie „'+w.pytanie?.co+'” zamiast „'+p.co+'”')}
    else if(w.stan!=='policzone'&&w.stan!=='czesciowe')zle.push('stan '+w.stan+': '+(w.pytanie?.opis??''))
    for(const [nazwa,v] of Object.entries(p.oczekiwane)){const l=(w.liczby??[]).find(x=>x.nazwa===nazwa);if(!l||!blisko(Math.abs(l.wartosc),Math.abs(v)))zle.push(nazwa+': '+(l?l.wartosc:'brak')+' zamiast '+v)}
    for(const nazwa of p.brak??[])if((w.liczby??[]).some(x=>x.nazwa===nazwa&&x.wartosc!==null))zle.push(nazwa+': jest, a nie powinno być')
    if(p.przyklady){const jest=(w.pytanie?.przyklady??[]).map(x=>x.liczby.find(l=>l.nazwa==='czas')?.wartosc);if(jest.length!==p.przyklady.length||!p.przyklady.every((v,i)=>blisko(jest[i],v)))zle.push('przykłady: '+jest.join(', ')+' zamiast '+p.przyklady.join(', '))}
    if(p.odniesienie&&w.odniesienie?.obliczenie!==p.odniesienie)zle.push('odniesienie '+w.odniesienie?.obliczenie+' zamiast '+p.odniesienie)
    if(p.uwaga&&!(w.uwagi??[]).some(u=>u.includes(p.uwaga)))zle.push('brak uwagi „'+p.uwaga+'”')
    if(p.kierunek&&w.kierunek!==p.kierunek)zle.push('kierunek „'+w.kierunek+'”')
    if(zle.length)roznice.push({id:p.id,nazwa:p.nazwa,zle})
  }
  return {przypadki:n,roznice}
}
const obszar=(s,n)=>s.obszary.find(o=>o.obszar===n)
export function przebiegProfili(){
  const roznice=[];let n=0
  const spr=(klucz,co,jest,ma)=>{n++;if(!(jest===ma||blisko(jest,ma)))roznice.push({id:'PF-'+klucz,nazwa:co,zle:[jest+' zamiast '+ma]})}
  for(const o of W.profile){
    const dane=profil(o.klucz),s=stanWiedzy(dane)
    spr(o.klucz,'liczba biegów bez duplikatów',obszar(s,'biegi').ile,o.biegi)
    spr(o.klucz,'biegi z dystansem',obszar(s,'dystans').ile,o.zDystansem)
    spr(o.klucz,'biegi z czasem ruchu',obszar(s,'tempo w ruchu').ile,o.zRuchem)
    spr(o.klucz,'stan: tempo w ruchu',obszar(s,'tempo w ruchu').stan==='brak',o.zRuchem===0)
    spr(o.klucz,'biegi z tętnem',obszar(s,'tętno').ile,o.zTetnem)
    spr(o.klucz,'stan: tętno',obszar(s,'tętno').stan==='brak',o.zTetnem===0)
    spr(o.klucz,'stan: przewyższenia',obszar(s,'przewyższenia').stan==='brak',o.zPodejsciami===0)
    spr(o.klucz,'dni od ostatniego biegu',obszar(s,'biegi').dniOdOstatniego,o.dniOdOstatniego)
    spr(o.klucz,'stan: plan trenera',obszar(s,'plan trenera').stan!=='brak',o.jednostkiTrenera>0)
    spr(o.klucz,'stan: plan',obszar(s,'plan').stan!=='brak',o.jednostkiMinione>0)
    spr(o.klucz,'stan: starty',obszar(s,'starty').stan!=='brak',o.starty>0)
    spr(o.klucz,'stan: wpisy ręczne',obszar(s,'wpisy ręczne').ile,o.reczne)
    // „Pomyliłem się, chodziło mi o zeszły tydzień”: statystyki bieżącego tygodnia poprawione na poprzedni.
    let k=krok(nowyRejestr(),'statystyki',{skala:'tydzien'},{dane});const pierwsze=k.id
    k=krok(k.rejestr,'popraw',{okres:'zeszły tydzień'},{dane})
    const l=x=>(k.wynik.liczby??[]).find(y=>y.nazwa===x)?.wartosc??0
    if(o.poprzedniTydzien.biegi===0)spr(o.klucz,'poprzedni tydzień bez biegów',['brak danych','policzone','czesciowe'].includes(k.wynik.stan)&&l('dystans')===0,true)
    else{spr(o.klucz,'poprzedni tydzień: biegi',l('biegi'),o.poprzedniTydzien.biegi);spr(o.klucz,'poprzedni tydzień: dystans',l('dystans'),o.poprzedniTydzien.metry)
      if(pierwsze)spr(o.klucz,'korekta unieważnia poprzednie obliczenie',k.rejestr.wpisy.find(w=>w.id===pierwsze)?.wazne,false)}
    const ps=krok(nowyRejestr(),'porownaj_start',{},{dane}).wynik,lp=x=>ps.liczby?.find(y=>y.nazwa===x)?.wartosc
    if(o.paraStartow){spr(o.klucz,'starty: różnica czasu',lp('różnica czasu'),o.paraStartow.roznicaCzasu);spr(o.klucz,'starty: różnica tempa',lp('różnica tempa'),o.paraStartow.roznicaTempa);spr(o.klucz,'starty: dni między startami',lp('dni między startami'),o.paraStartow.dni)}
    else spr(o.klucz,'porównanie startów odmawia bez pary na tym samym dystansie',ps.stan,'brak danych')
    const pt=krok(nowyRejestr(),'plan_trenera',{},{dane}).wynik
    spr(o.klucz,'plan trenera liczony tylko, gdy są jednostki trenera',['policzone','czesciowe'].includes(pt.stan),o.jednostkiTrenera>0)
  }
  return {przypadki:n,roznice}
}
if(import.meta.url==='file://'+process.argv[1]){
  const a=przebiegRozmowy(),b=przebiegProfili()
  for(const r of [...a.roznice,...b.roznice])console.log('✖ '+r.id+' '+r.nazwa+': '+r.zle.join('; '))
  console.log('rozmowa: '+a.przypadki+' przypadków, różnic '+a.roznice.length+'; profile: '+b.przypadki+' sprawdzeń, różnic '+b.roznice.length)
  process.exit(a.roznice.length+b.roznice.length?1:0)
}
