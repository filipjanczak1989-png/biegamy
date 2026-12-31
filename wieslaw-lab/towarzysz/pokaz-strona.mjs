// Strona pokazu. Czynności One i rozmowa z Wiesławem idą osobno: czekanie na Wiesława niczego nie blokuje.
const el=id=>document.getElementById(id),zeton=document.querySelector('[name=zeton]').content,konto=()=>el('konto').value
let pokazany=null,wyslane=0,pokazane=0
async function wyslij(akcja,dane={}){
  const k=konto(),nr=++wyslane,r=await fetch('/api',{method:'POST',headers:{'content-type':'application/json','x-zeton':zeton},body:JSON.stringify({konto:k,akcja,...dane})}),o=await r.json()
  // Odświeżenie wysłane wcześniej, a odebrane później, nie cofa ekranu.
  if(k===konto()&&nr>pokazane){pokazane=nr;pokaz(o.stan)}
  return k===konto()?o.wynik:null
}
const przycisk=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.onclick=f;return b}
function pokaz(s){
  const w=s.pomocnik.wlaczony
  el('ochrona').hidden=!s.ochrona.aktywna;el('ochronaTekst').textContent=s.ochrona.ekran??''
  if(pokazany!==(s.pytanie?.nr??null)){pokazany=s.pytanie?.nr??null;el('opcje').hidden=true;el('opcje').replaceChildren(...(s.pytanie?.opcje??[]).map(o=>przycisk(o.tekst,()=>wyslij('wyjasnij',{nr:s.pytanie.nr,powod:o.powod,potwierdzam:true}))))}
  el('trening').textContent=s.trwa?'Trening trwa.':'Trening nie trwa.'
  el('plan').replaceChildren(...s.plan.map(x=>Object.assign(document.createElement('li'),{textContent:x.data+': '+x.rodzaj+(x.metry?', '+(x.metry/1000).toFixed(1).replace('.',',')+' km':'')})))
  el('dziennik').textContent=s.dziennik.length?'W dzienniku: '+s.dziennik.slice(-3).join(' • '):'Dziennik pusty.'
  el('propozycja').hidden=!s.propozycja;if(s.propozycja){el('propozycjaTekst').textContent='„'+s.propozycja.opis+'” • '+(s.propozycja.stan==='czeka'?'czeka na Twoją decyzję, plan bez zmian':'zatwierdzona; atrapa planu nie zmienia');el('zatwierdz').hidden=s.propozycja.stan!=='czeka';el('zatwierdz').onclick=()=>wyslij('zatwierdz',{id:s.propozycja.id})}
  el('przelacz').textContent=w?'Wyłącz Wiesława':'Włącz Wiesława';el('przelacz').setAttribute('aria-checked',w);el('wlaczony').hidden=!w;el('wylaczony').hidden=w
  el('stanW').textContent=w?(s.pomocnik.stan==='przerwa'?'nie odpowiada':'włączony'):'wyłączony'+(s.pomocnik.doUsuniecia?', pamięć czeka na usunięcie':'')
  el('zgodaModel').checked=s.pomocnik.zgody.model;el('zgodaOchrona').checked=s.pomocnik.zgody.ochrona;el('proces').textContent=s.proces
  if(s.komunikat&&el('rozmowa').dataset.komunikat!==s.komunikat){el('rozmowa').dataset.komunikat=s.komunikat;wpis('Wiesław',s.komunikat)}
}
function wpis(kto,t){const p=document.createElement('p'),b=document.createElement('b');b.textContent=kto+': ';p.append(b,t);el('rozmowa').append(p);return p}
const zmierz=async f=>{const t=performance.now();await f();el('czas').textContent=Math.round(performance.now()-t)+' ms'}
el('stop').onclick=()=>zmierz(()=>wyslij('stop'));el('start').onclick=()=>zmierz(()=>wyslij('start'))
el('notatka').onsubmit=e=>{e.preventDefault();const t=el('notatkaTekst').value.trim();if(t){el('notatkaTekst').value='';zmierz(()=>wyslij('notatka',{tekst:t}))}}
el('przelacz').onclick=()=>wyslij(el('przelacz').getAttribute('aria-checked')==='true'?'wylacz':'wlacz');el('usun').onclick=()=>{el('rozmowa').replaceChildren();wyslij('wylacz',{pamiec:'usun'})}
for(const [id,n] of [['zgodaModel','model'],['zgodaOchrona','ochrona']])el(id).onchange=()=>wyslij('zgody',{[n]:el(id).checked})
el('pytanie').onsubmit=async e=>{e.preventDefault();const t=el('tekst').value.trim();if(!t)return;el('tekst').value='';wpis('Ty',t);const p=wpis('Wiesław','…'),r=await wyslij('zapytaj',{tekst:t}).catch(()=>null);if(!r?.tekst){p.remove();return}p.lastChild.textContent=r.tekst;if(r.wynik==='wylaczony')el('wylaczony').textContent=r.tekst}
for(const b of document.querySelectorAll('[data-awaria]'))b.onclick=()=>wyslij('awaria',{co:b.dataset.awaria})
el('wyjasnione').onclick=()=>{el('opcje').hidden=!el('opcje').hidden}
el('konto').onchange=()=>{el('rozmowa').replaceChildren();wyslij('stan')}
wyslij('stan');setInterval(()=>wyslij('stan').catch(()=>{}),1000)
