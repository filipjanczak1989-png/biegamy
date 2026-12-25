import {KWESTIE,powiedz} from './mowa.mjs'
import {STANY,GESTY,EMOCJE} from '../full/repertuar.mjs'
const $=i=>document.getElementById(i),adres=p=>new URL('../'+p,import.meta.url).href,NAZWY={powitanie:'powitanie',sluchanie:'słuchanie',namysl:'namysł',mowienie:'mówienie',wyjasnianie:'wyjaśnianie',radosc:'radość',ostrzezenie:'ostrzeżenie',pozegnanie:'pożegnanie',usmiech:'uśmiech',zamyslenie:'zamyślenie',zacheta:'zachęta',spokoj:'spokój',wskaz:'wskazuje',piatka:'przybija piątkę',tak:'kiwa głową',nie:'kręci głową',opieprz:'niedowierzanie',rozlozone:'rozkłada ręce',reka_na_sercu:'ręka na sercu',licz1:'pokazuje jeden',licz2:'pokazuje dwa',licz5:'pokazuje pięć',biodra:'ręce na biodrach',skrzyzowane:'zakłada ręce',czapka:'poprawia czapkę',bluza:'poprawia bluzę',stoper:'patrzy na stoper',rozejrzyj:'rozgląda się',stoj:'chwila, stop',mysli:'dotyka wąsa',kciuk:'kciuk w górę',brawa:'klaszcze',motywuje:'zaciska pięść',proporcje:'pokazuje proporcje',triumf:'ręce w górę'},naz=n=>NAZWY[n]??n
const maly=matchMedia('(prefers-reduced-motion:reduce)').matches;let wariant=new URLSearchParams(location.search).get('wariant')??(maly?'static':'lite'),kadr='popiersie',p=null,przerwij=null,wyd=0,pauza=false;const audio=new Audio()
const tekst=async()=>({stan(){},usta(){},mow(){},pauza(){},zwolnij(){}})
const statyczny=async({kontener})=>{const i=new Image();i.className='stoi';i.alt='';const stan=n=>{i.src=adres('portrety/'+(STANY[n]?n:'spoczynek')+'.webp')};stan('spoczynek');kontener.append(i);return{stan,usta(){},mow(){},pauza(){},zwolnij(){i.remove()}}}
const WAR={full:['Full',async o=>(await import('../full/full.mjs')).zbuduj(o)],lite:['Lite',async o=>(await import('../lite/lite.mjs')).zbuduj(o)],static:['Static',statyczny],text:['Text',tekst]}
async function zmien(w){
  const nr=++wyd;przerwij?.();p?.zwolnij();p=null;wariant=w;$('stanpostaci').textContent='Wczytuję postać';const t=performance.now()
  try{const n=await WAR[w][1]({kontener:$('postac'),adres,kadr,ograniczony:maly});if(nr!==wyd)return n.zwolnij();p=n;if(pauza)p.pauza(true);$('stanpostaci').textContent=w==='text'?'Bez grafiki. Rozmowa działa dalej.':WAR[w][0]+', gotowy po '+Math.round(performance.now()-t)+' ms';p.stan('powitanie')}
  catch(e){if(nr!==wyd)return;const nizej={full:'lite',lite:'static',static:'text'}[w];$('stanpostaci').textContent='Ten wariant tu nie ruszył';if(nizej)return zmien(nizej)}
  finally{zaznacz('wariant',wariant);$('wiecej').hidden=!p?.gest}
}
const zaznacz=(i,w)=>$(i).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.w===w))
const przycisk=(d,w,t,f,wybor)=>{const b=document.createElement('button');b.type='button';b.dataset.w=w;b.textContent=t;if(wybor)b.setAttribute('aria-pressed',false);b.onclick=()=>f(w,b);d.append(b)}
for(const w in WAR)przycisk($('wariant'),w,WAR[w][0],zmien,1)
for(const[k,t]of[['twarz','Twarz'],['popiersie','Popiersie'],['postac','Cała postać']])przycisk($('kadr'),k,t,k=>{kadr=k;p?.kadr?.(k);zaznacz('kadr',k)},1)
for(const n in STANY)przycisk($('stany'),n,naz(n),n=>{przerwij?.();p?.stan(n)})
for(const n of['brawa','kciuk','piatka','triumf','tak','nie','opieprz','wskaz','mysli','proporcje','rozlozone','motywuje','stoj','reka_na_sercu','licz1','licz2','licz5','biodra','czapka','bluza','stoper','rozejrzyj'])if(GESTY[n])przycisk($('gesty'),n,naz(n),n=>p?.gest(n))
for(const n in EMOCJE)przycisk($('emocje'),n,naz(n),n=>{przerwij?.();p?.emocja(n)})
for(const k of KWESTIE)przycisk($('kwestie'),k.id,k.nazwa,(id,b)=>zagraj(k,b))
async function zagraj(k,b){
  przerwij?.();const d=await fetch(adres('pokaz/glos/'+k.id+'.json')).then(r=>r.json());$('napis').textContent=d.tekst;audio.src=adres('pokaz/glos/'+k.id+'.m4a');b?.classList.add('gra')
  const post=p;przerwij=powiedz(post,audio,d,{plan:k.plan,rezyser(o){if(o.stan)post.stan(o.stan);if(o.emocja)post.emocja?post.emocja(o.emocja):post.stan({rozbawienie:'radosc',entuzjazm:'gratulacje',satysfakcja:'gratulacje',niedowierzanie:'ostrzezenie'}[o.emocja]??'mowienie');if(o.gest)post.gest?.(o.gest)},koniec(){przerwij=null;b?.classList.remove('gra');setTimeout(()=>{if(!przerwij&&p===post)post.stan('sluchanie')},900)}})
}
$('pauza').onclick=()=>{pauza=!pauza;p?.pauza(pauza);$('pauza').setAttribute('aria-pressed',pauza);$('pauza').textContent=pauza?'Wznów ruch':'Zatrzymaj ruch'}
document.addEventListener('visibilitychange',()=>p?.pauza(document.hidden||pauza))
zaznacz('kadr',kadr);await zmien(WAR[wariant]?wariant:'lite');window.proba={get p(){return p},zagraj:id=>zagraj(KWESTIE.find(k=>k.id===id)),zmien,audio}
