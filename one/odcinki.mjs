// Wariant dystansowy planu. Ostatnie powtórzenie nie ma automatycznej przerwy.
export const rodzaje=['Rozgrzewka','Bieg','Interwał','Podbieg','Progresja','Schłodzenie']
function sprawdz(ok){
  if(!ok)throw Object.assign(Error('Sprawdź odcinki i długość przerw.'),{kod:400})
}
export function rozpisz(lista){
  sprawdz(Array.isArray(lista)&&lista.length>0&&lista.length<=12)
  let suma=0
  const wiersze=[]
  for(const w of lista){
    sprawdz(w&&Object.keys(w).sort().join()==='metry,powtorzenia,przerwa,rodzaj,tempo')
    const {rodzaj,metry,powtorzenia,przerwa,tempo}=w
    sprawdz(rodzaje.includes(rodzaj))
    sprawdz(Number.isSafeInteger(metry)&&metry>0&&metry<=10000000)
    sprawdz(Number.isSafeInteger(powtorzenia)&&powtorzenia>=1&&powtorzenia<=100)
    sprawdz(Number.isSafeInteger(przerwa)&&przerwa>=0&&przerwa<=100000&&(powtorzenia>1||przerwa===0))
    sprawdz(tempo===null||Number.isSafeInteger(tempo)&&tempo>=1&&tempo<=3600)
    suma+=metry*powtorzenia+przerwa*(powtorzenia-1)
    sprawdz(suma<=10000000)
    const opis=rodzaj+' · '+(powtorzenia>1?powtorzenia+' × ':'')+metry+' m'
    const cel=tempo?' · '+Math.floor(tempo/60)+':'+String(tempo%60).padStart(2,'0')+' min/km':''
    wiersze.push(opis+cel+(przerwa?' · między nimi '+przerwa+' m truchtu':''))
  }
  return {metry:suma,opis:wiersze.join(' / ')}
}
export function edytorOdcinkow({root,km,w,el,lista,przycisk,zmiana}){
  const pole=el(root,'details')
  el(pole,'summary','Odcinki i przerwy')
  el(pole,'p','Dodaj odcinki w kolejności biegu. Trucht liczymy tylko między powtórzeniami. Tempo jest opcjonalne.')
  const panel=el(pole,'div')
  const pola=[]
  const opis=el(el(pole,'p'),'output')
  let recznie=km.value
  function odczyt(){
    return pola.map(({rodzaj,metry,powtorzenia,przerwa,tempo})=>({
      rodzaj:rodzaj.value,metry:metry.valueAsNumber,powtorzenia:powtorzenia.valueAsNumber,
      przerwa:przerwa.valueAsNumber,tempo:tempo.value===''&&!tempo.validity.badInput?null:tempo.valueAsNumber
    }))
  }
  function przelicz(){
    zmiana()
    km.readOnly=!!pola.length
    if(!pola.length){
      km.value=recznie
      opis.textContent='Wpisz dystans ręcznie.'
      return
    }
    try{
      const wynik=rozpisz(odczyt())
      km.value=wynik.metry/1000
      opis.textContent='Razem · '+wynik.metry+' m'
    }catch{
      km.value=''
      opis.textContent='Sprawdź odcinki. Przy jednym powtórzeniu przerwa musi wynosić zero.'
    }
  }
  function dodaj(x){
    if(!pola.length)recznie=km.value
    if(pola.length===12)return 'Maksymalnie 12 części biegu.'
    pole.open=true
    const r=el(panel,'div','','wiersz odcinek')
    function liczba(nazwa,v,min,max){
      const p=el(el(r,'label',nazwa),'input')
      p.type='number'
      p.min=min
      p.max=max
      p.step=1
      p.value=v??''
      return p
    }
    const wpis={
      rodzaj:lista(r,'Etap',rodzaje.map(t=>[t,t]),x?.rodzaj??'Bieg'),
      metry:liczba('Długość (m)',x?.metry,1,10000000),
      powtorzenia:liczba('Powtórzenia',x?.powtorzenia??1,1,100),
      przerwa:liczba('Trucht (m)',x?.przerwa??0,0,100000),
      tempo:liczba('Tempo (s/km)',x?.tempo,1,3600)
    }
    pola.push(wpis)
    przycisk(r,'Usuń odcinek',()=>{
      pola.splice(pola.indexOf(wpis),1)
      r.remove()
      przelicz()
    })
    przelicz()
  }
  przycisk(pole,'Dodaj odcinek',()=>dodaj())
  pole.oninput=przelicz
  for(const x of w?.odcinki??[])dodaj(x)
  return ()=>pola.length?{odcinki:odczyt()}:{}
}
