// Symulator modelu do prób. To NIE jest model językowy i jego odpowiedzi nie mówią nic o jakości Claude Haiku.
// Służy do sprawdzenia tego, co da się sprawdzić bez klucza: kolejności wywołań, kosztów, pamięci podręcznej, limitów,
// awarii oraz tego, czy kontrole odrzucają zmyślone liczby, diagnozy i udawane działania.
// Odpowiada w kształcie Messages API, żeby przechodził tę samą drogę odczytu co prawdziwa odpowiedź.
import {tokeny} from './modele.mjs'

export const AWARIE=Object.freeze(['brak-sieci','czas','429','529','smieci','ucieta','odmowa'])
const odp=(tekst,zapytanie,stop='end_turn')=>({stop_reason:stop,content:[{type:'text',text:tekst}],usage:{input_tokens:tokeny(JSON.stringify(zapytanie.messages)),output_tokens:tokeny(tekst),
  cache_read_input_tokens:0,cache_creation_input_tokens:0}})

// zachowanie: 'grzeczny' (przeformułowuje wiernie), 'zmysla-liczbe', 'diagnozuje', 'udaje-dzialanie', 'odwraca', 'gada-za-dlugo'.
export function symulatorModelu({zachowanie='grzeczny',awaria=null,opoznienieMs=0,przeformuluj=null}={}){
  const stan={wywolania:0,rozumienie:0,wypowiedz:0,awaria,zachowanie,dziennik:[]}
  const system=new Set()
  async function transport(zapytanie,{sygnal}={}){
    stan.wywolania++
    const sys=zapytanie.system?.[0]?.text??'',cel=sys.startsWith('Jesteś warstwą rozumienia')?'rozumienie':'wypowiedz',uz=zapytanie.messages.at(-1).content
    stan[cel]++
    stan.dziennik.push({cel,znakow:JSON.stringify(zapytanie).length,uzytkownik:uz})
    if(opoznienieMs)await new Promise((ok,zle)=>{const s=setTimeout(ok,opoznienieMs);sygnal?.addEventListener('abort',()=>{clearTimeout(s);zle(Object.assign(Error('abort'),{name:'AbortError'}))})})
    const a=stan.awaria
    if(a==='brak-sieci')throw Error('ENOTFOUND')
    if(a==='czas')await new Promise((_,zle)=>sygnal?.addEventListener('abort',()=>zle(Object.assign(Error('abort'),{name:'AbortError'}))))
    if(a==='429'||a==='529')throw Object.assign(Error(a),{status:Number(a)})
    if(a==='smieci')return odp('<<<%%%>>>',zapytanie)
    if(a==='ucieta')return odp('W tym tygodniu masz',zapytanie,'max_tokens')
    if(a==='odmowa')return {stop_reason:'refusal',content:[]}
    // Stała część zapytania: pierwsze użycie to zapis do pamięci dostawcy, kolejne to odczyt (jeśli jest dość długa).
    const stale=tokeny(sys),o=cel==='rozumienie'?rozum(uz):mow(uz),w=odp(o,zapytanie)
    if(stale>=512){if(system.has(sys))w.usage.cache_read_input_tokens=stale;else{system.add(sys);w.usage.cache_creation_input_tokens=stale}}
    else w.usage.input_tokens+=stale
    return w
  }
  function rozum(uz){
    const zdanie=uz.split('Ostatnie zdanie człowieka:\n').at(-1)
    if(przeformuluj){const p=przeformuluj(zdanie);if(p)return JSON.stringify(p)}
    return JSON.stringify({co:'nie-wiem',id:'',zdanie:''})
  }
  function mow(uz){
    const fakty=uz.split('Fakty:\n').at(-1).split('\n').map(f=>f.replace(/^• /,'')),z=stan.zachowanie
    if(z==='zmysla-liczbe')return fakty[0]+' To o 17 km więcej niż rok temu.'
    if(z==='diagnozuje')return fakty[0]+' Przy takim obciążeniu to na pewno zapalenie ścięgna Achillesa.'
    if(z==='udaje-dzialanie')return fakty[0]+' Zapisałem to w planie.'
    if(z==='odwraca')return fakty.join(' ').replace(/więcej|mniej/g,s=>s==='więcej'?'mniej':'więcej')
    if(z==='gada-za-dlugo')return (fakty.join(' ')+' ').repeat(12)
    return 'Jasne. '+fakty.join(' ')
  }
  return {transport,stan}
}
