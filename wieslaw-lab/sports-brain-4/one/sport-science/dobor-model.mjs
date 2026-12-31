// Dobór narzędzi według nauczonych wag (Sports Brain IV). Zastępuje słownik z dobor.mjs w pierwszym wyborze; interfejs i zgody bez zmian.
// To mała regresja wieloklasowa na cechach zdania (cechy-doboru.mjs), policzona raz na zbiorach roboczych (odbior/ucz-dobor.mjs) i zapisana w wagi-doboru.json.
// Działa w pamięci procesu, bez sieci i bez modelu językowego; to samo zdanie zawsze daje to samo. Liczb nie liczy i nie zastępuje zgód: najpierw
// narzedziaDlaModelu odrzuca to, na co nie ma zgody, potem wybiera się z reszty.
import {readFileSync} from 'node:fs'
import {narzedziaDlaModelu} from './pakiet.mjs'
import {cechy} from './cechy-doboru.mjs'
export const KONTRAKT_DOBORU_4='biegamy-dobor-narzedzi-v2'
export const LIMIT_4=6,POKRYCIE=.95        // pakiet rośnie, aż wybrane narzędzia mają łącznie 95% prawdopodobieństwa, najwyżej do limitu
const W=JSON.parse(readFileSync(new URL('./wagi-doboru.json',import.meta.url),'utf8')),N=W.narzedzia,C=N.length,KAT=N.indexOf('(katalog)')
const wagi=new Map(Object.entries(W.cechy))      // cecha → [numer narzędzia, waga, numer, waga, …], wagi w setnych
export function prawdopodobienstwa(tekst,{poprzednie=null,wolne=null}={}){
  const s=new Float64Array(C)
  for(const [k,v] of cechy(tekst,{poprzednie})){const w=wagi.get(k);if(w)for(let i=0;i<w.length;i+=2)s[w[i]]+=v*w[i+1]/100}
  const l=[...s.keys()].filter(i=>!wolne||i===KAT||wolne.has(N[i])),m=Math.max(...l.map(i=>s[i])),e=l.map(i=>Math.exp(s[i]-m)),z=e.reduce((a,b)=>a+b,0)
  return l.map((i,j)=>({nazwa:N[i],p:e[j]/z})).sort((a,b)=>b.p-a.p||(a.nazwa<b.nazwa?-1:1))
}
const zdanie=n=>({name:n.name,description:n.description.split(/(?<=[.?])\s/)[0]})
// Narzędzie poprzedniej tury z rejestru: ostatnie obliczenie. Nazwa funkcji w rejestrze jest bez przedrostka kalkulator_.
export const ostatnieNarzedzie=rejestr=>{const w=rejestr?.wpisy?.at(-1),f=rejestr?.oczekuje?.funkcja??w?.funkcja;return !f?null:N.includes(f)?f:N.includes('kalkulator_'+f)?'kalkulator_'+f:N.includes('rozmowa_'+f)?'rozmowa_'+f:null}
// tryb: 'dobrane' (pierwszy wybór jest narzędziem) albo 'katalog' (najpewniej żadne narzędzie nie pasuje). Katalog reszty jest zawsze w wyniku.
export function wybierzNarzedzia(tekst,{zgody={},stan=null,rejestr=null,limit=LIMIT_4,pokrycie=POKRYCIE}={}){
  const wszystkie=narzedziaDlaModelu({zgody,stan,zwiezle:true}),mapa=new Map(wszystkie.map(n=>[n.name,n])),trwa=!!(rejestr?.wpisy?.length||rejestr?.oczekuje)
  const wolne=new Set([...mapa.keys()].filter(n=>trwa||!/^rozmowa_(na_|co_gdyby|popraw|do_celu)|^kalkulator_dopowiedz$/.test(n)))
  const p=prawdopodobienstwa(tekst,{poprzednie:trwa?ostatnieNarzedzie(rejestr):null,wolne}),kat=!p.length||p[0].nazwa==='(katalog)',wybrane=[]
  let suma=0
  if(!kat)for(const x of p){if(wybrane.length>=limit||suma>=pokrycie)break;suma+=x.p;if(x.nazwa!=='(katalog)')wybrane.push(mapa.get(x.nazwa))}
  const nazwy=new Set(wybrane.map(n=>n.name))
  return {tryb:kat?'katalog':'dobrane',narzedzia:wybrane,katalog:wszystkie.filter(n=>!nazwy.has(n.name)).map(zdanie),dostepne:wszystkie.length,pewnosc:p[0]?Math.round(p[0].p*100)/100:0,pierwsze:kat?null:p[0].nazwa}
}
export const kontraktDoboru4=()=>({kontrakt:KONTRAKT_DOBORU_4,limit:LIMIT_4,pokrycie:POKRYCIE,wagi:{plik:'wagi-doboru.json',cech:wagi.size,uczoneNa:W.uczoneNa},
  wejscie:'(tekst,{zgody,stan,rejestr})',wyjscie:'{tryb,narzedzia,katalog,dostepne,pewnosc,pierwsze}',tryby:{dobrane:'wyślij pełne opisy z pola narzedzia i dołącz katalog; pierwsze to najpewniejszy wybór, nie rozkaz',katalog:'najpewniej żadne narzędzie nie pasuje: wyślij sam katalog'},
  zasady:['wybór tylko spośród narzędzi dozwolonych przez zgody i stan wiedzy','narzędzia odniesienia i korekty wymagają obliczenia w rejestrze','pewnosc to ocena mechanizmu, a nie prawdopodobieństwo sprawdzone na ludziach','każde dozwolone narzędzie jest w pakiecie albo w katalogu','o wywołaniu narzędzia nadal decyduje model albo sterownik; dobór niczego nie wywołuje']})
