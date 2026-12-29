import {DYSTANSE,ZRODLA} from './rekordy.mjs'
import {klucz,dzienZRokiem} from './widok-planu.mjs'
import {pole} from './widok-okresu.mjs'
const dwa=n=>String(n).padStart(2,'0')
export const wynikSlowem=setne=>{const c=Math.round(setne),s=Math.floor(c/100),u=c%100?','+dwa(c%100):'';return (s>=3600?Math.floor(s/3600)+':'+dwa(Math.floor(s%3600/60)):Math.floor(s/60))+':'+dwa(s%60)+u}
export function setneZTekstu(t){
  const m=/^(?:(\d{1,3}):)?(\d{1,2}):([0-5]\d)(?:[.,](\d{1,2}))?$|^(\d{1,3})(?:[.,](\d{1,2}))?$/.exec(t.trim())
  if(!m)return null
  const u=x=>x?+x.padEnd(2,'0'):0
  if(m[5]!==undefined)return +m[5]*100+u(m[6])
  return m[1]!==undefined&&+m[2]>59?null:(+(m[1]??0)*3600+ +m[2]*60+ +m[3])*100+u(m[4])
}
const KLASY={zawody:'Zawody',trening:'Trening','bieżnia':'Bieżnia mechaniczna',world:'BiegaMy World, wynik wirtualny'}
export async function widokRekordow(root,cel,{el,przycisk,lista,api}){
  const m=el(root,'section')
  m.dataset.blok='rekordy-wszystkie'
  async function pokaz(co){
    const r=await api('rekordyOsoby',cel?{cel}:{})
    if(!m.isConnected)return
    m.replaceChildren()
    el(m,'p','Wynik z zawodów, z treningu, z bieżni i z World to różne rzeczy, więc każdy ma własny rekord. One nie sprawdza atestu trasy.','sub')
    for(const d of r.dystanse){
      const b=el(m,'details','','zapis')
      b.dataset.dystans=d.nazwa
      const naglowek=el(b,'summary',d.nazwa)
      const rekordy=el(naglowek,'span','','rc-rekordy')
      for(const [klasa,nazwa] of Object.entries(KLASY)){
        const wynik=d.klasy[klasa]?.zyciowy
        if(!wynik)continue
        const pole=el(rekordy,'span')
        el(pole,'span',nazwa)
        el(pole,'b',wynikSlowem(wynik.setne))
        el(pole,'span',ZRODLA[wynik.zrodlo].nazwa)
      }
      for(const [n,k] of Object.entries(d.klasy)){
        const s=el(b,'div'),wiersz=(t,w)=>w&&el(s,'p',t+' · '+wynikSlowem(w.setne)+(w.dzien?' · '+dzienZRokiem(w.dzien):' · bez daty')+(w.nazwa?' · '+w.nazwa:'')+(w.metry>d.metry*1.001?' · dystans '+(w.metry/1000).toLocaleString('pl-PL',{maximumFractionDigits:2})+' km':''))
        s.dataset.klasa=n
        el(s,'b',KLASY[n])
        wiersz('Życiowy',k.zyciowy)
        if(k.poprzedni)el(s,'p','Poprzedni rekord '+wynikSlowem(k.poprzedni.setne)+' · poprawa o '+wynikSlowem(k.poprzedni.setne-k.zyciowy.setne))
        if(k.sezon&&k.sezon!==k.zyciowy)wiersz('Najlepszy w tym sezonie',k.sezon)
        if(k.rok&&k.rok!==k.zyciowy&&k.rok!==k.sezon)wiersz('Najlepszy w tym roku',k.rok)
        el(s,'p','Źródło · '+ZRODLA[k.zyciowy.zrodlo].wiarygodnosc+' · wyników '+k.ile,'sub')
        if(k.sezony.length>1){
          const t=el(el(s,'div'),'table'),h=el(el(t,'thead'),'tr'),c=el(t,'tbody')
          el(t,'caption','Najlepszy wynik w każdym sezonie (od listopada do października)')
          for(const x of ['Sezon','Wynik','Różnica'])el(h,'th',x).scope='col'
          k.sezony.forEach((x,i)=>{const w=el(c,'tr'),o=k.sezony[i-1],v=o?x.wynik.setne-o.wynik.setne:0;el(w,'th',x.sezon).scope='row';el(w,'td',wynikSlowem(x.wynik.setne));el(w,'td',o?v?(v<0?'−':'+')+wynikSlowem(Math.abs(v)):'bez zmian':'—')})
        }
      }
    }
    if(!r.dystanse.length)el(m,'p','Nie ma jeszcze wyników na żadnym z dystansów od 100 m do 100 mil.')
    if(cel)return
    const f=el(m,'details','','reczny'),rz=(el(f,'summary','Dodaj wynik'),el(f,'div','','wiersz')),p=pole(rz,el),id=klucz()
    const dys=lista(rz,'Dystans',DYSTANSE,'1000'),czas=p('Wynik (np. 58,42 albo 3:05,10)','text',{required:true,maxLength:12}),dzien=p('Dzień (opcjonalnie)','date',{max:new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})}),zr=lista(rz,'Skąd wynik',[['zawody','Zawody'],['odcinek','Odcinek treningu'],['bieżnia','Bieżnia mechaniczna']],'zawody'),nazwa=p('Nazwa zawodów lub opis (opcjonalnie)','text',{maxLength:80})
    przycisk(f,'Zapisz wynik',async()=>{
      const setne=setneZTekstu(czas.value)
      if(!setne)return 'Wpisz wynik, na przykład 58,42 albo 3:05,10 albo 1:32:10.'
      if(!dzien.reportValidity())return 'Sprawdź dzień.'
      try{await api('zapiszTeczke',{rodzaj:'wynik',id,wersja:0,dane:{metry:+dys.value,setne,dzien:dzien.value||null,zrodlo:zr.value,nazwa:nazwa.value.trim()}})}catch(e){if(e.message!=='400')throw e;return 'Ten wynik nie pasuje do dystansu. Sprawdź czas.'}
      return pokaz('Zapisano wynik.')
    },'glowny')
    if(r.wpisane.length){
      const l=el(m,'details')
      el(l,'summary','Wyniki dodane przez Ciebie · '+r.wpisane.length)
      for(const w of r.wpisane){
        const x=el(l,'div','','linia'),n=DYSTANSE.find(d=>d[0]===w.metry)?.[1]
        el(x,'span',n+' · '+wynikSlowem(w.setne)+(w.dzien?' · '+dzienZRokiem(w.dzien):'')+' · '+ZRODLA[w.zrodlo].nazwa+(w.nazwa?' · '+w.nazwa:'')).style.overflowWrap='anywhere'
        przycisk(x,'Usuń wynik',async()=>{await api('zapiszTeczke',{rodzaj:'wynik',id:w.id,wersja:w.wersja,dane:null});return pokaz('Usunięto wynik.')}).setAttribute('aria-label','Usuń wynik · '+n+' '+wynikSlowem(w.setne))
      }
    }
    return co
  }
  await pokaz()
}
