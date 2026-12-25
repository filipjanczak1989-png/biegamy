// Wiesław w panelach klubu: zdanie na dziś, pytania i ustawienia. Rozmowę prowadzi wspólny silnik One, tu są tylko skróty do niego.
import {postac} from './postac.mjs'
import {DNI} from './wspolny.mjs'

export async function kartaWieslawa(n,m){
  if(!n.ma('wieslaw'))return
  const w=await n.os('wieslaw').catch(()=>null)
  if(!w)return
  const k=n.karta(m,'Wiesław','studio-wieslaw'),p=postac({wspolny:false}),odp=document.createElement('div');k.append(p.mow(w));odp.setAttribute('aria-live','polite')
  // Bez włączonej rozmowy w One zostaje samo zdanie na dziś.
  if(!w.jest||!document.documentElement.hasAttribute('data-czeslaw'))return
  const g=n.el(k,'div','','studio-pasek')
  for(const t of w.pytania)n.guzik(g,t,async()=>{
    const o=await n.api('czeslaw',{tekst:t,miejsce:'studio'}).catch(e=>{if(e.message==='401'||e.name==='TypeError')throw e;return {tresc:e.opis??'Nie udało się teraz odpowiedzieć.'}})
    odp.replaceChildren();n.el(odp,'p',o.tresc,'studio-tresc')
  })
  k.append(odp)
}
export async function wieslaw(n,m){
  const u=await n.os('ustawieniaWieslawa'),s=n.el(m,'div','','studio-siatka'),k=n.karta(s,'Teraz'),pisze='WM'.includes(n.kim)
  k.append(postac({wspolny:false}).mow({jest:u.teraz.jest,stan:'spoczynek',tekst:u.teraz.jest?'Jestem w pracy.':u.wlaczony?(u.teraz.powod==='przerwa'?'Przerwa na herbatę.':'Po pracy.')+(u.teraz.wraca?' Wracam '+u.teraz.wraca+'.':''):'Wiesław jest w tym klubie wyłączony.'}))
  n.miary(k,[['Godzin w tygodniu',u.godzinWTygodniu.toLocaleString('pl-PL'),'z przerwami odjętymi'],['Miejsc w klubie',u.miejsca.length+' z '+Object.keys(u.opisyMiejsc).length]])
  n.el(k,'p','Na ekranach wspólnych Wiesław nie mówi imion, nie pokazuje historii i nie wspomina o zdrowiu ani pieniądzach. Tego ustawić się nie da.')
  if(!pisze)return
  const g=n.karta(s,'Praca Wiesława')
  n.el(g,'p','Najwyżej dwanaście godzin dziennie. Chłop ma już swoje lata.')
  const f=n.formularz(g,[{n:'wlaczony',e:'Wiesław pracuje w naszym klubie',t:'tak',v:u.wlaczony},{n:'miejsca',e:'Gdzie',t:'wiele',v:u.miejsca,o:Object.entries(u.opisyMiejsc)},{n:'zart',e:'Żarty',t:'wybor',v:u.zart,o:[['delikatnie','Delikatnie'],['bez','Bez żartów']]},{n:'szczegoly',e:'Zdania',t:'wybor',v:u.szczegoly,o:[['normalnie','Normalne'],['krotko','Krótkie']]},
    ...DNI.flatMap((d,i)=>{const x=u.godziny[i];return [{n:'od'+i,e:d+' od',t:'godzina',v:x?.od,puste:true},{n:'do'+i,e:d+' do',t:'godzina',v:x?.do,puste:true},{n:'pod'+i,e:d+' przerwa od',t:'godzina',v:x?.przerwaOd,puste:true},{n:'pdo'+i,e:d+' przerwa do',t:'godzina',v:x?.przerwaDo,puste:true}]})],'Zapisz grafik Wiesława',async q=>{
    await n.os('zapiszWieslawa',{wersja:u.wersja,wlaczony:q.wlaczony,miejsca:q.miejsca,zart:q.zart,szczegoly:q.szczegoly,godziny:DNI.map((_,i)=>q['od'+i]&&q['do'+i]?{od:q['od'+i],do:q['do'+i],przerwaOd:q['pod'+i]||null,przerwaDo:q['pdo'+i]||null}:null)})
    return n.odswiez('Zapisano. Pusty dzień to dzień wolny.')
  })
  f.classList.add('studio-tydzien')
}
