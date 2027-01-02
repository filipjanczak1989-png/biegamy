// O którym biegu jest rozmowa. Kontekst ma konto, bieg i wersję. Sprawdza się go przed każdą odpowiedzią, bo bieg mógł się zmienić w innej karcie.
// Nigdy nie wybieramy „ostatniego treningu”, gdy człowiek patrzy na wskazany. Gdy nie wiadomo, pytamy.
export const KONTRAKT_KONTEKSTU='biegamy-kontekst-biegu-v1'
export const nowyKontekst=({osoba,widz=osoba,relacja=null,wpis,zgody={}})=>{if(!osoba||!wpis)throw TypeError('Kontekst wymaga osoby i biegu.');return Object.freeze({kontrakt:KONTRAKT_KONTEKSTU,osoba,widz,relacja,klucz:wpis.dostawca+'/'+wpis.id,wersja:wpis.wersja??wpis.rewizja??1,zgody:odcisk(zgody)})}
const odcisk=z=>['model','sport','zdrowie','historia'].map(k=>z[k]===true?1:0).join('')
// stan: to, co widać teraz. {osoba, widz, relacja, zgody, wpis|null, usuniety?, prywatny?, poprawiaDuplikat?: klucz}
export function sprawdzKontekst(k,stan){
  const nie=(powod,zdanie)=>({wazny:false,powod,zdanie})
  if(!k)return nie('brak','Otwórz bieg, o który pytasz.')
  if(stan.widz!==k.widz||stan.osoba!==k.osoba)return nie('konto','To był bieg z innego konta. Otwórz swój.')
  if((stan.relacja??null)!==k.relacja)return nie('relacja','Zmienił się trener albo klub, więc zaczynamy od nowa.')
  if(stan.usuniety||!stan.wpis)return nie('usunięty','Tego biegu nie ma już w dzienniku.')
  const w=stan.wpis,klucz=w.dostawca+'/'+w.id
  if(klucz!==k.klucz)return nie('inny bieg','Patrzysz teraz na inny bieg. Zaczynam od niego.')
  if(stan.prywatny&&k.widz!==k.osoba)return nie('prywatny','Ten bieg jest prywatny.')
  if((w.wersja??w.rewizja??1)!==k.wersja)return nie('wersja','Ten bieg został poprawiony. Liczę go od nowa.')
  if(odcisk(stan.zgody??{})!==k.zgody)return nie('zgody','Zmieniły się Twoje zgody. Zaczynam od nowa bez wcześniejszych wyników.')
  return {wazny:true}
}
// Pamięć analiz: jedna na kartę. Klucz ma wszystko, od czego zależy wynik. Cofnięcie zgody, wylogowanie i poprawka usuwają wpisy, a nie tylko je omijają.
export function pamiecAnaliz({limit=20}={}){
  const m=new Map,licznik={trafienia:0,liczenia:0,usuniete:0},kl=k=>[k.osoba,k.widz,k.relacja??'',k.klucz,k.wersja,k.zgody].join('\u0001'),usun=f=>{let n=0;for(const [a,x] of m)if(f(x.k)){m.delete(a);n++}licznik.usuniete+=n;return n}
  return {licznik,wez(k,licz){const a=kl(k);if(m.has(a)){licznik.trafienia++;const x=m.get(a);m.delete(a);m.set(a,x);return x.w}usun(x=>x.osoba===k.osoba&&x.klucz===k.klucz&&(x.wersja!==k.wersja||x.zgody!==k.zgody));licznik.liczenia++;const w=licz();m.set(a,{k,w});if(m.size>limit)m.delete(m.keys().next().value);return w},
    poprawiono:(osoba,klucz)=>usun(x=>x.osoba===osoba&&x.klucz===klucz),cofnietoZgode:osoba=>usun(x=>x.osoba===osoba),wylogowano:()=>usun(()=>true),zakonczonoRelacje:(osoba,relacja)=>usun(x=>x.osoba===osoba&&x.relacja===relacja),rozmiar:()=>m.size}
}
// Po cofnięciu zgody na zdrowie znika wszystko, co z tętna policzono, także w skrótach, porównaniach i wątku rozmowy.
export function bezZdrowia({raport,plan=null,historia=null,watek=null}){
  const zdr=new Set(raport.fakty.filter(f=>f.zgoda==='zdrowie').map(f=>f.id)),brak={stan:'brak zgody',powod:'nie masz zgody na dane o tętnie'},czysc=l=>l.filter(f=>f.zgoda!=='zdrowie')
  const r={...raport,fakty:czysc(raport.fakty),braki:raport.braki.filter(b=>!zdr.has(b.id)),tetno:brak,jakosc:{...raport.jakosc,tetno:'brak'},momenty:raport.momenty.filter(m=>m.zgoda!=='zdrowie'),
    tempo:raport.tempo.odcinki?JSON.parse(JSON.stringify(raport.tempo,(k,v)=>k==='tetno'?null:v)):raport.tempo,trasa:{...raport.trasa,tetno:undefined,podbiegi:raport.trasa.podbiegi.map(x=>({...x,tetno:null})),zbiegi:raport.trasa.zbiegi.map(x=>({...x,tetno:null})),...(raport.trasa.plaskie?{plaskie:raport.trasa.plaskie.map(x=>({...x,tetno:null}))}:{}),najwiekszy:raport.trasa.najwiekszy?{...raport.trasa.najwiekszy,tetno:null}:raport.trasa.najwiekszy},
    ...(raport.wysilek?{wysilek:{...raport.wysilek,ztetna:undefined,...(raport.wysilek.z==='tętno'?{z:null,ocena:null}:{}),lista:raport.wysilek.lista.map(x=>({...x,tetno:null}))}}:{}),...(raport.czesci?{czesci:{...raport.czesci,bloki:raport.czesci.bloki.map(x=>({...x,tetno:null})),glowna:{...raport.czesci.glowna,tetno:null}}}:{}),...(raport.przerwy?{przerwy:{...raport.przerwy,spadek:null}}:{}),
    powtorzenia:raport.powtorzenia?JSON.parse(JSON.stringify({...raport.powtorzenia,fakty:[],pytania:[]},(k,v)=>['tetno','tetnoKonca','spadek','spadekMinuta'].includes(k)?null:v)):null}
  return {raport:r,plan,historia:historia?{...historia,fakty:czysc(historia.fakty)}:null,watek:watek?{...watek,ostatni:watek.ostatni?{...watek.ostatni,fakty:watek.ostatni.fakty.filter(id=>!/tetn|stref|dryf/.test(id)),momenty:watek.ostatni.momenty.filter(id=>!/tetn/.test(id))}:null}:null}
}
// Skrót analizy do dziennika osoby na tym urządzeniu. Bez współrzędnych i bez próbek, więc ekran wraca bez ponownego wczytywania pliku.
export const skrotAnalizy=(raport,{zdrowie=false}={})=>{const r=zdrowie?raport:bezZdrowia({raport}).raport;return JSON.parse(JSON.stringify(r,(k,v)=>['lat','lon','probki'].includes(k)?undefined:v))}
