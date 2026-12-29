// Rozmowa o zmianie, która już czeka jako propozycja: „zamień to z czwartkiem”, „jak wtedy wygląda tydzień?”, „nie za dużo?”, „zrób bezpieczniejszą”,
// „pokaż, co zmienisz”. Zdania bez nazwy treningu dotyczą tego, o którym była mowa. Liczby są czytane z planu i dziennika za każdym razem od nowa.
// Ta warstwa niczego nie zapisuje. Nowa wersja zmiany idzie zwykłą drogą propozycji (dzialania.mjs), a o zapisie rozstrzyga przycisk „Zatwierdź”.
import {plaski,km,dni,przesun} from './lokalne.mjs'
import {dataZTekstu} from './dzialania.mjs'

const DNI=['Niedziela','Poniedziałek','Wtorek','Środa','Czwartek','Piątek','Sobota'],nr=d=>new Date(d+'T12:00:00Z').getUTCDay()
const DZIEN='(?:jutr\\w*|pojutrz\\w*|poniedzial\\w*|wtor\\w*|srod\\w*|czwart\\w*|piatk\\w*|sobot\\w*|niedziel\\w*)'
const PRZED='^(?:(?:a|no|to|nie|dobra|ok|w takim razie|moze|jednak|lepiej|prosze|ty) )*',TO='(?: (?:mi|to|go|ja|ten|ten trening|ten bieg|te))*'
const ZAMIEN=new RegExp(PRZED+'(?:zamien\\w*|podmien\\w*)'+TO+' (?:z|ze) ('+DZIEN+')$')
const TYDZIEN=/\b(tydzien|tygodni\w*|rozpisk\w*|plan)\b/,WTEDY=/\b(wtedy|po (?:tej )?(?:zmianie|zamianie)|(?:bedzie|bylby) .*wygl|caly tydzien)\b/
const POKAZ=/\b(?:pokaz|powiedz|wypisz|co)\b.*\b(?:dokladnie|zmieni\w*|zmiana|roznic\w*)\b/
const ZA_DUZO=/\bza (?:duzo|ciezk\w+|mocn\w+|ostr\w+)\b|\bprzesad\w*|\bprzeciaz\w*|\bprzetren\w*/
const BEZPIECZNIEJ=/\b(?:bezpieczniejsz\w*|lzejsz\w*|lagodniejsz\w*|ostrozniejsz\w*|spokojniejsz\w*)\b.*\b(?:propozycj\w*|wersj\w*|wariant\w*|opcj\w*|zmian\w*)\b|\b(?:propozycj\w*|wersj\w*|wariant\w*)\b.*\b(?:bezpieczniejsz\w*|lzejsz\w*|lagodniejsz\w*)\b|^(?:(?:a|to|no) )*(?:zrob|daj|przygotuj|zaproponuj) (?:to |cos |mi )*(?:bezpieczniej\w*|lzej\w*|lagodniej\w*|spokojniej\w*)$/
const MOCNY=/interwa|tempo|ciagly|rytm|podbieg|fartlek|progres|start|test/
const mocny=j=>MOCNY.test(plaski(j.typ??'')),opis=j=>j.typ+(j.metry?' '+km(j.metry):j.minuty?' '+j.minuty+' min':'')
const normalne=t=>plaski(t).replace(/[.,!?…;:]+/g,' ').replace(/\s+/g,' ').trim()

// Plan tygodnia po zmianie. null: zmiany nie da się pokazać na liście dni.
export function poZmianie(jednostki,zmiana){
  const {narzedzie:n,dane:x}=zmiana??{},l=jednostki.filter(j=>j.stan!=='odpoczynek').map(j=>({...j})),j=l.find(y=>y.id===x?.id)
  if(n==='dodaj-trening')return [...l,{id:null,data:x.data,typ:x.typ,metry:x.metry,stan:'zaplanowany',nowa:true}]
  if(!j)return null
  if(n==='przesun-trening')j.data=x.data
  else if(n==='zmien-dzien')j.data=przesun(j.data,x.dni)
  else if(n==='zmien-dystans')j.metry=x.metry
  else if(n==='zamien-trening')Object.assign(j,{typ:x.typ,metry:x.metry})
  else if(n==='zamien-dni'){const b=l.find(y=>y.id===x.id2);if(!b)return null;[j.data,b.data]=[b.data,j.data]}
  else if(n==='usun-trening')return l.filter(y=>y!==j)
  else return null
  return l
}
const posortuj=l=>[...l].sort((a,b)=>a.data<b.data?-1:a.data>b.data?1:0)
const wiersze=l=>posortuj(l).map(j=>DNI[nr(j.data)]+': '+opis(j)+(j.stan==='wykonany'?', zrobione':'')).join('\n')
const suma=l=>l.reduce((a,j)=>a+(j.metry??0),0)

// Zdanie, z którego ma powstać nowa propozycja, jako {kanon,dopisek}, albo null. czeka: {zmiana} z poprzedniej wiadomości.
export async function przepisz(tekst,czeka,d,dzis){
  const t=normalne(tekst),x=czeka?.zmiana?.dane
  if(!x)return null
  const zamien=ZAMIEN.exec(t)
  if(zamien)return {kanon:'zamien '+x.z+' z '+(dataZTekstu(zamien[1].replace(/^jutr\w*/,'jutro').replace(/^pojutrz\w*/,'pojutrze'),dzis)??zamien[1])}
  if(!BEZPIECZNIEJ.test(t))return null
  // Bezpieczniej znaczy tu jedno: krócej o jedną piątą, najpierw ten trening, o którym mówimy. Rodzaj i dzień zostają.
  const p=await d('plan-tygodnia'),przyszle=(p?.jednostki??[]).filter(j=>j.data>=dzis&&j.stan==='zaplanowany'&&j.metry>=2000)
  const j=przyszle.find(y=>y.id===x.id)??przyszle.sort((a,b)=>b.metry-a.metry)[0]
  if(!j)return null
  // Plan zmieniamy po jednym kroku. O zmianie, która ustępuje miejsca lżejszej wersji, mówimy wprost, zamiast po cichu ją zgubić.
  return {kanon:'skroc trening z '+j.data+' do '+String(Math.round(j.metry*.8/500)*.5).replace('.',',')+' km',
    dopisek:['zmien-dystans','zamien-trening'].includes(czeka.zmiana.narzedzie)?null:'To zastępuje poprzednią propozycję. Zmianę dnia zrobimy osobno, gdy zatwierdzisz tę.'}
}
// Odpowiedź o czekającej zmianie albo null.
export async function negocjuj(tekst,czeka,d,dzis){
  const t=normalne(tekst)
  if(!czeka?.zmiana||t.split(' ').length>12)return null
  const pokaz=POKAZ.test(t),zaDuzo=!pokaz&&ZA_DUZO.test(t)&&/\?|^(?:a |to )*(?:czy|nie)\b/.test(plaski(tekst)),widok=!pokaz&&!zaDuzo&&TYDZIEN.test(t)&&WTEDY.test(t)
  if(!pokaz&&!zaDuzo&&!widok)return null
  const p=await d('plan-tygodnia'),po=p&&poZmianie(p.jednostki,czeka.zmiana)
  if(!po)return null
  const opisZmiany=czeka.opis.replace(/\.$/,'')
  if(widok){
    const razem=suma(po)
    return 'Po tej zmianie tydzień wygląda tak:\n'+wiersze(po)+(razem?'\nRazem '+km(razem)+'.':'')+'\nTo dopiero propozycja, w planie nic się jeszcze nie zmieniło.'
  }
  if(pokaz){
    const przed=p.jednostki.filter(j=>j.stan!=='odpoczynek'),linie=[]
    for(const j of posortuj(po)){
      const b=przed.find(y=>y.id===j.id)
      if(!b||j.nowa)linie.push('Dochodzi '+DNI[nr(j.data)].toLowerCase()+': '+opis(j))
      else if(b.data!==j.data||opis(b)!==opis(j))linie.push((b.data!==j.data?DNI[nr(b.data)]+' → '+DNI[nr(j.data)].toLowerCase():DNI[nr(j.data)])+': '+(opis(b)===opis(j)?opis(j):opis(b)+' → '+opis(j)))
    }
    for(const b of przed)if(!po.some(j=>j.id===b.id))linie.push('Znika '+DNI[nr(b.data)].toLowerCase()+': '+opis(b))
    const roznica=suma(po)-suma(przed)
    return 'Zmienię dokładnie to:\n'+linie.join('\n')+'\nReszta tygodnia zostaje bez zmian. '+(roznica?'W tygodniu będzie o '+km(Math.abs(roznica))+(roznica>0?' więcej.':' mniej.'):'Kilometrów w tygodniu tyle samo.')+' Zapisze się dopiero, gdy dotkniesz „Zatwierdź”.'
  }
  // Za dużo? Zrobione w tym tygodniu i to, co zostaje, obok średniej z czterech ostatnich pełnych tygodni. Do tego dwa mocne dni z rzędu.
  const f=await d('forma'),pelne=(f?.tygodnie??[]).filter(w=>!w.trwa).slice(-4).filter(w=>w.metry>0),srednio=pelne.length?suma(pelne)/pelne.length:0
  const zrobione=(f?.tygodnie??[]).find(w=>w.trwa)?.metry??0,razem=zrobione+suma(po.filter(j=>j.data>=dzis&&j.stan==='zaplanowany')),wzrost=srednio?razem/srednio-1:null
  const mocne=posortuj(po.filter(j=>j.data>=dzis&&j.stan!=='wykonany'&&mocny(j))),pod=mocne.find((j,i)=>i&&dni(mocne[i-1].data,j.data)===1)
  const s=(await d('starty'))?.starty.filter(x=>x.dzien>=dzis).sort((a,b)=>a.dzien<b.dzien?-1:1)[0]??null,doStartu=s?dni(dzis,s.dzien):null
  const duzo=wzrost!==null&&wzrost>.3||Boolean(pod),zdania=[]
  zdania.push(!duzo?wzrost===null?'Tego nie ocenię uczciwie, bo nie mam pełnych tygodni do porównania.':'Nie widzę tu przesady.':wzrost>.6?'Tak, to dużo.':'Tak, trochę za dużo.')
  zdania.push('Z tą zmianą w tygodniu wyjdzie '+km(razem)+'.')
  if(srednio)zdania.push(pelne.length===1?'W ostatnim pełnym tygodniu było '+km(srednio)+'.':'Z ostatnich '+{2:'dwóch',3:'trzech',4:'czterech'}[pelne.length]+' pełnych tygodni masz średnio '+km(srednio)+'.')
  if(pod)zdania.push('Dwa mocne treningi wypadają dzień po dniu: '+DNI[nr(przesun(pod.data,-1))].toLowerCase()+' i '+DNI[nr(pod.data)].toLowerCase()+'.')
  if(s&&doStartu<=42)zdania.push('Do startu „'+s.nazwa+'” '+(doStartu===0?'to dziś':doStartu===1?'został 1 dzień':'zostało '+doStartu+' dni')+'.')
  if(duzo)zdania.push('Powiedz „przygotuj lżejszą wersję”, a skrócę ten trening.')
  zdania.push('Jak się czujesz, wiesz tylko Ty, i to jest ważniejsze niż liczby.')
  return zdania.join(' ')
}
