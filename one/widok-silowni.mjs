import {klucz,dzienPl,ile} from './widok-planu.mjs'
import {pole} from './widok-okresu.mjs'
import {CWICZENIA,objetosc,rekordy,progresja} from './silownia.mjs'

// Trening siłowy na telefonie: zestaw, zapis serii, rekordy. Sam czas treningu trafia do dziennika zwykłym zapisem aktywności, więc nie liczy się dwa razy.
const kg=n=>n.toLocaleString('pl-PL')+' kg'
const liczba=t=>/^\d+([.,]\d)?$/.test(t)?Number(t.replace(',','.')):NaN
export const seria=([p,k,s,r])=>(s?s+' s':p+' powt.')+(k?' × '+kg(k):'')+(r===null?'':' · zapas '+r)
export const opisCwiczenia=c=>(c.grupa?c.grupa+' · ':'')+c.nazwa+' · '+c.serie+' × '+(c.sekundy?c.sekundy+' s':c.powt)+(c.kg?' × '+kg(c.kg):'')+(c.przerwa?' · przerwa '+c.przerwa+' s':'')+(c.rir===null?'':' · zapas '+c.rir)+(c.uwagi?' · '+c.uwagi:'')
export async function widokSilowni(cel,{root,el,przycisk,lista,api}){
  const zakres=cel?{cel}:{},dzis=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
  el(root,'p',cel?'Zestawy i wykonane serie zapisane przy Twojej zgodzie.':'Ułóż zestaw, zapisz serie podczas treningu i zobacz swoje rekordy. Kilogramów nie zamieniamy na kilometry.')
  const spis=el(root,'div')
  const zapisz=async(rodzaj,x,dane,co)=>{
    try{await api('zapiszTeczke',{rodzaj,id:x.id,wersja:x.wersja??0,dane})}catch(e){if(e.message!=='409')throw e;await pokaz();return 'Dane zmieniły się w innym oknie. Wczytano aktualny stan.'}
    await pokaz()
    return co
  }
  const podpowiedzi=el(root,'datalist')
  podpowiedzi.id='cwiczenia'
  for(const n of Object.values(CWICZENIA).flat())el(podpowiedzi,'option').value=n
  function edytorZestawu(d,x){
    const id=x?.id??klucz(),nazwa=pole(d,el)('Nazwa zestawu','text',{maxLength:60,required:true,value:x?.nazwa??''}),lista1=el(d,'ol'),wiersze=[]
    function dodaj(c){
      const li=el(lista1,'li'),r=el(li,'div','','wiersz'),p=pole(r,el),w={li}
      w.nazwa=p('Ćwiczenie','text',{maxLength:50,required:true,value:c?.nazwa??''})
      w.nazwa.setAttribute('list','cwiczenia')
      w.serie=p('Serie','number',{min:1,max:20,step:1,required:true,value:c?.serie??3})
      w.powt=p('Powtórzenia','number',{min:1,max:200,step:1,value:c?c.powt??'':8})
      w.sekundy=p('albo sekundy','number',{min:1,max:3600,step:1,value:c?.sekundy??''})
      w.kg=p('Ciężar (kg)','number',{min:0,max:600,step:.5,value:c?.kg??''})
      w.przerwa=p('Przerwa (s)','number',{min:0,max:1200,step:5,value:c?.przerwa??''})
      w.rir=p('Zapas powtórzeń (RIR)','number',{min:0,max:10,step:1,value:c?.rir??''})
      w.grupa=lista(r,'Superseria',[['','Osobno'],...'ABCDEF'.split('').map(g=>[g,g])],c?.grupa??'')
      w.uwagi=p('Uwaga techniczna','text',{maxLength:120,value:c?.uwagi??''})
      const u=el(li,'button','Usuń ćwiczenie')
      u.type='button'
      u.onclick=()=>{li.remove();wiersze.splice(wiersze.indexOf(w),1)}
      wiersze.push(w)
    }
    for(const c of x?.cwiczenia??[null])dodaj(c)
    const plus=el(d,'button','Dodaj ćwiczenie')
    plus.type='button'
    plus.onclick=()=>wiersze.length<20&&dodaj()
    przycisk(d,x?'Zapisz zestaw':'Utwórz zestaw',()=>{
      const n=v=>v.value===''?null:v.valueAsNumber
      if(!nazwa.reportValidity()||!wiersze.length||!wiersze.every(w=>[w.nazwa,w.serie,w.powt,w.sekundy,w.kg,w.przerwa,w.rir].every(v=>v.reportValidity())))return 'Uzupełnij zestaw.'
      if(wiersze.some(w=>(w.powt.value==='')===(w.sekundy.value==='')))return 'Każde ćwiczenie ma mieć powtórzenia albo sekundy, nie oba naraz.'
      return zapisz('zestaw',{id,wersja:x?.wersja},{nazwa:nazwa.value.trim(),cwiczenia:wiersze.map(w=>({nazwa:w.nazwa.value.trim(),serie:n(w.serie),powt:n(w.powt),sekundy:n(w.sekundy),kg:n(w.kg)||null,przerwa:n(w.przerwa),rir:n(w.rir),grupa:w.grupa.value||null,uwagi:w.uwagi.value.trim()}))},'Zapisano zestaw.')
    },'glowny')
  }
  // Realizacja: pola mają od razu wartości z planu, zawodnik poprawia tylko to, co wyszło inaczej.
  function realizacja(d,z,sesje){
    const id=klucz(),wpis=klucz(),ostatnia=sesje.filter(s=>s.nazwa===z.nazwa).sort((a,b)=>a.dzien<b.dzien?1:-1)[0],pola=[]
    const p=pole(el(d,'div','','wiersz'),el),dzien=p('Dzień treningu','date',{required:true,max:dzis,value:dzis}),minuty=p('Czas całości (minuty)','number',{min:1,max:600,step:1,required:true})
    for(const c of z.cwiczenia){
      const f=el(d,'fieldset'),prop=progresja(c,ostatnia)
      el(f,'legend',opisCwiczenia(c))
      const byla=ostatnia?.cwiczenia.find(v=>v.nazwa===c.nazwa)
      if(byla)el(f,'p','Ostatnio, '+dzienPl(ostatnia.dzien)+' · '+byla.serie.map(seria).join(', ')+(prop?.co==='dołóż'?'. Był zapas, możesz spróbować '+kg(prop.kg):''),'sub')
      const serie=Array.from({length:c.serie},(_,i)=>{
        const r=el(f,'div','','wiersz'),q=pole(r,el),n=i+1
        return {ile:q('Seria '+n+(c.sekundy?' · sekundy':' · powtórzenia'),'number',{min:1,max:c.sekundy?3600:200,step:1,value:c.sekundy??c.powt}),kg:q('Ciężar (kg)','number',{min:0,max:600,step:.5,value:c.kg??''}),rir:q('Zapas','number',{min:0,max:10,step:1,value:''})}
      })
      pola.push({c,serie})
    }
    el(d,'p','Puste pole serii znaczy, że jej nie było.','sub')
    przycisk(d,'Zapisz trening siłowy',async()=>{
      if(![dzien,minuty,...pola.flatMap(x=>x.serie.flatMap(s=>[s.ile,s.kg,s.rir]))].every(v=>v.reportValidity()))return 'Podaj czas i sprawdź serie.'
      const cwiczenia=pola.map(({c,serie})=>({nazwa:c.nazwa,uwagi:'',serie:serie.filter(s=>s.ile.value!=='').map(s=>{const n=s.ile.valueAsNumber;return [c.sekundy?null:n,s.kg.value===''?null:s.kg.valueAsNumber||null,c.sekundy?n:null,s.rir.value===''?null:s.rir.valueAsNumber]})})).filter(c=>c.serie.length)
      if(!cwiczenia.length)return 'Nie zapisano żadnej serii.'
      // Najpierw dziennik, potem serie. Drugie kliknięcie po utracie sieci nie doda drugiego treningu, bo numery są te same.
      await api('zapiszAktywnosc',{id:wpis,wersja:0,rodzaj:'Trening siłowy',dzien:dzien.value,minuty:minuty.valueAsNumber,metry:null})
      return zapisz('sesja',{id},{dzien:dzien.value,nazwa:z.nazwa,wpis:'aktywnosc/'+wpis,cwiczenia},'Zapisano. Trening jest też w dzienniku.')
    },'glowny')
  }
  async function pokaz(){
    const [{wpisy:zestawy},{wpisy:sesje}]=await Promise.all([api('teczka',{...zakres,rodzaj:'zestaw'}),api('teczka',{...zakres,rodzaj:'sesja'})])
    if(!spis.isConnected)return
    spis.replaceChildren()
    el(spis,'h2','Zestawy')
    for(const z of zestawy){
      const b=el(spis,'section','','zapis')
      b.dataset.zestaw=z.nazwa
      el(b,'h3',z.nazwa)
      const l=el(b,'ol')
      for(const c of z.cwiczenia)el(l,'li',opisCwiczenia(c)).style.overflowWrap='anywhere'
      if(cel)continue
      const d=el(b,'details','','reczny')
      el(d,'summary','Trenuję teraz')
      realizacja(d,z,sesje)
      const e=el(b,'details','','reczny')
      el(e,'summary','Zmień zestaw')
      edytorZestawu(e,z)
      przycisk(b,'Usuń zestaw',()=>zapisz('zestaw',z,null,'Usunięto zestaw. Wykonane treningi zostają.')).setAttribute('aria-label','Usuń zestaw · '+z.nazwa)
    }
    if(!zestawy.length)el(spis,'p',cel?'Zawodnik nie ma zestawów z tego okresu zgody.':'Nie masz jeszcze zestawu.')
    if(!cel){const d=el(spis,'details','','reczny');el(d,'summary','Nowy zestaw');edytorZestawu(d,null)}
    el(spis,'h2','Wykonane')
    for(const s of [...sesje].sort((a,b)=>a.dzien<b.dzien?1:-1).slice(0,20)){
      const b=el(spis,'details','','zapis'),o=objetosc(s)
      b.dataset.sesja=s.dzien
      el(b,'summary',dzienPl(s.dzien)+' · '+s.nazwa+' · '+ile(o.serii,'seria','serie','serii')+(o.kg?' · '+kg(o.kg)+' łącznie':''))
      for(const c of s.cwiczenia)el(b,'p',c.nazwa+' · '+c.serie.map(seria).join(', ')).style.overflowWrap='anywhere'
      if(!cel)przycisk(b,'Usuń zapis serii',()=>zapisz('sesja',s,null,'Usunięto serie. Sam trening zostaje w dzienniku, wycofasz go tam.'))
    }
    if(!sesje.length)el(spis,'p','Brak zapisanych serii.')
    const r=rekordy(sesje)
    if(r.length){
      el(spis,'h2','Rekordy ćwiczeń')
      const b=el(spis,'div','','zapis')
      b.dataset.blok='rekordy-cwiczen'
      for(const x of r)el(b,'p',[x.nazwa,x.ciezar?kg(x.ciezar.wartosc)+' × '+x.ciezar.powt:'',x.szacunek?'szacunek jednego powtórzenia '+kg(x.szacunek.wartosc):'',x.powtorzen?x.powtorzen.wartosc+' powtórzeń bez ciężaru':'',x.czas?x.czas.wartosc+' s':''].filter(Boolean).join(' · '))
      el(b,'p','Szacunek ze wzoru Epleya, tylko z serii do 10 powtórzeń.','sub')
    }
  }
  await pokaz()
}
