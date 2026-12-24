import {sprawdzMikro,mikroPrzepisu} from './mikro.mjs'
export const posilki=['Śniadanie','Obiad','Kolacja','Przekąska']
function sprawdz(ok,kod=400){
  if(!ok)throw Object.assign(Error(String(kod)),{kod})
}
export function skladPorcji(gramy,kcal,makro){
  return {energia:Math.round(kcal*gramy/100),dziesiate:makro.map(x=>Math.round(x*gramy/10))}
}
function sprawdzEtykiete(q){
  sprawdz(Number.isFinite(q.kcal)&&q.kcal>=0&&q.kcal<=1000)
  const makro=[q.bialko,q.tluszcz,q.wegle]
  sprawdz(makro.every(x=>Number.isFinite(x)&&x>=0)&&makro.reduce((s,x)=>s+x,0)<=100.00001)
  return makro
}
export function sprawdzPosilek(typ,q,data){
  sprawdz(q.data===data,409)
  sprawdz(Number.isInteger(q.pora)&&posilki[q.pora]&&typeof q.klucz==='string'&&/^[a-f0-9]{32}$/.test(q.klucz))
  if(typ==='posilek'){
    sprawdz(Object.keys(q).length===4&&Number.isInteger(q.kcal)&&q.kcal>0&&q.kcal<=10000)
    return {pora:posilki[q.pora],kcal:q.kcal}
  }
  sprawdz(typ==='porcja'&&Object.keys(q).length===8&&Number.isInteger(q.gramy)&&q.gramy>0&&q.gramy<=5000)
  const makro=sprawdzEtykiete(q)
  const kcal=skladPorcji(q.gramy,q.kcal,makro).energia
  sprawdz(kcal<=10000)
  return {pora:posilki[q.pora],kcal,etykieta:[q.gramy,q.kcal,...makro]}
}
export function przelicz(wiersze){
  const suma=[0,0,0]
  let porcje=0
  const lista=wiersze.map(({etykieta,...wynik})=>{
    sprawdz(posilki.includes(wynik.pora)&&Number.isInteger(wynik.kcal)&&wynik.kcal>=0&&wynik.kcal<=10000,503)
    if(etykieta!==undefined){
      sprawdz(Array.isArray(etykieta)&&etykieta.length===5,503)
      const [gramy,kcal,...makro]=etykieta
      sprawdz(Number.isInteger(gramy)&&gramy>0&&gramy<=5000&&Number.isFinite(kcal)&&kcal>=0&&kcal<=1000,503)
      sprawdz(makro.every(x=>Number.isFinite(x)&&x>=0)&&makro.reduce((s,x)=>s+x,0)<=100.00001,503)
      const porcja=skladPorcji(gramy,kcal,makro)
      sprawdz(porcja.energia===wynik.kcal,503)
      wynik.gramy=gramy
      wynik.makro=porcja.dziesiate.map((dziesiate,i)=>{
        suma[i]+=dziesiate
        return dziesiate/10
      })
      porcje++
    }
    return wynik
  })
  return {lista,makro:porcje?suma.map(x=>x/10):null,porcje,kcal:lista.reduce((s,w)=>s+w.kcal,0)}
}

// Archiwum przyjmuje wyłącznie dzień kalendarza polskiego, bez czasu i bez identyfikatora osoby.
export function dataPosilkow(q,dzis){
  sprawdz(q&&Object.keys(q).length===1&&typeof q.data==='string'&&/^[1-9]\d{3}-\d{2}-\d{2}$/.test(q.data))
  const ms=Date.parse(q.data+'T00:00:00Z')
  sprawdz(Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===q.data&&q.data<=dzis)
  return q.data
}

// Siedem polskich dat kalendarzowych. UTC służy wyłącznie do przesunięć pełnych dat.
export function dniPosilkow(q,dzis){
  const koniec=dataPosilkow(q,dzis)
  const ms=Date.parse(koniec+'T00:00Z')
  const dni=Array.from({length:7},(_,i)=>new Date(ms-(6-i)*86400000).toISOString().slice(0,10))
  sprawdz(dni[0]>='1000-01-01')
  return dni
}
export function bilansPosilkow(daty,wyniki){
  sprawdz(daty.length===7&&wyniki.length===7,503)
  const suma=[0,0,0]
  let wpisy=0,porcje=0,kcal=0
  const dni=daty.map((data,i)=>{
    const d=wyniki[i]
    sprawdz(d?.data===data&&Array.isArray(d.lista)&&Number.isSafeInteger(d.kcal)&&d.kcal>=0,503)
    sprawdz(Number.isInteger(d.porcje)&&d.porcje>=0&&d.porcje<=d.lista.length,503)
    wpisy+=d.lista.length
    porcje+=d.porcje
    kcal+=d.kcal
    if(d.porcje){
      sprawdz(Array.isArray(d.makro)&&d.makro.length===3&&d.makro.every(x=>Number.isFinite(x)&&x>=0),503)
      d.makro.forEach((g,j)=>suma[j]+=Math.round(g*10))
    }
    return {data,wpisy:d.lista.length,porcje:d.porcje,makro:d.makro??null,kcal:d.lista.length?d.kcal:null}
  })
  return {dni,wpisy,porcje,kcal:wpisy?kcal:null,makro:porcje?suma.map(x=>x/10):null}
}

// Własny katalog zawodnika. Przepis zachowuje wartości z momentu utworzenia.
export function kuchnia(stan,q,dzis){
  const k=stan??{wersja:0,produkty:[],przepisy:[],cele:[]}
  sprawdz(Number.isSafeInteger(k.wersja)&&['produkty','przepisy','cele'].every(n=>Array.isArray(k[n])),503)
  if(q&&Object.keys(q).length===0)return k
  sprawdz(q&&q.data===dzis,409)
  const pola=s=>sprawdz(Object.keys(q).sort().join()===('data,wersja,'+s).split(',').sort().join())
  const klucz=JSON.stringify(Object.entries(q).sort(([a],[b])=>a.localeCompare(b)))
  if(q.wersja===k.wersja-1&&klucz===k.ostatni)return k
  sprawdz(q.wersja===k.wersja,409)
  const nowy={...k,wersja:k.wersja+1,ostatni:klucz}
  if(q.ulubiony!==undefined){
    pola('ulubiony,przepis_id,rodzaj')
    sprawdz(q.rodzaj==='reczny'&&typeof q.ulubiony==='boolean'&&k.przepisy.some(x=>x.id===q.przepis_id))
    const {rodzaj,przepis_id}=q
    const pozostale=(k.ulubione??[]).filter(f=>f.rodzaj!==rodzaj||f.przepis_id!==przepis_id)
    nowy.ulubione=q.ulubiony?[{rodzaj,przepis_id},...pozostale]:pozostale
    return nowy
  }
  if(q.usun!==undefined){
    pola('usun,rodzaj')
    sprawdz(['produkt','przepis'].includes(q.rodzaj))
    const czego=q.rodzaj==='produkt'?'produkty':'przepisy',ten=k[czego].find(x=>x.id===q.usun)
    sprawdz(ten,409)
    // Produkt z przepisu zostaje, dopóki przepis z niego korzysta. Zapisane porcje nie zależą od kuchni.
    if(q.rodzaj==='produkt')sprawdz(!k.przepisy.some(p=>p.ingredients.some(x=>x.id===ten.id||x.id==null&&x.item===ten.title)),409)
    nowy[czego]=k[czego].filter(x=>x!==ten)
    if(q.rodzaj==='przepis')nowy.ulubione=(k.ulubione??[]).filter(f=>f.przepis_id!==ten.id)
    return nowy
  }
  if(q.celMakro!==undefined){
    pola('celMakro')
    const m=q.celMakro
    sprawdz(m===null||Array.isArray(m)&&m.length===3&&[...m].every(x=>Number.isSafeInteger(x)&&x>0&&x<=5000))
    nowy.celeMakro=[...(k.celeMakro??[]),{data:dzis,gramy:m?.slice()??null}]
    return nowy
  }
  if(q.celKcal!==undefined){
    pola('celKcal')
    sprawdz(q.celKcal===null||Number.isInteger(q.celKcal)&&q.celKcal>=1&&q.celKcal<=10000)
    nowy.cele=[...k.cele,{data:dzis,kcal:q.celKcal}]
    return nowy
  }
  sprawdz(typeof q.title==='string'&&q.title.trim()===q.title&&q.title.length>=1&&q.title.length<=60&&!/[\x00-\x1f]/.test(q.title))
  const pole=q.ingredients===undefined?'produkty':'przepisy'
  const produkt=pole==='produkty'
  const id=produkt?q.produktId:q.przepisId
  const zmiana=id!==undefined
  const stary=zmiana?k[pole].find(x=>x.id===id):null
  if(zmiana)sprawdz(stary,409)
  sprawdz((zmiana||k[pole].length<500)&&!k[pole].some(x=>x.id!==id&&x.title.toLowerCase()===q.title.toLowerCase()),409)
  const wpis={title:q.title,id:nowy.wersja}
  if(pole==='produkty'){
    pola('title,kcal,bialko,tluszcz,wegle'+(zmiana?',produktId':'')+(q.mikro===undefined?'':',mikro'))
    const {kcal,bialko,tluszcz,wegle}=q
    sprawdzEtykiete(q)
    const mikro=q.mikro===undefined?null:sprawdzMikro(q.mikro,q)
    Object.assign(wpis,{kcal,bialko,tluszcz,wegle,...(mikro?{mikro}:{})})
  }else{
    const aktualizacja=stary?.zmianaEtykiety===true
    if(aktualizacja)sprawdz(q.przelicz===true,409)
    pola('title,ingredients,instrukcja'+(zmiana?',przepisId':'')+(aktualizacja?',przelicz':''))
    sprawdz(typeof q.instrukcja==='string'&&q.instrukcja.length<=500)
    sprawdz(Array.isArray(q.ingredients)&&q.ingredients.length>=1&&q.ingredients.length<=20)
    const suma={kcal:0,bialko:0,tluszcz:0,wegle:0}
    let masa=0
    wpis.ingredients=q.ingredients.map(x=>{
      sprawdz(x&&Object.keys(x).sort().join()==='gramy,id'&&Number.isInteger(x.gramy)&&x.gramy>0)
      const produkt=k.produkty.find(p=>p.id===x.id)
      sprawdz(produkt)
      masa+=x.gramy
      sprawdz(masa<=5000)
      for(const n of Object.keys(suma))suma[n]+=produkt[n]*x.gramy
      return {item:produkt.title,gramy:x.gramy,id:x.id}
    })
    for(const n of Object.keys(suma))wpis[n]=suma[n]/masa
    const mikro=mikroPrzepisu(wpis.ingredients,id=>k.produkty.find(p=>p.id===id))
    if(mikro)wpis.mikro=mikro
    wpis.instrukcja=q.instrukcja
    wpis.gramy=masa
  }
  // Dziennik przechowuje migawkę etykiety porcji, nigdy odwołanie do zmiennej receptury.
  if(zmiana&&produkt){
    wpis.id=q.produktId
    nowy.produkty=k.produkty.map(x=>x.id===wpis.id?wpis:x)
    // Starsze przepisy mogły przechowywać wyłącznie nazwę. Ustal powiązanie
    // przed zmianą nazwy, bez przeliczania zapisanych wartości odżywczych.
    if(['title','kcal','bialko','tluszcz','wegle'].some(n=>stary[n]!==wpis[n])||JSON.stringify(stary.mikro)!==JSON.stringify(wpis.mikro)){
      nowy.przepisy=k.przepisy.map(p=>{
        const dotyczy=x=>x.id===id||(x.id==null&&x.item===stary.title)
        if(!p.ingredients.some(dotyczy))return p
        return {...p,zmianaEtykiety:true,ingredients:p.ingredients.map(x=>dotyczy(x)?{...x,id}:x)}
      })
    }
  }else if(zmiana){
    wpis.id=q.przepisId
    nowy.przepisy=k.przepisy.map(x=>x.id===wpis.id?wpis:x)
  }else nowy[pole]=[...k[pole],wpis]
  return nowy
}
// Daty kalendarza YYYY-MM-DD. Zegar może się cofnąć, więc porządek
// zapisów rozstrzyga wyłącznie między korektami na ten sam dzień.
function obowiazujacyCel(wpisy,data){
  let cel
  for(const w of wpisy){
    if(w.data<=data&&(!cel||w.data>=cel.data))cel=w
  }
  return cel
}

export function celEnergii(k,data){
  return obowiazujacyCel(k.cele,data)?.kcal??null
}

export function celMakro(k,data){
  return obowiazujacyCel(k.celeMakro??[],data)?.gramy??null
}
// Sumy porównywalne tylko dla dni z celem i składem każdej zapisanej porcji.
export function porownajMakro(k,dni){
  const wynik={ile:0,braki:0,puste:0,cel:[0,0,0],zapis:[0,0,0]}
  for(const d of dni){
    const cel=celMakro(k,d.data)
    if(!cel)continue
    if(!d.wpisy)wynik.puste++
    else if(d.porcje!==d.wpisy||!d.makro)wynik.braki++
    else{
      wynik.ile++
      cel.forEach((g,i)=>{
        wynik.cel[i]+=g
        wynik.zapis[i]+=Math.round(10*d.makro[i])
      })
    }
  }
  wynik.zapis=wynik.zapis.map(x=>x/10)
  return wynik
}

export function porownajEnergie(k,dni){
  let ile=0,puste=0,zapis=0,cel=0
  const daty=new Set()
  for(const d of dni){
    sprawdz(!daty.has(d.data)&&Number.isSafeInteger(d.wpisy)&&d.wpisy>=0,503)
    daty.add(d.data)
    const kcal=celEnergii(k,d.data)
    if(kcal===null)continue
    if(!d.wpisy){
      sprawdz(d.kcal===null,503)
      puste++
      continue
    }
    sprawdz(Number.isSafeInteger(d.kcal)&&d.kcal>=0,503)
    ile++
    cel+=kcal
    zapis+=d.kcal
  }
  return {ile,puste,zapis:ile?zapis:null,cel:ile?cel:null}
}
