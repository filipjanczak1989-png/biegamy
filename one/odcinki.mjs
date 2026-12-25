// Sumujemy wyłącznie zadane jednostki. Po ostatnim odcinku nie ma przerwy.
export const rodzaje=['Rozgrzewka','Bieg','Interwał','Podbieg','Progresja','Fartlek','Schłodzenie','Marsz','Przerwa']
function sprawdz(ok){
  if(!ok)throw Object.assign(Error('Sprawdź odcinki i długość przerw.'),{kod:400})
}
const format=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
const dopuszczalne=['rodzaj','metry','sekundy','powtorzenia','przerwa','truchtSek','postojSek','tempo','tempoDo','strefa','kadencja']
export function rozpisz(lista){
  sprawdz(Array.isArray(lista)&&lista.length>0&&lista.length<=60)
  let suma=0,sekundy=0
  const wiersze=[]
  for(const w of lista){
    sprawdz(w&&Object.getPrototypeOf(w)===Object.prototype&&Object.keys(w).every(k=>dopuszczalne.includes(k)))
    const {rodzaj,metry,powtorzenia,przerwa,tempo}=w
    sprawdz(rodzaje.includes(rodzaj))
    const czas=Object.hasOwn(w,'sekundy')
    sprawdz(czas!==Object.hasOwn(w,'metry'))
    if(czas)sprawdz(Number.isSafeInteger(w.sekundy)&&w.sekundy>0&&w.sekundy<=172800)
    else sprawdz(Number.isSafeInteger(metry)&&metry>0&&metry<=10000000)
    sprawdz(Number.isSafeInteger(powtorzenia)&&powtorzenia>=1&&powtorzenia<=100)
    sprawdz(Number.isSafeInteger(przerwa)&&przerwa>=0&&przerwa<=100000&&(powtorzenia>1||przerwa===0))
    const trucht=Object.hasOwn(w,'truchtSek')
    const postoj=Object.hasOwn(w,'postojSek')
    const pauza=trucht?w.truchtSek:postoj?w.postojSek:0
    if(trucht||postoj)sprawdz(trucht!==postoj&&przerwa===0&&powtorzenia>1&&Number.isSafeInteger(pauza)&&pauza>0&&pauza<=172800)
    sprawdz(tempo===null||Number.isSafeInteger(tempo)&&tempo>=1&&tempo<=3600)
    if(Object.hasOwn(w,'tempoDo'))sprawdz(tempo!==null&&Number.isSafeInteger(w.tempoDo)&&w.tempoDo>tempo&&w.tempoDo<=3600)
    if(Object.hasOwn(w,'strefa'))sprawdz(Number.isInteger(w.strefa)&&w.strefa>=1&&w.strefa<=5)
    if(Object.hasOwn(w,'kadencja'))sprawdz(Number.isInteger(w.kadencja)&&w.kadencja>=1&&w.kadencja<=300)
    suma+=(czas?0:metry*powtorzenia)+przerwa*(powtorzenia-1)
    sekundy+=(czas?w.sekundy*powtorzenia:0)+pauza*(powtorzenia-1)
    sprawdz(suma<=10000000&&sekundy<=172800)
    const opis=rodzaj+' · '+(powtorzenia>1?powtorzenia+' × ':'')+(czas?w.sekundy+' s':metry+' m')
    const cel=tempo?' · '+format(tempo)+(w.tempoDo?' do '+format(w.tempoDo):'')+' min/km':''
    const odpoczynek=pauza?pauza+' s '+(postoj?'postoju':'truchtu'):przerwa+' m truchtu'
    const tetno=w.strefa?' · strefa tętna '+w.strefa:''
    const rytm=w.kadencja?' · '+w.kadencja+' kroków/min':''
    wiersze.push(opis+cel+(przerwa||pauza?' · między nimi '+odpoczynek:'')+tetno+rytm)
  }
  return {metry:suma||null,sekundy:sekundy||null,opis:wiersze.join(' / ')}
}
// Tylko treść jednostki. Źródłem jest aktywny kalendarz jednego podopiecznego.
export function wzorceBiegow(plan){
  const indeks=new Map()
  for(const w of plan){
    if(w.decyzja==='odwołano'||Object.hasOwn(w,'minuty'))continue
    const {typ,metry,odcinki,budowa}=w
    const opis=typ+' · '+celBiegu(metry,czasPlanu(w))+(odcinki?' · '+rozpisz(odcinki).opis:'')
    const poprzedni=indeks.get(opis)
    if(!poprzedni||poprzedni.data<w.data)
      indeks.set(opis,{opis,data:w.data,jednostka:{typ,metry,...(odcinki?{odcinki:structuredClone(odcinki)}:{}),...(budowa?{budowa:structuredClone(budowa)}:{})}})
  }
  return [...indeks.values()].sort((a,b)=>b.data.localeCompare(a.data))
}
// Przekazujemy tylko cele jednostki, bez notatek i danych innych osób.
export function planKalendarza(w){
  if(Object.hasOwn(w,'minuty'))return {typ:w.typ,metry:null,sekundy:w.minuty?w.minuty*60:null,
    opis:[w.minuty?w.minuty+' min':'',w.opis].filter(Boolean).join(' · ')}
  const etapy=w.odcinki?rozpisz(w.odcinki):null
  const sekundy=etapy?.sekundy??null
  const cel=celBiegu(w.metry,sekundy)
  return {typ:w.typ,metry:w.metry,sekundy,opis:[cel,etapy?.opis,w.opis].filter(Boolean).join(' · ')}
}
export function czasPlanu(w){
  return w.odcinki?rozpisz(w.odcinki).sekundy:null
}
export function celBiegu(metry,sekundy){
  const cele=[]
  if(metry!=null)cele.push((metry/1000).toLocaleString('pl-PL',{maximumFractionDigits:3})+' km')
  if(sekundy)cele.push(format(sekundy)+' min')
  return cele.join(' + ')
}
export function edytorOdcinkow({root,km,w,el,lista,przycisk,zmiana}){
  const pole=el(root,'details')
  el(pole,'summary','Odcinki i przerwy')
  el(pole,'p','Przerwy liczymy tylko między powtórzeniami. Nie przeliczamy czasu na kilometry. Tempo podaj w sekundach na kilometr, np. 205 dla 3:25.')
  const panel=el(pole,'div')
  const pola=[]
  const opis=el(el(pole,'p'),'output')
  let recznie=km.value
  const opcjonalna=p=>p.value===''&&!p.validity.badInput?null:p.valueAsNumber
  function odczyt(){
    return pola.map(x=>{
      const etap={
        rodzaj:x.rodzaj.value,[x.miara.value]:x.dlugosc.valueAsNumber,
        powtorzenia:x.powtorzenia.valueAsNumber,przerwa:0,tempo:opcjonalna(x.tempo)
      }
      if(x.przerwa.valueAsNumber!==0)etap[x.odpoczynek.value]=x.przerwa.valueAsNumber
      const doTempa=opcjonalna(x.tempoDo)
      if(doTempa!==null)etap.tempoDo=doTempa
      if(x.strefa.value)etap.strefa=Number(x.strefa.value)
      const kadencja=opcjonalna(x.kadencja)
      if(kadencja!==null)etap.kadencja=kadencja
      return etap
    })
  }
  function przelicz(){
    zmiana()
    km.readOnly=!!pola.length
    km.placeholder=''
    if(!pola.length){
      km.value=recznie
      opis.textContent='Wpisz dystans ręcznie.'
      return
    }
    try{
      const wynik=rozpisz(odczyt())
      km.value=wynik.metry===null?'':wynik.metry/1000
      if(wynik.metry===null)km.placeholder='Na czas'
      opis.textContent='Razem · '+(wynik.sekundy?celBiegu(wynik.metry,wynik.sekundy):wynik.metry+' m')
    }catch{
      km.value=''
      opis.textContent='Sprawdź długość, tempo i kadencję (1–300 kroków/min). Drugie tempo musi być wolniejsze. Przy jednym powtórzeniu przerwa wynosi zero.'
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
      miara:lista(r,'Jednostka',[['metry','Metry'],['sekundy','Sekundy']],x?.sekundy?'sekundy':'metry'),
      dlugosc:liczba(x?.sekundy?'Czas (s)':'Długość (m)',x?.metry??x?.sekundy,1,x?.sekundy?172800:10000000),
      powtorzenia:liczba('Powtórzenia',x?.powtorzenia??1,1,100),
      odpoczynek:lista(r,'Przerwa',[['przerwa','Trucht (m)'],['truchtSek','Trucht (s)'],['postojSek','Postój (s)']],x?.truchtSek?'truchtSek':x?.postojSek?'postojSek':'przerwa'),
      przerwa:liczba('Długość przerwy',x?.truchtSek??x?.postojSek??x?.przerwa??0,0,172800),
      tempo:liczba('Tempo (s/km)',x?.tempo,1,3600),
      tempoDo:liczba('Tempo do (s/km)',x?.tempoDo,1,3600)
    }
    wpis.miara.onchange=()=>{
      const czas=wpis.miara.value==='sekundy'
      wpis.dlugosc.parentElement.firstChild.textContent=czas?'Czas (s)':'Długość (m)'
      wpis.dlugosc.max=czas?172800:10000000
      wpis.dlugosc.value=''
      przelicz()
    }
    wpis.odpoczynek.onchange=()=>{
      wpis.przerwa.value=0
      przelicz()
    }
    const cele=el(r,'details','','cele-etapu')
    el(cele,'summary','Tętno i kadencja')
    cele.open=!!(x?.strefa||x?.kadencja)
    const linia=el(cele,'div','','wiersz')
    wpis.strefa=lista(linia,'Strefa tętna',[['','Bez celu'],...[1,2,3,4,5].map(n=>[String(n),'Z'+n])],String(x?.strefa??''))
    wpis.kadencja=liczba('Kadencja (kroki/min)',x?.kadencja,1,300)
    linia.append(wpis.kadencja.parentElement)
    el(cele,'p','Cele dotyczą odcinka. Strefę odczytaj według zakresów zawodnika. Oba pola są opcjonalne.')
    pola.push(wpis)
    przycisk(r,'Usuń odcinek',()=>{
      pola.splice(pola.indexOf(wpis),1)
      r.remove()
      przelicz()
    })
    r.append(cele)
    przelicz()
  }
  przycisk(pole,'Dodaj odcinek',()=>dodaj())
  pole.oninput=przelicz
  for(const x of w?.odcinki??[])dodaj(x)
  return ()=>{
    if(!pola.length)return {}
    const odcinki=odczyt()
    try{return {odcinki,metry:rozpisz(odcinki).metry}}
    catch{return null}
  }
}
