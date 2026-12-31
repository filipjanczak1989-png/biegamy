// Pomiar doboru narzędzi na banku pytań Sports Brain IV. Podaje WYŁĄCZNIE sumy, chyba że poproszono o listę chybionych (--lista, tylko dla zbiorów roboczych).
//   node odbior/pomiar-doboru.mjs odbior/bank-sb4/zamrozony-1.jsonl [--mechanizm=slownik|model] [--lista]
// Miary: pierwszy — narzędzie z pierwszego miejsca jest jednym z dopuszczalnych; wPakiecie — dopuszczalne narzędzie jest wśród wysłanych z pełnym opisem;
// osiagalne — jest w pakiecie albo w katalogu; zbedneDopytanie — pytanie ma swoje narzędzie, a mechanizm nie wskazał żadnego (model musi pytać albo szukać w katalogu);
// falszywyWybor — pytanie bez narzędzia, a mechanizm wskazał jakieś jako pewne. Pytania „(katalog)” wchodzą do trafności: dobra odpowiedź to brak wyboru.
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
export const ROWNE=[['rozmowa_dlaczego','kalkulator_wyjasnij_jednostke']]      // równoważne z definicji (przewodnik), niezależnie od oznaczenia autora
export const czytajBank=p=>readFileSync(p,'utf8').split('\n').filter(x=>x.trim()).map(x=>JSON.parse(x))
export const dopuszczalne=o=>new Set(o.ok.flatMap(n=>ROWNE.find(r=>r.includes(n))??[n]))
const ZGODA={model:true,sport:true,zdrowie:true}
export const rejestrPo=n=>n&&n!=='(katalog)'?{wpisy:[{id:'o1',funkcja:n.replace(/^kalkulator_/,''),narzedzie:n,wazne:true,zakres:/^(kalkulator_(tempo|czas|dystans|przelicz|miedzyczasy|okrazenia|interwaly_plan|porownaj|przewyzszenia|sprawdz_spojnosc))$/.test(n)?'pytanie':'sport',liczby:[]}]}:null
const pr=(a,b)=>b?Math.round(1000*a/b)/10:null
export function zmierz(bank,ogranicz,rozmiarDoboru){
  const w=bank.map(o=>{const d=ogranicz(o.t,{zgody:ZGODA,rejestr:rejestrPo(o.poprz)}),ok=dopuszczalne(o),nic=ok.has('(katalog)'),p=d.tryb==='dobrane'?d.narzedzia[0]?.name:null,s=rozmiarDoboru(d)
    return {o,p,pierwszy:nic?!p:ok.has(p),wPakiecie:nic?!p:d.narzedzia.some(n=>ok.has(n.name)),osiagalne:nic||[...d.narzedzia,...d.katalog].some(n=>ok.has(n.name)),nic,brak:!p,ile:d.narzedzia.length,tokeny:s.narzedzia,katalog:s.katalog}})
  const opis=l=>({pytan:l.length,pierwszy:pr(l.filter(x=>x.pierwszy).length,l.length),wPakiecie:pr(l.filter(x=>x.wPakiecie).length,l.length)}),grupy=f=>Object.fromEntries(Object.entries(Object.groupBy(w,f)).map(([k,l])=>[k,opis(l)])),z=w.filter(x=>!x.nic),n=w.filter(x=>x.nic),sr=f=>Math.round(w.reduce((a,x)=>a+f(x),0)/w.length*10)/10
  const k=w.filter(x=>x.pierwszy).length,N=w.length,q=k/N,u=1.96,sW=(q+u*u/(2*N))/(1+u*u/N),dW=u*Math.sqrt(q*(1-q)/N+u*u/(4*N*N))/(1+u*u/N)
  return {suma:{...opis(w),trafien:k,przedzial95:[pr(sW-dW,1),pr(sW+dW,1)],osiagalne:pr(w.filter(x=>x.osiagalne).length,N),zbedneDopytanie:pr(z.filter(x=>x.brak).length,z.length),falszywyWybor:pr(n.filter(x=>!x.brak).length,n.length),srednioNarzedzi:sr(x=>x.ile),tokenyNarzedzi:Math.round(sr(x=>x.tokeny)),tokenyKatalogu:Math.round(sr(x=>x.katalog))},
    styl:grupy(x=>x.o.styl),kat:grupy(x=>x.o.kat),niepelne:opis(w.filter(x=>x.o.niepelne)),chybione:w.filter(x=>!x.pierwszy).map(x=>({t:x.o.t,ok:x.o.ok,poprz:x.o.poprz,jest:x.p,styl:x.o.styl}))}
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const D=await import('../dobor.mjs'),mech=(process.argv.find(x=>x.startsWith('--mechanizm='))??'=slownik').split('=')[1],f=mech==='model'?(await import('../dobor-model.mjs')).wybierzNarzedzia:D.ograniczNarzedzia
  for(const p of process.argv.slice(2).filter(x=>!x.startsWith('--'))){
    if(process.argv.includes('--lista')&&/zamrozony/.test(p))throw new Error('Zbiór zamrożony: tylko sumy')
    const {chybione,...r}=zmierz(czytajBank(p),f,D.rozmiarDoboru);console.log(p,mech,JSON.stringify(r,null,process.argv.includes('--pelny')?1:0));if(process.argv.includes('--lista'))for(const c of chybione)console.log(JSON.stringify(c))}
}
