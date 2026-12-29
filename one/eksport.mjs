// Dane do pliku CSV: średnik, przecinek dziesiętny i znacznik UTF-8, bo tak otwiera je arkusz z polskimi ustawieniami. Powstaje w przeglądarce
// z odpowiedzi, które ta osoba i tak widzi. Puste pole znaczy „brak pomiaru”.
// Tekst zaczynający się od znaku formuły dostaje apostrof, żeby arkusz niczego nie wykonał.
import {tempoBiegu,zmierzonyRuch} from './rodzaje.mjs'
export const pole=w=>{
  if(w==null)return ''
  if(typeof w==='number')return String(w).replace('.',',')
  const t=/^[=+\-@\t\r]/.test(w)?"'"+w:String(w)
  return /[";\n\r]/.test(t)?'"'+t.replaceAll('"','""')+'"':t
}
export const csv=(naglowki,wiersze)=>'\ufeff'+[naglowki,...wiersze].map(w=>w.map(pole).join(';')).join('\r\n')+'\r\n'
const km=m=>m==null?null:Math.round(m)/1000
// Co do sekundy: 7199 s i 7200 s to dwa różne czasy.
const min=s=>s==null?null:Math.round(s/.6)/100
export const NAGLOWKI={
  treningi:['Dzień','Grupa','Rodzaj','Dystans (km)','Czas (min)','W ruchu (min)','Tempo (min/km)','Tempo liczone z','Źródło'],
  tygodnie:['Od','Do','Biegi','Dystans biegów (km)','Czas biegów (min)','Rower (min)','Siła (min)','Pozostałe (min)','W planie','Wykonane','Niewykonane','Bez danych'],
  plan:['Dzień','Rodzaj','Odmiana','Pora','Plan (km)','Plan (min)','Stan','Wykonano (km)','Wykonano (min)','Autor']
}
export const wierszeTreningow=l=>l.map(w=>[w.dzien,w.grupa,w.rodzaj,km(w.metry),min(w.czas),w.ruch>0?min(w.ruch):null,w.metry&&w.grupa==='bieg'?(s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0'))(Math.round(tempoBiegu(w))):null,w.metry&&w.grupa==='bieg'?zmierzonyRuch(w)?'czas w ruchu':'czas całkowity':null,w.dostawca])
export const wierszeTygodni=l=>l.map(t=>{const g=t.grupy,c=x=>x.ile?min(x.czas):null;return [t.od,t.do,g.bieg.ile,g.bieg.ile?km(g.bieg.metry):null,c(g.bieg),c(g.rower),c(g.sila),c(g.inne),t.plan.jednostek,t.plan.wykonane,t.plan.niewykonane,t.plan.brakDanych]})
export const wierszePlanu=dni=>Object.entries(dni).sort(([a],[b])=>a<b?-1:1).flatMap(([d,x])=>x.plan.map(j=>[d,j.typ,j.odmiana,j.pora,km(j.metry),min(j.sekundy),j.stan,km(j.zrobione?.metry),min(j.zrobione?.sekundy),j.wlasny?'zawodnik':'trener']))
// Wydruk do papieru albo pliku PDF robi przeglądarka. Drukujemy kopię samego raportu z rozwiniętymi sekcjami, bez przycisków i reszty strony.
export function drukuj(tytul,zrodlo){
  document.querySelector('.wydruk')?.remove()
  const w=document.createElement('div')
  w.className='wydruk'
  const h=w.appendChild(document.createElement('h1'))
  h.textContent=tytul
  w.append(...[...zrodlo.children].map(x=>x.cloneNode(true)))
  w.querySelectorAll('button,input,select,textarea').forEach(x=>x.remove())
  w.querySelectorAll('details').forEach(d=>{d.open=true})
  const p=w.appendChild(document.createElement('p'))
  p.textContent='BiegaMy One · przygotowano '+new Date().toLocaleDateString('pl-PL',{timeZone:'Europe/Warsaw'})
  document.body.append(w)
  const stary=document.title
  document.title=tytul
  addEventListener('afterprint',()=>{w.remove();document.title=stary},{once:true})
  print()
}
export function pobierz(nazwa,tresc,typ='text/csv;charset=utf-8'){
  const a=document.createElement('a'),adres=URL.createObjectURL(new Blob([tresc],{type:typ}))
  Object.assign(a,{href:adres,download:nazwa})
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(adres),10000)
}
