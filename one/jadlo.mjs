import '../js/tekst.mjs'
import '../js/przepisy-szukaj.mjs'
import {prosbaOZgode} from './odczucia.mjs'
import {porownajEnergie,celEnergii,skladPorcji,celMakro,porownajMakro} from './posilki.mjs'
// Dzień tygodnia i data słowami, zawsze tak samo: bez zapisu komputerowego na ekranie.
const dzienPl=d=>new Date(d+'T12:00Z').toLocaleDateString('pl-PL',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'})
const klucz=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
export function jadlo(d,{root,el,przycisk,lista,api,dalej}){
  const zaplanowane=d.tydzien?.biegowy?.[d.tydzien.indeks]
  const plan=zaplanowane?.length?zaplanowane.map(w=>w.typ).join(' + '):d.plan
  el(root,'h2',plan+' · '+d.wskazowka.nazwa)
  for(const w of d.wskazowka.wiersze??[d.wskazowka.tekst])el(root,'p',w)
  el(root,'h2','Posiłki · '+dzienPl(d.data))
  if(d.zdrowie?.zywienie===false){
    prosbaOZgode(root,el,'zywienie')
    if(d.lista.length)podsumowanie(d,root,el)
    return
  }
  const r=el(root,'div','','wiersz')
  const pora=lista(r,'Pora',d.posilki.map((x,i)=>[i,x]))
  const energia=el(el(r,'label','Energia (kcal)'),'input')
  energia.type='number'
  energia.min='1'
  energia.max='10000'
  energia.required=true
  const id=klucz()
  przycisk(r,'Dodaj posiłek',async()=>{
    if(!energia.reportValidity())return 'Podaj liczbę całkowitą od 1 do 10 000.'
    await api('posilek',{data:d.data,pora:+pora.value,kcal:energia.valueAsNumber,klucz:id})
    await dalej()
    return 'Posiłek zapisany w dniu testowym.'
  },'glowny')
  const formularz=el(root,'details')
  el(formularz,'summary','Porcja z etykiety')
  el(formularz,'p','Wybierz porę powyżej. Wpisz masę porcji i wartości z etykiety na 100 g.')
  const pola={}
  for(const [n,opis] of Object.entries({gramy:'Porcja (g)',kcal:'Energia (kcal)',bialko:'Białko (g)',tluszcz:'Tłuszcz (g)',wegle:'Węglowodany (g)'})){
    const pole=el(el(formularz,'label',opis),'input')
    pole.type='number'
    pole.min=n==='gramy'?'1':'0'
    pole.max=n==='gramy'?'5000':n==='kcal'?'1000':'100'
    pole.step=n==='gramy'?'1':'any'
    pole.required=true
    pola[n]=pole
  }
  const numer=klucz()
  przycisk(formularz,'Zapisz porcję',async()=>{
    const dane={}
    for(const [n,pole] of Object.entries(pola)){
      if(!pole.reportValidity())return 'Sprawdź dane porcji.'
      dane[n]=pole.valueAsNumber
    }
    if(dane.bialko+dane.tluszcz+dane.wegle>100.00001)return 'Składniki przekraczają 100 g.'
    await api('porcja',{...dane,data:d.data,pora:+pora.value,klucz:numer})
    await dalej()
    return 'Porcja zapisana.'
  })
  const kuchnia=el(root,'section','','zapis')
  const zawartosc=el(kuchnia,'div','','kuchnia')
  przycisk(kuchnia,'Produkty, przepisy i cel',async()=>{
    await pokaz(await api('kuchnia',{}))
    kuchnia.scrollIntoView({block:'start'})
  })
  kuchnia.append(zawartosc)
  async function pokaz(k){
    zawartosc.replaceChildren()
    const dodaj=async q=>{
      const stan=await api('kuchnia',{...q,data:d.data,wersja:k.wersja})
      await pokaz(stan)
      raport.replaceChildren()
    }
    const pole=(r,nazwa,typ='text',max=60)=>{
      const x=el(el(r,'label',nazwa),'input')
      x.type=typ
      x.required=true
      if(typ==='number'){
        x.min=0
        x.max=max
        x.step='any'
      }else x.maxLength=max
      return x
    }
    el(zawartosc,'h3','Twój cel od dzisiaj')
    const cel=celEnergii(k,d.data)
    el(zawartosc,'p',cel?'Cel dzienny · '+cel+' kcal. Zapisano '+d.kcal+' kcal.':'Nie masz ustalonego celu.')
    const w=el(zawartosc,'div','','wiersz')
    const energia=pole(w,'Twój cel (kcal)','number',10000)
    energia.min=energia.step=1
    przycisk(w,'Zapisz cel',async()=>{
      if(!energia.reportValidity())return 'Sprawdź cel.'
      await dodaj({celKcal:energia.valueAsNumber})
      return 'Zapisano cel.'
    })
    if(cel)przycisk(w,'Wyłącz cel',()=>dodaj({celKcal:null}))
    const celDnia=celMakro(k,d.data)
    const cele=el(zawartosc,'div','','wiersz')
    const gramy=['Białko','Tłuszcz','Węglowodany'].map((n,i)=>{
      const x=pole(cele,n+' (g)','number',5000)
      x.step=x.min=1
      if(celDnia)x.value=celDnia[i]
      return x
    })
    przycisk(cele,'Zapisz makro',async()=>{
      if(!gramy.every(x=>x.reportValidity()))return 'Podaj cele w pełnych gramach.'
      await dodaj({celMakro:gramy.map(x=>x.valueAsNumber)})
      return 'Zapisano cele w gramach.'
    })
    if(celDnia){
      przycisk(cele,'Wyłącz cele w gramach',()=>dodaj({celMakro:null}))
      el(zawartosc,'p','Cel dzienny w gramach · '+sklad(celDnia))
      if(d.lista.length&&d.porcje===d.lista.length)el(zawartosc,'p','Zapisano dziś · '+sklad(d.makro))
      else el(zawartosc,'p',d.lista.length?'Nie wszystkie wpisy zawierają skład.':'Brak wpisów do porównania.')
    }
    const produkt=el(zawartosc,'details')
    let produktId
    const naglowek=el(produkt,'summary','Dodaj produkt z etykiety')
    el(produkt,'p','Wartości na 100 g')
    const r=el(produkt,'div','','wiersz')
    const nazwa=pole(r,'Nazwa produktu')
    const skladniki=['Energia (kcal)','Białko (g)','Tłuszcz (g)','Węglowodany (g)'].map((n,i)=>pole(r,n,'number',i?100:1000))
    const zapisProduktu=przycisk(r,'Zapisz produkt',async()=>{
      if(!nazwa.value.trim()||skladniki.some(x=>!x.reportValidity()))return 'Podaj nazwę i skład.'
      const [kcal,bialko,tluszcz,wegle]=skladniki.map(x=>x.valueAsNumber)
      if(bialko+tluszcz+wegle>100.00001)return 'Składniki przekraczają 100 g.'
      if(k.produkty.some(x=>x.id!==produktId&&x.title.toLowerCase()===nazwa.value.trim().toLowerCase()))return 'Masz już taki produkt.'
      await dodaj({title:nazwa.value.trim(),kcal,bialko,tluszcz,wegle,...(produktId?{produktId}:{})})
      return produktId?'Zmieniono etykietę. Wcześniejsze porcje i przepisy zachowały wartości.':'Zapisano produkt.'
    })
    const anulujProdukt=przycisk(r,'Anuluj edycję produktu',()=>pokaz(k))
    anulujProdukt.hidden=true
    if(!k.produkty.length){
      el(zawartosc,'p','Zacznij od produktu, aby ułożyć własny przepis.')
      return
    }
    const przepis=el(zawartosc,'details')
    el(przepis,'summary','Ułóż przepis')
    const tytul=pole(przepis,'Nazwa przepisu')
    const instrukcja=pole(przepis,'Przygotowanie (opcjonalnie)','text',500)
    instrukcja.required=false
    const listaPol=el(przepis,'div')
    const czesci=new Map()
    let przepisId
    const zgoda=el(przepis,'label')
    const przelicz=el(zgoda,'input')
    przelicz.type='checkbox'
    zgoda.append(' Przelicz przepis z aktualnych etykiet. Zapisane porcje pozostaną bez zmian.')
    zgoda.hidden=true
    function skladnik(sklad){
      if(czesci.size>=20)return 'Maksymalnie 20 składników.'
      const r=el(listaPol,'div','','wiersz')
      const wybor=lista(r,'Produkt',k.produkty.map(x=>[x.id,x.title]))
      const masa=pole(r,'Masa (g)','number',5000)
      masa.min=masa.step=1
      if(sklad?.item){
        wybor.value=String(sklad.id??k.produkty.find(p=>p.title===sklad.item)?.id)
        masa.value=sklad.gramy
      }
      czesci.set(r,{wybor,masa})
      przycisk(r,'Pomiń',()=>{
        czesci.delete(r)
        r.remove()
      })
    }
    skladnik()
    przycisk(przepis,'Anuluj zmiany',()=>pokaz(k))
    przycisk(przepis,'Kolejny składnik',skladnik)
    przycisk(przepis,'Zapisz przepis',async()=>{
      const title=tytul.value.trim()
      if(!title||!czesci.size)return 'Podaj nazwę i składniki.'
      if(k.przepisy.some(x=>x.id!==przepisId&&x.title.toLowerCase()===title.toLowerCase()))return 'Masz już taki przepis.'
      const ingredients=[]
      for(const {wybor,masa} of czesci.values()){
        if(!masa.reportValidity())return 'Sprawdź masę składników.'
        ingredients.push({id:Number(wybor.value),gramy:masa.valueAsNumber})
      }
      if(ingredients.reduce((s,x)=>s+x.gramy,0)>5000)return 'Łączna masa przekracza 5 kg.'
      if(!zgoda.hidden&&!przelicz.checked)return 'Potwierdź przeliczenie z nowych etykiet.'
      await dodaj({title,ingredients,instrukcja:instrukcja.value.trim(),...(przepisId?{przepisId}:{}),
        ...(zgoda.hidden?{}:{przelicz:true})})
      return 'Zapisano przepis.'
    })
    el(zawartosc,'h3','Moje produkty i przepisy')
    const filtr=pole(zawartosc,'Szukaj po nazwie lub składnikach','search')
    filtr.required=false
    const ulubione=(k.ulubione??[]).filter(f=>f.rodzaj==='reczny').map(f=>k.przepisy.find(x=>x.id===f.przepis_id)).filter(Boolean)
    const tylko=el(el(zawartosc,'label','Tylko ulubione przepisy ('+ulubione.length+')'),'input')
    tylko.type='checkbox'
    tylko.onchange=szukaj
    const wyniki=el(zawartosc,'div','','katalog')
    function szukaj(){
      wyniki.replaceChildren()
      const wszystkie=tylko.checked?ulubione:[...k.przepisy,...k.produkty]
      const pasuja=filtr.value.trim()?globalThis.BM_SZUKAJ.szukajPrzepisow(wszystkie,filtr.value).map(w=>w.p):wszystkie
      if(!pasuja.length)el(wyniki,'p','Brak pasujących pozycji.')
      if(pasuja.length>20)el(wyniki,'p','Pierwsze 20 wyników. Doprecyzuj wyszukiwanie.')
      for(const x of pasuja.slice(0,20)){
        const d=el(wyniki,'details')
        el(d,'summary',x.title+' · '+Number(x.kcal.toFixed(2))+' kcal / 100 g')
        if(x.ingredients){
          const jest=ulubione.includes(x)
          przycisk(d,jest?'Usuń z ulubionych':'Dodaj do ulubionych',async()=>{
            await dodaj({rodzaj:'reczny',przepis_id:x.id,ulubiony:!jest})
            return jest?'Usunięto z ulubionych.':'Dodano do ulubionych.'
          })
          for(const y of x.ingredients)el(d,'p',y.item+' · '+y.gramy+' g')
          el(d,'p',x.instrukcja)
          if(x.zmianaEtykiety)el(d,'p','Zmieniono etykietę składnika. Ten przepis nadal korzysta z poprzednich wartości.')
          przycisk(d,'Zmień przepis',()=>{
            przepisId=x.id
            zgoda.hidden=!x.zmianaEtykiety
            przelicz.checked=false
            tytul.value=x.title
            instrukcja.value=x.instrukcja
            czesci.clear()
            listaPol.replaceChildren()
            x.ingredients.forEach(skladnik)
            przepis.querySelector('summary').textContent='Edytujesz przepis · '+x.title
            przepis.open=true
            tytul.focus()
            return 'Zapisane porcje zachowają dotychczasowe wartości.'
          })
          el(el(d,'p'),'small','Masa składników przed przygotowaniem · '+x.gramy+' g')
        }
        if(!x.ingredients)przycisk(d,'Zmień produkt',()=>{
          produktId=x.id
          naglowek.textContent='Edytujesz produkt · '+x.title
          nazwa.value=x.title
          const dane=[x.kcal,x.bialko,x.tluszcz,x.wegle]
          skladniki.forEach((v,i)=>{v.value=dane[i]})
          zapisProduktu.textContent='Zapisz etykietę'
          anulujProdukt.hidden=false
          produkt.open=true
          nazwa.focus()
          return 'Zmiana dotyczy przyszłych porcji. Przepisy możesz później przeliczyć osobno.'
        })
        const {kcal,bialko,tluszcz,wegle}=x
        el(d,'p','Na 100 g · '+sklad([bialko,tluszcz,wegle]))
        if(x.gramy){
          const porcja=skladPorcji(x.gramy,kcal,[bialko,tluszcz,wegle])
          const razem=porcja.dziesiate.map(n=>n/10)
          el(d,'p','Cały przepis · '+porcja.energia+' kcal · '+sklad(razem))
        }
        przycisk(d,'Wstaw do porcji',()=>{
          for(const [n,v] of Object.entries({kcal,bialko,tluszcz,wegle,gramy:x.gramy??100}))pola[n].value=v
          formularz.open=true
          formularz.scrollIntoView({block:'center'})
          return 'Wybierz porę, sprawdź masę i zapisz porcję.'
        })
      }
    }
    filtr.oninput=szukaj
    szukaj()
  }
  podsumowanie(d,root,el)
  const archiwum=el(root,'section','','zapis')
  el(archiwum,'h2','Archiwum posiłków')
  const dzien=el(el(archiwum,'label','Data według czasu polskiego'),'input')
  dzien.type='date'
  dzien.max=d.data
  dzien.min='1000-01-01'
  dzien.required=true
  dzien.value=new Date(Date.parse(d.data+'T00:00:00Z')-86400000).toISOString().slice(0,10)
  const wynik=el(archiwum,'div')
  wynik.setAttribute('aria-live','polite')
  dzien.oninput=()=>wynik.replaceChildren()
  przycisk(archiwum,'Pokaż posiłki',async()=>{
    wynik.replaceChildren()
    if(!dzien.reportValidity())return 'Wybierz prawidłowy dzień do dzisiaj.'
    const zapis=await api('posilkiDnia',{data:dzien.value})
    if(zapis.data!==dzien.value)throw Error('409')
    el(wynik,'h3',zapis.data+' · tylko odczyt')
    podsumowanie(zapis,wynik,el)
    for(const w of zapis.lista){
      if(w.makro&&document.documentElement.hasAttribute('data-lokalnie'))continue
      przycisk(wynik,'Wstaw na dziś · '+w.pora+' · '+w.kcal+' kcal'+(w.makro?' · '+w.gramy+' g':''),async()=>{
        const dane=w.makro?await api('etykietaPorcji',{data:zapis.data,nr:w.nr}):null
        if(dzien.value!==zapis.data||!wynik.isConnected)return
        pora.value=d.posilki.indexOf(w.pora)
        formularz.open=!!dane
        if(dane)for(const [n,p] of Object.entries(pola))p.value=dane[n]
        else energia.value=w.kcal
        ;(dane?pola.gramy:energia).focus()
        return 'Sprawdź dane i zatwierdź nowy wpis. Archiwum pozostaje bez zmian.'
      })
    }
    wynik.scrollIntoView({block:'nearest'})
  })
  archiwum.append(wynik)
  const tydzien=el(root,'section','','zapis')
  el(tydzien,'h2','Bilans 7 dni')
  const sterowanie=el(tydzien,'div','','wiersz')
  const doDnia=el(el(sterowanie,'label','Ostatni dzień okresu'),'input')
  doDnia.type='date'
  doDnia.min='1000-01-07'
  doDnia.max=doDnia.value=d.data
  doDnia.required=true
  const raport=el(tydzien,'div')
  raport.setAttribute('aria-live','polite')
  doDnia.oninput=()=>raport.replaceChildren()
  async function podsumuj(){
    raport.replaceChildren()
    if(!doDnia.reportValidity())return 'Wybierz dzień do dzisiaj.'
    const data=doDnia.value
    const b=await api('tydzienPosilkow',{data})
    if(b.dni.length!==7||b.dni.at(-1)?.data!==data)throw Error('409')
    const k=await api('kuchnia',{})
    if(!root.isConnected||data!==doDnia.value)return
    const energia=porownajEnergie(k,b.dni)
    el(raport,'p',b.dni[0].data+' do '+data)
    const ile=b.dni.filter(x=>x.wpisy).length
    el(raport,'h3','Dni z wpisami · '+ile+' z 7')
    el(raport,'strong',b.wpisy?'Zapisana energia · '+b.kcal+' kcal':'Brak wpisów w tym okresie.')
    if(b.makro)el(raport,'p','Skład z etykiet ('+b.porcje+' z '+b.wpisy+') · '+sklad(b.makro))
    if(energia.ile)el(raport,'p','Dni z wpisem i celem · '+energia.ile+' · Zapisano '+energia.zapis+' kcal · Suma celów '+energia.cel+' kcal')
    if(energia.puste)el(raport,'p','Pominięte dni z celem bez wpisu · '+energia.puste)
    const zgodne=porownajMakro(k,b.dni)
    if(zgodne.ile+zgodne.braki+zgodne.puste){
      el(raport,'p','Dni z celem i pełnym składem · '+zgodne.ile+' · Niepełny skład · '+zgodne.braki+' · Brak wpisów · '+zgodne.puste)
      if(zgodne.ile){
        el(raport,'p','Suma celów za dni z pełnym składem · '+sklad(zgodne.cel))
        el(raport,'p','Zapisano w tych dniach · '+sklad(zgodne.zapis))
      }
    }
    for(const w of b.dni){
      const r=el(raport,'div','','linia dzien-jedzenia')
      el(r,'span',dzienPl(w.data))
      const cel=celEnergii(k,w.data)
      if(cel)el(r,'span','Cel · '+cel+' kcal')
      el(r,'strong',w.kcal===null?'Brak wpisów':w.kcal+' kcal')
    }
    raport.scrollIntoView({block:'start'})
  }
  przycisk(sterowanie,'Podsumuj tydzień',podsumuj)
  przycisk(sterowanie,'7 dni wcześniej',()=>{
    if(!doDnia.reportValidity())return 'Wybierz prawidłowy dzień.'
    if(doDnia.value<'1000-01-14')return 'Brak wcześniejszego pełnego tygodnia.'
    doDnia.stepDown(7)
    return podsumuj()
  })
  przycisk(sterowanie,'Do dzisiaj',()=>{
    doDnia.value=d.data
    return podsumuj()
  })
  tydzien.append(raport)
}

const sklad=m=>['Białko','Tłuszcz','Węglowodany'].map((n,i)=>n+' '+m[i].toLocaleString('pl-PL')+' g').join(' · ')
function podsumowanie(d,root,el){
  for(const w of d.lista){
    el(root,'p',w.pora+' · '+w.kcal+' kcal')
    if(w.makro)el(root,'small',w.gramy+' g'+(d.porcje>1?' · '+sklad(w.makro):' · z etykiety'))
  }
  if(d.makro)el(root,'p','Skład z etykiet ('+d.porcje+' z '+d.lista.length+') · '+sklad(d.makro))
  el(root,'strong',d.lista.length?'Razem · '+d.kcal+' kcal':'Brak posiłków. Dzień '+d.data+'.')
}
