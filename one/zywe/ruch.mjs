// Ruch w klubie: rozmowa z serwerem w imieniu zmyślonych ludzi i maszyn. Budowa Flagship używa jej do historii, a zwykły start do życia na żywo.
import {createHash,randomBytes} from 'node:crypto'
import {maszyna} from '../studio/symulator.mjs'
import {DUZE} from '../studio/index.mjs'

const id32=(...co)=>createHash('sha256').update(co.join('|')).digest('hex').slice(0,32)
export function ruchy({adres,wystaw,org,osoby}){
  const wejscia=new Map(),odmowy=new Map(),role=new Map(osoby.map(o=>[o.id,o.role[0]])),liczniki=new Map()
  let ile=0
  async function wyslij(typ,q,sesja,rewizja){
    const r=await fetch(adres+(typ==='studioOs'&&DUZE.includes(q.typ)?'/v1/foto':'/v1'),{method:'POST',headers:{origin:adres,'content-type':'application/json'},body:JSON.stringify({typ,q,sesja,rewizja})})
    return {s:r.status,j:await r.json().catch(()=>null)}
  }
  async function wejdz(id){
    const w=wejscia.get(id)
    if(w&&Date.now()-w.od<1200000)return w
    const r=await wyslij('wejscie',{typ:'zaloguj',dostawca:'test',dowod:wystaw(id)})
    if(r.s!==200)throw Error('logowanie '+id+' → '+r.s)
    const n={od:Date.now(),zeton:r.j.zeton,sesja:null};wejscia.set(id,n)
    return n
  }
  const toz=async(id,q)=>{const r=await wyslij('wejscie',{...q,zeton:(await wejdz(id)).zeton});if(r.s!==200)throw Error(id+' '+q.typ+' → '+r.s);return r.j}
  async function sesja(id){
    const w=await wejdz(id)
    if(!w.sesja){const {sesja:s}=await toz(id,{typ:'wejdz',org,rola:role.get(id)});w.sesja={id:s,rewizja:(await wyslij('kontekst',{},s)).j.rewizja}}
    return w.sesja
  }
  // Odmowa nie zatrzymuje klubu. Liczymy ją, a budowa pokazuje na końcu.
  async function proba(id,typ,q={}){
    for(let i=0;;i++){
      const s=await sesja(id),r=await wyslij(typ,q,s.id,s.rewizja)
      if(r.s===200)return r.j
      if(r.s!==401&&(r.s!==409||r.j?.opis)||i){const k=typ+(typ==='studioOs'?' '+q.typ:'')+' → '+r.s;odmowy.set(k,[...(odmowy.get(k)??[]).slice(-200),id+' '+JSON.stringify(q).slice(0,200)+(r.j?.opis?' · '+r.j.opis:'')]);return null}
      wejscia.delete(id)
    }
  }
  const urz=q=>wyslijUrz({wersja:1,...q}),wyslijUrz=async q=>{const r=await fetch(adres+'/v1',{method:'POST',headers:{origin:adres,'content-type':'application/json'},body:JSON.stringify({typ:'urzadzenie',q})});return {s:r.status,j:await r.json().catch(()=>null)}}
  const zdarzenie=async(u,typ,dane={})=>{
    const n=Math.max(Date.now(),(liczniki.get(u.id)??0)+1);liczniki.set(u.id,n)
    const r=await urz({zeton:u.zeton,nr:n,zdarzenie:typ,dane})
    if(r.s!==200){const k='urzadzenie '+typ+' → '+r.s;odmowy.set(k,[...(odmowy.get(k)??[]).slice(-200),u.nazwa+' · '+(r.j?.opis??'')])}
    return r.s===200?r.j:null
  }
  return {wyslij,toz,proba,os:(id,typ,q={})=>proba(id,'studioOs',{typ,...q}),urz,zdarzenie,odmowy,odNowa:()=>wejscia.clear(),nr:()=>id32('ruch',randomBytes(8).toString('hex'),ile++)}
}

const los=l=>l[Math.floor(Math.random()*l.length)]
// Klub na żywo: maszyny nadają pomiary co trzy sekundy, ludzie przychodzą i kończą, trenerka prowadzi arenę. Wszystko podpisane jako symulator.
export function klubNaZywo(R,{urzadzenia,klienci,cel=26,pisz=()=>{}}){
  const u=urzadzenia.filter(u=>u.stanowisko),M=new Map(u.map((x,i)=>[x.id,maszyna(x.model,{tempo:.8+.4*(i*7%10)/10,faza:i/40})])),zajete=new Map(),start=Date.now(),czujnik=urzadzenia.find(x=>x.rola==='czujnik'),C=maszyna('czujnik')
  let tura=0,arena=null,pracuje=false,koniec=false
  async function nowaOsoba(x){
    const konto=los(klienci),id=R.nr()
    if([...zajete.values()].some(z=>z.konto===konto))return
    const o=await R.os('rita','odprawa',{miejsce:'a',konto})
    // Arena i ruch nie wpuszczają nikogo bez karnetu. Ta sama odprawa co na recepcji.
    if(o?.wolne)await R.os('rita','wpusc',{odprawa:o.odprawa})
    else if(!o?.obecny&&!o?.wszedl)return
    if(x.model==='lustro'){
      // Przed lustrem człowiek prowadzi sesję sam: te same kroki, które wysyła ekran.
      if(await R.os('rita','zacznijSesjeSily',{klucz:id,stanowisko:x.stanowisko,konto}))zajete.set(x.id,{konto,id,sila:true,nic:0,seria:null,od:Date.now(),do:Infinity})
      return
    }
    if(!await R.os('rita','przydzielTrening',{klucz:id,stanowisko:x.stanowisko,konto,scenariusz:({bieznia:'minutowki',lustro:'mobilnosc-20',sila:'sila-podstawy'})[x.model]??'rower-start'}))return
    const czeka=Math.random()<.12
    if(!czeka)await R.zdarzenie(x,'start',{trening:id})
    zajete.set(x.id,{konto,id,czeka,do:Date.now()+(10+Math.random()*25)*60000,od:Date.now()})
  }
  async function zakoncz(x){
    const z=zajete.get(x.id);zajete.delete(x.id)
    if(z.czeka)await R.zdarzenie(x,'start',{trening:z.id})
    await R.zdarzenie(x,'wykonanie',{trening:z.id,krokow:3,sekundy:Math.max(1,Math.round((Date.now()-z.od)/1000))})
    await R.os('rita','odnotujWyjscie',{konto:z.konto,miejsce:'a'})
  }
  async function przedLustrem(x,m,z){
    const co=d=>R.zdarzenie(x,'sesja',d),s=(await R.zdarzenie(x,'obecnosc',{stan:'gotowe',program:'symulator'}))?.stan.sila
    if(!s){if(++z.nic>1){zajete.delete(x.id);await R.os('rita','odnotujWyjscie',{konto:z.konto,miejsce:'a'})}return}
    z.nic=0
    if(s.etap==='wybor'&&s.trwaMs>6000)await co({co:'wybierz',plan:'przed-lustrem'})
    else if(s.etap==='prezentacja'&&s.trwaMs>9000)await co({co:'gotowe'})
    else if(s.etap==='seria'){
      if(z.seria!==s.seria){z.seria=s.seria;z.odSerii=Date.now()}
      if(s.cel.powt!==null&&s.licznik>=s.cel.powt)await co({co:'koniecSerii'})
      else await R.zdarzenie(x,m.zdarzenie,m.dane((Date.now()-z.odSerii)/1000))
    }
    else if(s.etap==='zapis'&&s.trwaMs>5000)await co({co:'zapisz',...(s.cel.powt===null?{sekundy:s.cel.sekundy}:{powt:s.licznik??s.cel.powt}),kg:s.cel.kg,rir:s.cel.rir??2})
    else if(s.etap==='podsumowanie'&&s.trwaMs>12000)await co({co:'potwierdz'})
  }
  async function prowadzArene(){
    const teraz=(await R.os('lena','areny'))?.find(a=>['otwarta','trwa','pauza'].includes(a.stan))
    if(teraz){if(teraz.stan==='trwa'&&teraz.zostalo===0)await R.os('lena','sterujArena',{id:teraz.id,akcja:'koniec'});arena={id:teraz.id,od:Date.now()};return}
    if(arena&&Date.now()-arena.od<120000)return
    const tory=u.filter(x=>['bieznia','rower'].includes(x.model)&&zajete.has(x.id)&&!zajete.get(x.id).czeka).slice(0,20)
    if(tory.length<(tura<40?16:6))return
    const id=R.nr(),PSEUDO=['Ważka','Świetlik','Żuraw','Bóbr','Wydra','Ryś','Jeleń','Sowa','Karp','Lis','Zając','Czapla','Perkoz','Trzmiel','Kuna','Jeż','Łoś','Daniel','Traszka','Zimorodek']
    if(!await R.os('lena','otworzArene',{klucz:id,nazwa:'Jezioro Świetlik',rodzaj:'wspolna',minuty:20,lokalizacja:'a'}))return
    for(const [i,x] of tory.entries())await R.os(zajete.get(x.id).konto,'dolaczDoAreny',{id,stanowisko:x.stanowisko,cel:x.model==='rower'?6000+500*(i%5):2000+300*(i%6),pseudonim:PSEUDO[i]})
    await R.os('lena','sterujArena',{id,akcja:'start'});arena={id,od:Date.now()};pisz('Arena: '+tory.length+' torów')
  }
  async function krok(){
    if(pracuje||koniec)return
    pracuje=true
    try{
      const s=(Date.now()-start)/1000,przywitaj=tura%4===0
      for(const x of [...u,...(czujnik?[czujnik]:[])]){
        if(koniec)break
        const m=x===czujnik?C:M.get(x.id),z=zajete.get(x.id)
        if(z?.sila){await przedLustrem(x,m,z);continue}
        if(przywitaj){await R.zdarzenie(x,'obecnosc',{stan:'gotowe',program:'symulator'});if(tura%40===0)await R.zdarzenie(x,'raport',m.raport())}
        if(x===czujnik?tura%20===0:z&&!z.czeka)await R.zdarzenie(x,m.zdarzenie,m.dane(z?(Date.now()-z.od)/1000:s))
      }
      for(const x of urzadzenia.filter(x=>!x.stanowisko&&x!==czujnik))if(przywitaj)await R.zdarzenie(x,'obecnosc',{stan:'gotowe'})
      for(const x of u)if(zajete.has(x.id)&&Date.now()>zajete.get(x.id).do)await zakoncz(x)
      for(let i=0;i<(tura<cel?2:1)&&zajete.size<cel;i++){const w=u.filter(x=>!zajete.has(x.id)&&(x.model!=='lustro'||[...zajete.values()].filter(z=>z.sila).length<3));await nowaOsoba(los(tura<2?w.filter(x=>x.model==='lustro'):tura<8?w.filter(x=>['bieznia','rower'].includes(x.model)):w)??los(w))}
      if(tura%5===4)await prowadzArene()
      tura++
    }catch(e){if(!koniec)pisz('Ruch: '+e.message)}finally{pracuje=false}
  }
  const zegar=setInterval(krok,3000)
  void krok()
  return {krok,ilu:()=>zajete.size,async stop(){koniec=true;clearInterval(zegar);while(pracuje)await new Promise(ok=>setTimeout(ok,20))}}
}
