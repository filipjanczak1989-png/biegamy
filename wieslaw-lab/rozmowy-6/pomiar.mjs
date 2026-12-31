// Pomiar znaków żądań w ćwiczeniach rozmowy (6 osób, 6 tematów, atrapa modelu) i podział na instrukcję, historię i kontekst z pytaniem.
// Uruchomienie: node rozmowy-6/pomiar.mjs. Nic nie mówi o jakości odpowiedzi.
import {przebieg} from './uruchom.mjs'
const wynik={}
for(const k of ['dluga','oszczedna','zwiezla']){
  const w=(await przebieg({konfiguracja:k})).filter(x=>x.jest==='model'),suma=f=>w.reduce((a,x)=>a+f(x),0)
  wynik[k]={wywolan:w.length,znakow:suma(x=>x.znakow),kontekst:suma(x=>x.kontekst.length),tematSportowy:suma(x=>/zawody|motywacja/.test(x.temat)?x.kontekst.length:0)}
}
console.log(JSON.stringify(wynik,null,1))
