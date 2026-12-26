// Port v1A. Wyłącznie dla sprawdzonej paczki przekazanej przez hosta One.
export function gospodarz(T,scena,szlak,azymut,opcje){
  let model,ostatni
  function zwolnij(){
    const stary=model
    model=ostatni=null
    if(stary){
      scena.remove(stary.obiekt)
      try{stary.zwolnij()}catch{}
    }
  }
  function podlacz(ozyw,glb){
    zwolnij()
    try{
      model=ozyw(T,glb)
      if(!model.obiekt?.isObject3D||!['stan','usta','krok','zwolnij'].every(k=>typeof model[k]==='function'))throw Error()
      model.obiekt.visible=false
      scena.add(model.obiekt)
      return true
    }catch{zwolnij();return false}
  }
  function krok(s,dt,profil){
    if(!model)return
    try{
      const o=model.obiekt
      const obok=opcje.trener==='Obok'
      const m=obok?s.m+1.6:s.m<12?6:Math.min(799,Math.ceil((s.m-4)/200)*200)
      o.visible=profil!=='Potato'&&opcje.trener!=='Wyłącz'&&!opcje.cisza&&m-s.m<27&&m-s.m>=-4
      if(!o.visible)return
      o.position.copy(szlak(m,s.x<0?2.45:-2.45))
      o.rotation.y=azymut(m)+(obok?Math.PI:0)
      const stan=opcje.stan??'spoczynek'
      if(stan!==ostatni){model.stan(stan,{sila:.7});ostatni=stan}
      model.usta(opcje.usta??0)
      if(dt>0&&s.stan==='gra'&&!opcje.stabilna)model.krok(dt)
    }catch{zwolnij()}
  }
  return {podlacz,krok,zwolnij}
}

export const miejsca={
  polska:'Wiatrak nad Świetlikiem',iten:'Balony nad doliną',gory:'Kolejka na przełęcz',
  morze:'Boje toru regatowego',miasto:'Nadrzeczna linia tramwajowa',stadion:'Aleja flag'
}

// Dwie paczki dynamiczne. Dokładne położenia tylko z czasu i profilu trasy.
export function otoczenie(T,id,partia,inst,szlak,azymut){
  const bryly=partia(new T.BoxGeometry(),208)
  const kule=partia(new T.IcosahedronGeometry(1),72)
  const mat=new T.Object3D()
  const biel=0xffefd7,granat=0x203147,rdza=0xc44126
  function element(m,x,y,w,h,d,c,kat=0,kula=false){
    const p=kula?kule:bryly
    szlak(m,x,mat.position)
    mat.position.y+=y
    mat.rotation.set(kat,azymut(m),0,'YXZ')
    mat.scale.set(w,h,d)
    mat.updateMatrix()
    p.setMatrixAt(p.count,mat.matrix)
    p.setColorAt(p.count++,kolor.set(c))
  }
  const kolor=new T.Color()
  for(const p of [kule,bryly]){
    p.frustumCulled=false
    p.instanceMatrix.setUsage(T.DynamicDrawUsage)
  }
  return(s,profil,noc,opcje)=>{
    const t=opcje.stabilna?0:s.t+(opcje.odcinek||0)*13
    kule.count=bryly.count=0
    if(id==='polska'){
      element(48,11,4,3.8,9,3.8,0x964528)
      element(48,11,9,2.9,2.5,2.9,granat,0,true)
      for(let j=0;j<4;j++){
        const a=t*.44+j*Math.PI/2
        element(48,8.7,8,.35,9,.46,biel,a)
      }
    }else if(id==='iten'){
      for(let j=0;j<3;j++){
        const m=72+j*19+6*Math.sin(t*.04),h=17+j*4+Math.sin(t*.23+j)
        element(m,-31,h,4,5,4,[rdza,biel,0xdf9417][j],0,true)
        element(m,-31,h-5,.35,2,.35,granat)
        element(m,-31,h-6,1.3,1,1.3,0x7d4925)
      }
    }else if(id==='gory'){
      for(const m of [44,451]){
        for(const x of [-14,14])element(m,x,-4,.56,36,.56,granat)
        element(m,0,14,29,.1,.1,granat)
        const x=12*Math.sin(t*.28+m)
        element(m,x,13,.12,2,.12,granat)
        element(m,x,11,3,2.4,2.4,rdza)
        element(m,x,11.3,3.05,.94,2.46,0x183a50)
      }
    }else if(id==='morze'){
      for(let i=0;i<32;i++){
        const m=12+i*25,y=-szlak(m).y+Math.sin(t*1.6+i)*.12
        element(m,-13,y+.44,.64,.85,.64,i%2?rdza:0xffcc30,0,true)
        element(m,-13,y+1.31,.11,.5,.11,biel)
      }
    }else if(id==='miasto'){
      for(let j=0;j<3;j++){
        const m=(52+9*j+t*6)%800
        element(m,5,1.6,2.15,3,8.7,0x05a6a7)
        element(m,5,1.95,2.2,1.34,8.75,noc?0xffcb72:granat)
        for(let i=-3;i<4;i++)element(m+i,5,1.95,2.26,1.4,.1,granat)
      }
    }else{
      for(let i=0;i<16;i++){
        const m=i*25
        element(m,-5,2,.06,4,.06,biel)
        element(m,-5,3.6,.09,.67,1.45,[rdza,biel,0x0295aa][i%3],.15*Math.sin(t*4+i))
      }
    }
    // Zawodnicy tła pozostają poza torami punktacji i Areny.
    const n=profil==='Potato'?2:profil==='Low'?4:8
    for(let i=0;i<n;i++){
      const v=(id==='iten'?3.4:2.6)+i*.09,m=(19+(id==='iten'?i*3:i*87)+s.t*v)%800
      const delta=(m-s.m+810)%800-10
      if(delta< -5||delta>55)continue
      const f=s.t*v*2.52+i,x=(i%2?1:-1)*(2.32+.09*Math.sin(.28*s.t+i)),y=.032*Math.sin(f*2)
      element(m,x,1.22+y,.39,.61,.26,i%2?rdza:0x148b91,-.12)
      element(m,x,1.68+y,.125,.155,.13,0x894834,0,true)
      for(const b of [-1,1]){
        const a=b*.53*Math.sin(f)
        element(m,x+b*.1,.71+y,.135,.48,.15,granat,a)
        element(m-.22*Math.sin(a),x+b*.1,.28+y,.105,.48,.12,0x894834,a-.28)
        element(m,x+b*.23,1.24+y,.092,.42,.1,0x894834,-a)
        element(m+.19*Math.sin(a)+.11,x+b*.23,1.04+y,.085,.29,.09,0x894834,1.27-a)
        element(m-.22*Math.sin(a)-.23*Math.sin(a-.28)+.05,x+b*.1,.065,.13,.09,.26,biel)
      }
    }
    for(const p of [kule,bryly]){
      p.visible=p.count>0
      if(p.visible)p.instanceMatrix.needsUpdate=p.instanceColor.needsUpdate=true
    }
  }
}

// Regulacja wewnątrz wybranego profilu. Żaden odczyt nie zmienia zegara gry.
export function regulatorObrazu(){
  let poziom=0,czas=0,proby=0,spoznione=0,okna=0,spokoj=0,blokada=0,cel=34
  function wyczysc(){czas=proby=spoznione=0}
  function reset(profil){
    cel=['Potato','Low','UHD605'].includes(profil)?34:17
    poziom=okna=spokoj=blokada=0
    wyczysc()
  }
  function probka(ms){
    if(!(ms>0&&ms<=500))return poziom
    czas+=ms
    proby++
    if(ms>cel*1.35)spoznione++
    if(czas<1100)return poziom
    const udzial=spoznione/proby
    if(blokada>0)blokada--
    else{
      okna=udzial>.18?okna+1:0
      spokoj=udzial<.04&&czas/proby<cel*1.02?spokoj+1:0
      if(okna>=2&&poziom<3){poziom++;blokada=3}
      else if(spokoj>=10&&poziom>0){poziom--;blokada=7}
      if(blokada)okna=spokoj=0
    }
    wyczysc()
    return poziom
  }
  return {reset,probka,poziom:()=>poziom}
}
