// Ekran „Co Wiesław o mnie pamięta”: przegląd, poprawianie, usuwanie, przywracanie i zgody. Wszystko wstawiane przez textContent.
const el=id=>document.getElementById(id),lab=document.querySelector('[name=lab]').content
const konto=el('konto')
const zHasha=location.hash.slice(1)
try{const k=['filip','kasia'].includes(zHasha)?zHasha:sessionStorage.getItem('wieslaw-konto');if(['filip','kasia'].includes(k))konto.value=k}catch{}
const ZRODLA={polecenie:'na Twoje polecenie',rozmowa:'z rozmowy, bez polecenia',podsumowanie:'podsumowanie rozmowy z Twoich zdań',model:'streszczenie modelu, sprawdzone z Twoimi słowami',ekran:'wpisane na tym ekranie'}
const BLEDY={ochrona:'Ochrona jest aktywna. Teraz można tylko usuwać i cofać zgody.',zdrowie:'Spraw zdrowotnych nie zapisuję w pamięci rozmów.',brak:'Nie ma już takiego wpisu.',potwierdz:'Potrzebne potwierdzenie.'}
let epoka=0
async function pamiec(action,dane={}){
  const kto=konto.value,e=++epoka
  const res=await fetch('/memory',{method:'POST',headers:{'content-type':'application/json','x-lab':lab},body:JSON.stringify({account:kto,action,...dane})})
  if(!res.ok)throw Error('serwer')
  const {wynik}=await res.json()
  if(e!==epoka||kto!==konto.value)return null
  return wynik
}
const data=ms=>new Date(ms).toLocaleDateString('pl-PL',{day:'numeric',month:'long',year:'numeric'})
const przycisk=(tekst,fn,klasa='')=>{const b=document.createElement('button');b.type='button';b.textContent=tekst;if(klasa)b.className=klasa;b.onclick=fn;return b}
const znacznik=(tekst,klasa='')=>{const s=document.createElement('span');s.className='znacznik '+klasa;s.textContent=tekst;return s}
async function wykonaj(action,dane,ok){
  try{
    const w=await pamiec(action,dane)
    if(!w)return
    if(w.blad){el('komunikat').textContent=BLEDY[w.blad]??'Nie udało się.';return odswiez()}
    el('komunikat').textContent=ok??''
    if(w.wpisy)pokaz(w)
  }catch{el('komunikat').textContent='Brak połączenia z demonstratorem.'}
}
function wiersz(w,wKoszu=false){
  const a=document.createElement('article');a.className='wpis'
  const p=document.createElement('p');p.textContent=w.tresc
  const m=document.createElement('small')
  m.textContent='Źródło: '+(ZRODLA[w.zrodlo]??w.zrodlo)+' • '+data(w.od)+(w.poprawiono?' • poprawione '+data(w.poprawiono):'')+' • ważne '+w.wazne+(w.uzycia?' • użyte '+w.uzycia+' razy':'')
  const zn=document.createElement('div')
  if(w.aktualnosc==='nieaktualne')zn.append(znacznik('nieaktualne od '+data(w.nieaktualneOd)))
  if(w.aktualnosc==='do sprawdzenia')zn.append(znacznik('dawno, może się zmieniło'))
  if(w.stan==='czeka')zn.append(znacznik('czeka na Twoje potwierdzenie, nie idzie do modelu','czeka'))
  if(w.lokalne)zn.append(znacznik('tylko na tym komputerze, nie idzie do modelu'))
  if(!w.trwaly)zn.append(znacznik('zniknie z końcem rozmowy'))
  const akcje=document.createElement('div');akcje.className='akcje'
  if(wKoszu)akcje.append(przycisk('Przywróć',()=>wykonaj('restore',{id:w.id},'Przywrócone.')),przycisk('Usuń od razu',()=>wykonaj('delete',{id:w.id},'Usunięte.'),'grozne'))
  else{
    akcje.append(przycisk('Popraw',()=>{
      if(a.querySelector('textarea'))return
      const t=document.createElement('textarea');t.rows=2;t.maxLength=300;t.value=w.tresc;t.setAttribute('aria-label','Nowa treść wspomnienia')
      const r=document.createElement('div');r.className='akcje'
      r.append(przycisk('Zapisz poprawkę',()=>wykonaj('edit',{id:w.id,text:t.value},'Poprawione. Stara wersja zniknęła także z podsumowań rozmów.')),przycisk('Anuluj',()=>{t.remove();r.remove()},'cichy'))
      a.append(t,r);t.focus()
    }))
    if(w.stan==='czeka'||w.aktualnosc==='nieaktualne'||w.aktualnosc==='do sprawdzenia')akcje.append(przycisk(w.stan==='czeka'?'Potwierdź':'To nadal prawda',()=>wykonaj('confirm',{id:w.id},'Potwierdzone.')))
    akcje.append(przycisk(w.lokalne?'Pozwól przekazywać':'Nie przekazuj do modelu',()=>wykonaj('share',{id:w.id,value:w.lokalne})))
    akcje.append(przycisk('Usuń',()=>wykonaj('delete',{id:w.id},'W koszu. Masz dziesięć minut na cofnięcie.')))
  }
  a.append(p,zn,m)
  if(w.cytat&&w.cytat!==w.tresc){const c=document.createElement('small');c.textContent='Twoje słowa: „'+w.cytat+'”';a.append(c)}
  a.append(akcje)
  return a
}
const OPISY={fakt:'Rzeczy, które o sobie powiedziałeś.',zainteresowanie:'Tematy, które Cię zajmują.',preferencja:'Twoje wybory i niechęci.',watek:'Sprawy z terminem albo niedokończone. Po terminie Wiesław może raz zapytać, jak poszło. Wygasają po 60 dniach.',
  zart:'Wasze określenia i żarty. Wiesław sięga po nie rzadko. Wygasają po roku.',epizod:'Krótkie ślady po wcześniejszych rozmowach, złożone z Twoich zdań. Wygasają po 180 dniach.'}
function pokaz(w){
  document.body.dataset.ochrona=w.held?'tak':'nie';el('ochrona').hidden=!w.held
  for(const z of ['trwala','kontekst','sport'])el('z-'+z).checked=w.zgody[z]
  el('rozmowa').textContent=w.rozmowa.wymian?'Trwa: '+w.rozmowa.wymian+' wymian'+(w.rozmowa.naDysku?', zapisana na dysku do końca rozmowy.':', tylko w pamięci programu.')+' Po 30 minutach ciszy zamyka się sama.':'Nie ma otwartej rozmowy.'
  el('zakoncz').disabled=!w.rozmowa.wymian
  const pudlo=el('warstwy');pudlo.replaceChildren()
  for(const [rodzaj,nazwa] of Object.entries(w.rodzaje)){
    const s=document.createElement('section'),h=document.createElement('h2'),o=document.createElement('p'),l=w.wpisy.filter(x=>x.rodzaj===rodzaj)
    h.textContent=nazwa+' ('+l.length+')';o.className='opis';o.textContent=OPISY[rodzaj]??''
    s.append(h,o,...l.map(x=>wiersz(x)))
    if(!l.length){const n=document.createElement('p');n.className='opis';n.textContent='Nic tu nie ma.';s.append(n)}
    pudlo.append(s)
  }
  el('koszSekcja').hidden=!w.kosz.length;el('kosz').replaceChildren(...w.kosz.map(x=>wiersz(x,true)))
  el('sport').replaceChildren(...(w.sport.length?w.sport:[w.held?'Niedostępne przy aktywnej ochronie.':'One nie podało teraz danych.']).map(x=>Object.assign(document.createElement('li'),{textContent:x})))
}
async function odswiez(){try{const w=await pamiec('list');if(w?.wpisy)pokaz(w)}catch{el('komunikat').textContent='Brak połączenia z demonstratorem.'}}
for(const z of ['trwala','kontekst','sport'])el('z-'+z).onchange=e=>wykonaj('consent',{name:z,value:e.target.checked},e.target.checked?'Zgoda włączona.':z==='trwala'?'Zgoda cofnięta. Wspomnienia są w koszu i znikną za dziesięć minut.':'Zgoda cofnięta.')
el('zakoncz').onclick=()=>wykonaj('finish',{},'Rozmowa zamknięta.')
el('wszystko').onclick=()=>{el('napewno').hidden=!el('napewno').hidden}
el('napewno').onclick=()=>{el('napewno').hidden=true;wykonaj('deleteAll',{confirm:true},'Cała pamięć tego konta została usunięta.')}
el('kopia').onclick=async()=>{
  try{const w=await pamiec('export');if(!w?.kopia)return
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(w.kopia,null,2)],{type:'application/json'}));a.download='pamiec-wieslawa-'+konto.value+'.json';a.click();URL.revokeObjectURL(a.href)
  }catch{el('komunikat').textContent='Brak połączenia z demonstratorem.'}
}
konto.onchange=()=>{try{sessionStorage.setItem('wieslaw-konto',konto.value)}catch{};history.replaceState(null,'','#'+konto.value);el('warstwy').replaceChildren();el('kosz').replaceChildren();el('komunikat').textContent='';odswiez()}
// Przy ukryciu karty treść znika z ekranu; po powrocie jest czytana od nowa (uzgodnienie z Astrą II).
document.onvisibilitychange=()=>{if(document.hidden){epoka++;el('warstwy').replaceChildren();el('kosz').replaceChildren()}else odswiez()}
document.onkeydown=e=>{if(e.key==='Escape')location.href='/'}
odswiez()
