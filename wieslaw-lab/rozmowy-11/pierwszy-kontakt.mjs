// Zapominanie z odmianą, na zdaniach napisanych po poprawkach i uruchomionych raz. Wynik pierwszego przebiegu: wyniki/pierwszy-kontakt-zapominanie.json
//   node rozmowy-11/pierwszy-kontakt.mjs
import {lab} from '../lets-talk/lab.mjs'
import {dusza} from '../dusza/umysl.mjs'
import {plask} from '../dusza/tekst.mjs'
export const PARY=[
  ['Byłem na kawie z Agnieszką.','Śmieje się jak kaczor.','Zapomnij o Agnieszce.','agniesz|kaczor'],
  ['Krzysiek kupił łódkę.','Nie umie pływać.','Zapomnij o Krzyśku.','krzys|lodk|nie umie'],
  ['Paweł sprzedaje akwarium.','Chce za nie trzysta złotych.','Zapomnij o Pawle.','pawel|akwar|trzysta'],
  ['Piotr rzucił palenie.','Trzyma się od marca.','Zapomnij o Piotrze.','piotr|marca'],
  ['Mój brat zapuścił wąsy.','Wygląda jak listonosz.','Zapomnij o bracie.','brat|wasy|listonosz'],
  ['Kupiłam stół z jarmarku.','Jest krzywy.','Zapomnij o stole.','stol|jarmark|krzywy'],
  ['Ola urodziła bliźniaki.','Jeden ma na imię Tymon.','Zapomnij o Oli.','\\bola\\b|blizniak|tymon'],
  ['Wujek Zbyszek gra na akordeonie.','Zawsze fałszuje przy refrenie.','Zapomnij o Zbyszku.','zbysz|akordeon|refren'],
  ['Mam nowego szefa, nazywa się Zieliński.','Pije tylko wodę.','Zapomnij o szefie.','szef|zielinsk|wode'],
  ['Moja córka zbiera kamienie.','Trzyma je pod łóżkiem.','Zapomnij o córce.','cork|kamien|lozk'],
  ['Pokłóciłam się z Ewą o parasol.','Oddała mi go połamany.','Zapomnij o Ewie.','\\bew[ay]|parasol|polaman'],
  ['Teściowa zrobiła mi sweter.','Rękawy sięgają kolan.','Zapomnij o swetrze.','swet|rekaw'],
  ['Znalazłem list od dziadka.','Pisał go ołówkiem.','Zapomnij o liście.','list|dziad|olowk'],
  ['Kot Rudolf uciekł na dach.','Siedzi tam od rana.','Zapomnij o Rudolfie.','rudolf|dach|od rana'],
  ['Zepsuł mi się czajnik.','Gwiżdże na dwa głosy.','Zapomnij o czajniku.','czajnik|gwizd']]
export async function sprawdz(){
  const w=[]
  for(const [ucz,dalej,zap,slad] of PARY){
    let c='',czas=Date.parse('2026-12-30T10:00:00Z');const app=lab({now:()=>czas,soul:dusza(),engine:{model:'claude-haiku-5-5',live:false,ask:async b=>{c=JSON.stringify(b.messages);return {text:'Brzmi rozsądnie.',cost:0}}}}),p=app.open('filip')
    for(const z of ['trwala','kontekst'])p.memory.ustawZgode(z,true)
    const mow=async t=>{czas+=20000;c='';const r=await p.run({text:t,consent:true});return plask(c+'\n'+r.text)}
    await mow(ucz);await mow(dalej);const polecenie=await mow(zap),po=await mow('Co dziś robimy z wieczorem?')+plask(JSON.stringify(p.memory.wykaz().wpisy)),slady=[...new Set(po.match(new RegExp(slad,'g'))??[])]
    w.push({zap,czysto:!slady.length,slady,polecenie:polecenie.trim().slice(0,90)});app.close()
  }
  return w
}
if(import.meta.main){const w=await sprawdz();console.log(JSON.stringify({czysto:w.filter(x=>x.czysto).length+'/'+w.length,bledy:w.filter(x=>!x.czysto)},null,1))}
