// Jedyny adapter zewnętrznego manifestu. Bez adresów do pobierania kodu od wydawcy.
const hex=/^[0-9a-f]{64}$/
export function zatwierdzone(m){
  if(m?.schema!==1||m.channel!=='personal-alpha'||m.approved!==true||
    typeof m.version!=='string'||!/^1\.\d{1,5}\.\d{1,5}$/.test(m.version)||
    !Number.isSafeInteger(m.sequence)||m.sequence<1||
    ![m.api,m.minClient,m.maxClient].every(x=>Number.isSafeInteger(x)&&x>=1)||
    m.minClient>m.maxClient||!Array.isArray(m.changes)||!m.changes.length||m.changes.length>10||
    m.changes.some(v=>typeof v!=='string'||!v.trim()||v.length>220)||
    (m.rollback!==undefined&&typeof m.rollback!=='boolean'))throw Error('Nieprawidłowe lub niezatwierdzone wydanie.')
  const {schema,channel,version,sequence,api,minClient,maxClient,changes,approved,rollback=false}=m
  const opis={schema,channel,version,sequence,api,minClient,maxClient,changes,approved,rollback}
  if(m.sha!==undefined||m.database!==undefined){
    const d=m.database
    if(typeof m.sha!=='string'||!/^[a-f0-9]{40}$/.test(m.sha)||d?.read!=='director-iii'||d.write!==d.read||d.migration!=='none')
      throw Error('Nieznany kod Git lub niezgodna baza. Nie zmieniono wydania.')
    opis.sha=m.sha
    opis.database={read:d.read,write:d.write,migration:d.migration}
  }
  return opis
}
export const zgodne=(m,api)=>api>=m.minClient&&api<=m.maxClient
export function sprawdz(m,current){
  const dane=zatwierdzone(m)
  if(typeof m.build!=='string'||!hex.test(m.build)||!m.files||Array.isArray(m.files)||
    !['/panel.mjs','/styl.css','/mobile.mjs','/mobile.css','/kontrakt.mjs'].every(f=>Object.hasOwn(m.files,f))||
    Object.keys(m.files).length>600||
    Object.entries(m.files).some(([p,h])=>p!=='/postac/rysunek.html'&&!/^\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(?:css|mjs|js)$/.test(p)||typeof h!=='string'||!hex.test(h)))
    throw Error('Niepełny wykaz składników.')
  if(current.sha&&(!dane.sha||m.sequence===current.sequence&&m.sha!==current.sha))throw Error('Niezgodny identyfikator Git.')
  if(!zgodne(m,m.api))throw Error('Wydanie nie pasuje do API.')
  if(m.sequence<current.sequence||m.sequence===current.sequence&&m.build!==current.build)
    throw Error('Niespójna kolejność wydań. Sprawdź serwer.')
  if(m.sequence>current.sequence&&!m.rollback&&m.version.localeCompare(current.version,'en',{numeric:true})<=0)
    throw Error('Brak zatwierdzenia powrotu do wcześniejszej wersji.')
  return {...dane,build:m.build,files:m.files}
}
export async function zweryfikuj(m,pobierz,postep=()=>{},{signal,limit=10000}={}){
  const lista=Object.entries(m.files),ile=lista.length
  let gotowe=0,pobrane=0,hashMs=0,koniecPobierania=0,zegar
  const start=performance.now()
  const partia=new AbortController()
  const anuluj=()=>partia.abort(Error('Anulowano. Poprzednia wersja pozostaje w otwartej karcie.'))
  const czekaj=()=>{
    clearTimeout(zegar)
    zegar=setTimeout(()=>partia.abort(Error('Brak postępu. Sprawdź połączenie i ponów pobieranie.')),limit)
  }
  if(signal?.aborted)throw Error('Anulowano.')
  signal?.addEventListener('abort',anuluj,{once:true})
  czekaj()
  // Ograniczony równoległy odczyt. Pamięć podręczna nie dostaje aplikacji ani danych osoby.
  async function kolejny(){
    while(lista.length&&!partia.signal.aborted){
      const [f,hash]=lista.pop()
      const r=await pobierz('/alpha/v/'+m.build+f,partia.signal)
      if(r.status===503)throw Error('Serwer plików niedostępny (HTTP 503). Ponów później.')
      if(r.status!==200||!r.headers.get('content-type')?.includes(f.endsWith('.html')?'text/html':f.endsWith('.css')?'text/css':'javascript'))throw Error('Brak składnika wydania.')
      const dane=await r.arrayBuffer()
      koniecPobierania=performance.now()-start
      pobrane++
      const t=performance.now()
      const digest=await crypto.subtle.digest('SHA-256',dane)
      hashMs+=performance.now()-t
      if(partia.signal.aborted)throw partia.signal.reason
      if(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')!==hash)
        throw Error('Pliki pochodzą z różnych wydań.')
      czekaj()
      postep(++gotowe,ile,pobrane)
    }
  }
  try{await Promise.all(Array.from({length:5},kolejny))}
  catch(e){
    if(partia.signal.aborted)throw partia.signal.reason
    partia.abort()
    throw e
  }finally{clearTimeout(zegar);signal?.removeEventListener('abort',anuluj)}
  return {pliki:gotowe,pobieranieMs:Math.round(koniecPobierania),shaSumaMs:Math.round(hashMs),razemMs:Math.round(performance.now()-start)}
}

// Ochrona kontroli w otwartej karcie C. Nie zastępuje rejestru wydań operatora.
export function kolejnosc(m,store){
  if(!m.sha)return
  const key='one-alpha-kolejnosc'
  const ostatni=JSON.parse(store.getItem(key)||'null')
  if(ostatni&&(m.sequence<ostatni.sequence||m.sequence===ostatni.sequence&&m.build!==ostatni.build))
    throw Error('Serwer zwrócił starszy zestaw. Sprawdź kanał aktualizacji.')
  store.setItem(key,JSON.stringify({sequence:m.sequence,build:m.build}))
}

// Od 1.3.4 zapisujemy do 11 pól. Starszy czytnik akceptuje najwyżej 7.
// Nie sprawdzamy, czy na urządzeniu jest szkic innej osoby.
export function ostrzezenieSzkicu({rollback,version}){
  if(!rollback||version.localeCompare('1.3.4','en',{numeric:true})>=0)return ''
  return 'Wersja '+version+' nie otworzy rozszerzonego szkicu biegu z odcinkami, tempem lub czasem w ruchu. Możesz utracić niezapisane dane. Dokończ biegi przed powrotem.'
}
