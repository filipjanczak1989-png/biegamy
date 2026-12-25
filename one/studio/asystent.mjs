// Odczyt dla Czesława. Krótkie fakty do powiedzenia, liczone tymi samymi regułami co ekrany i w granicach roli, która pyta.
// Nazwisk klientów tu nie ma. Drugiego silnika rozmowy też nie: słowa układa Czesław (one/czeslaw/).
import {wymagaj,pola,wPolsce,dodajDni,naGodzine,zListy,koniecMiesiaca} from './wspolne.mjs'

const KTO={dzien:'WMRA',godziny:'WMRZ',karnety:'WMR',serwis:'WMRAS',zajecia:'WM',trenerzy:'WM',przychod:'WK',wolne:'WMRAZ'}
const zl=g=>Math.round(g/100).toLocaleString('pl-PL')+' zł'
export function asystentStudia({zegar,obiekt,karnety,centrum,analiza,utrzymanie,hala,innowacje}){
  const polecenia={
    asystent:['WMRASTZK',null,(k,q)=>{
      pola(q,'temat')
      wymagaj(KTO[zListy(q.temat,Object.keys(KTO))].includes(k.kim),403)
      const {dzien:d,minuta}=wPolsce(zegar()),fakty=[],caly=k.kim==='W'?{...k,miejsca:obiekt.lokalizacje(k.org).map(l=>l.id)}:k,f=(co,wartosc)=>fakty.push({co,wartosc:String(wartosc)})
      if(q.temat==='dzien'){
        const w=karnety.wejsciaDnia(caly,d,d),t=karnety.terminyDni(caly,d,d).filter(({t})=>!t.odwolany)
        f('Wejścia dziś',w.length);f('Zajęcia dziś',t.length)
        const n=t.find(({t})=>t.od>minuta)?.t
        if(n)f('Najbliższe zajęcia',n.nazwa+' o '+n.godzina+', wolnych miejsc '+n.wolne)
        f('Stanowiska wyłączone',obiekt.stanowiska(k.org).filter(s=>caly.miejsca.includes(s.lokalizacja)&&!s.wycofane&&obiekt.wylaczone(k.org).has(s.id)).length)
      }
      if(q.temat==='wolne'){
        const l=hala.stany(k),r=new Map()
        for(const s of l.filter(s=>s.stan==='wolne'))r.set(s.rodzaj,[...(r.get(s.rodzaj)??[]),s.nazwa])
        for(const n of r.values())f('Wolne teraz',n.slice(0,4).join(', ')+(n.length>4?' i jeszcze '+(n.length-4):''))
        if(!r.size)f('Wolne teraz','żadne stanowisko')
      }
      if(q.temat==='godziny'){
        for(const l of obiekt.lokalizacje(k.org).filter(l=>k.miejsca.includes(l.id)&&!l.zamknieta).slice(0,3)){
          const g=innowacje.polecenia.spokojnaPora[2](k,{lokalizacja:l.id})
          if(g.zaMalo){f(l.nazwa,'za mało danych, dni z ruchem: '+g.dniZDanymi);continue}
          const w=[...g.dni[0].godziny].sort((a,b)=>b.procent-a.procent)[0]
          if(w)f(l.nazwa+', największy ruch dziś',naGodzine(w.h*60)+'–'+naGodzine(w.h*60+60))
          if(g.dni[0].najlepiej!==null)f(l.nazwa+', najspokojniej dziś',naGodzine(g.dni[0].najlepiej*60))
        }
      }
      if(q.temat==='karnety'){const w=centrum.wygasajace(k,7);f('Karnety kończące się w 7 dni',w.length);f('W tym bez następnego',w.filter(x=>!x.nastepny).length)}
      if(q.temat==='serwis'){
        const l=obiekt.sprzet(k.org).filter(s=>s.stan!=='wycofany'&&caly.miejsca.includes(s.lokalizacja)).map(s=>({s,p:utrzymanie.prognoza(k,s)})).filter(x=>x.p.dzien&&x.p.za<=14).sort((a,b)=>a.p.za-b.p.za)
        for(const x of l.slice(0,5))f(x.s.nazwa,'przegląd '+(x.p.za<0?'spóźniony o '+-x.p.za+' dni':'za '+x.p.za+' dni')+', '+x.p.podstawa)
        f('Otwarte zgłoszenia',obiekt.zgloszenia(k.org).filter(z=>z.stan!=='zamkniete'&&caly.miejsca.includes(z.lokalizacja)).length)
      }
      if(q.temat==='zajecia'){const p=centrum.popularnosc(caly,dodajDni(d,-27),d).filter(x=>x.wypelnienie!==null&&x.terminow);for(const x of p.slice(-3).reverse())f('Najmniej osób: '+x.nazwa+' '+x.godzina,x.wypelnienie+'% miejsc');if(p[0])f('Najwięcej osób: '+p[0].nazwa+' '+p[0].godzina,p[0].wypelnienie+'% miejsc')}
      if(q.temat==='trenerzy')for(const t of analiza.prowadzacy(caly,dodajDni(d,-27),d).slice(0,6))f(t.nazwa,'zajęć '+t.zajec+', godzin '+t.godzin+(t.wypelnienie===null?'':', wypełnienie '+t.wypelnienie+'%'))
      if(q.temat==='przychod'){
        const c={...k,miejsca:obiekt.lokalizacje(k.org).map(l=>l.id)},m=d.slice(0,7),[r,n]=m.split('-').map(Number),p=new Date(Date.UTC(r,n-2,1,12)).toISOString().slice(0,7),dz=Number(d.slice(8)),doP=[p+'-'+d.slice(8),koniecMiesiaca(p)].sort()[0]
        const a=analiza.finanse(c,m+'-01',d).zrealizowane,b=analiza.finanse(c,p+'-01',doP).zrealizowane
        f('Należności netto w tym miesiącu, po '+dz+' dniach',zl(a.naleznosciNetto));f('Poprzedni miesiąc po tylu samo dniach',zl(b.naleznosciNetto));f('Wpłaty w tym miesiącu',zl(a.wplywy))
      }
      return {temat:q.temat,dzien:d,fakty,...(q.temat==='przychod'?{symulacja:true}:{})}
    }]
  }
  return {polecenia}
}
