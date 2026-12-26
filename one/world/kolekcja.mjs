import * as T from './three.module.js'

// Każdy zestaw używa tych samych wymiarów i współrzędnych szlaku.
export function kolekcja({id,partia,inst,szlak,grunt,azymut,scena,los,teren,opcje}){
  const box=partia(new T.BoxGeometry(),2400,true)
  const liść=partia(new T.IcosahedronGeometry(1,0),1100)
  const pal=partia(new T.CylinderGeometry(.76,1,1,7),700,true)
  const neon=partia(new T.BoxGeometry(),2400)
  neon.material.emissiveIntensity=.3
  neon.material.emissive.set(0xffcd85)
  const odcinki=new Map()
  let gotowe=false
  function daj(m,x,y,w,h,d,c,typ=box,ziemia=true){
    const v=(ziemia?grunt:szlak)(m,x)
    v.y+=y
    if(typ.count>=typ.instanceMatrix.count)throw RangeError('Zbyt wiele instancji '+id)
    if(!gotowe&&id!=='stadion'&&(Math.abs(x)<30||id==='miasto'&&typ===neon)){
      if(!odcinki.has(typ))odcinki.set(typ,[])
      odcinki.get(typ).push([typ.count,m])
    }
    inst(typ,v,w,h,d,c,azymut(m))
  }
  function szyld(m,x,y,w,h,tekst,tlo='#102534'){
    const c=document.createElement('canvas')
    c.width=512;c.height=128
    const g=c.getContext('2d')
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
    const tab=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide}))
    tab.position.copy(szlak(m,x));tab.position.y+=y;tab.rotation.y=azymut(m)
    scena.add(tab)
    let poprzedni
    const maluj=t=>{
      if(t===poprzedni)return
      poprzedni=t
      g.fillStyle=tlo;g.fillRect(0,0,512,128)
      g.fillStyle='#ff6322';g.fillRect(0,116,512,12)
      g.font='italic 900 68px sans-serif';g.textAlign='center';g.fillStyle='white'
      g.fillText(t,256,83,482);map.needsUpdate=true
    }
    maluj(tekst)
    return maluj
  }
  // Powtarzalne punkty orientacyjne. Konstrukcje na wspólnej wysokości,
  // w istniejących partiach instancji, poza korytarzem ruchu i kamery.
  for(const m of [22,267,458,712]){
    const belka=(x,y,w,h,d,c,typ)=>daj(m,x,y,w,h,d,c,typ,false)
    if(id==='gory'){
      // Tyczki śniegowe na zewnętrznej krawędzi serpentyn.
      for(let i=0;i<6;i++)for(let j=0;j<4;j++)
        daj(m+i*3,-3.18,j*.48-.15,.095,.48,.095,j%2?0xff5422:0xfff3cd,pal,false)
    }else if(id==='iten'){
      // Punkty nawadniania z trójkolorową markizą.
      for(const x of [3.65,5.55])for(const d of [-1.6,1.6])daj(m+d,x,1,.08,3.8,.08,0x44332e,box,false)
      for(let i=0;i<3;i++)daj(m+(i-1)*1.3,4.6,3,2.4,.15,1.3,[0x151b21,0xc1341b,0x177348][i],box,false)
      belka(4.35,1.12,1,.15,3.6,0xffeee0)
      for(let i=-3;i<=3;i++)daj(m+i*.42,4.35,1.35,.105,.32,.11,0x5ed2db,pal,false)
    }else if(id==='morze'){
      // Wieżyczki ratowników z żółtym daszkiem.
      for(const x of [-4.25,-5.75])for(const d of [-.8,.8])daj(m+d,x,.36,.15,2.9,.15,0x995232,box,false)
      belka(-5,2.12,2,.8,2.2,0xf35435)
      belka(-5,2.96,1.9,.9,2,0x264f6b)
      belka(-5,3.52,2.5,.18,2.6,0xffc749)
      for(let j=0;j<5;j++)belka(-3.85,j*.35,.7,.08,.75,0xf7edd7)
    }else if(id==='miasto'){
      for(const x of [-3.35,3.35]){
        belka(x,2,.14,4.4,.18,0x243b51)
        belka(x,3.1,.19,1.6,.21,0x5beaff,neon)
        belka(x,4.25,.78,.14,.56,0xffbe71,neon)
      }
    }else if(id==='polska'){
      // Pomost i polery po stronie jeziora.
      belka(-9.8,-.17,13.6,.21,2.15,0xac774a)
      for(const x of [-4,-8,-12,-16])for(const d of [-1,1]){
        daj(m+d,x,-1.2,.14,3.8,.14,0x593b2e,pal,false)
        daj(m+d,x,.69,.15,.13,.15,0xffedc4,pal,false)
      }
    }else if(m<400){
      for(let j=0;j<6;j++){
        const x=-4.5-j*1.35
        belka(x,.4,.065,.8,.065,0xe8ecf1)
        belka(x,.77,1.2,.14,.12,j%2?0xff6339:0xe8ecf1)
      }
    }
  }
  let animuj=()=>{}
  if(id==='iten'){
    for(let i=0;i<80;i++){
      const m=i*10+los()*4,x=i%3?7+los()*17:-6-los()*7,h=3+los()*4
      daj(m,x,h*.45,.19,h,.19,0x56372a,pal)
      for(let j=-2;j<=2;j++){
        daj(m+j*1.35,x+Math.sin(j)*1.8,h-.14*j*j,3.8,.74+los(),3.4,[0x485525,0x999532,0x55642b][i%3],liść)
      }
    }
    for(let i=0;i<120;i++){
      const m=i*6.66
      for(let j=0;j<4;j++)daj(m,11+2*j,.22,1.3,.52,6.6,j%2?0x818233:0x656832)
    }
    for(let m=16;m<800;m+=160){
      for(const x of [-3.6,3.6])daj(m,x,1.9,.16,4.2,.16,0x1d3430,box,false)
      szyld(m,0,3.9,7.4,1.1,'ITEN   /   '+String((m-16)/160+1).padStart(2,'0'),'#93401d')
    }
  }
  if(id==='polska'){
    const korony=partia(new T.DodecahedronGeometry(1),200)
    for(let m=12;m<800;m+=8){
      if(m>265&&m<400)continue
      const x=5.8+los()*3
      daj(m,x,2.4,.13,5.2,.13,0xe6e1d2,pal)
      for(let j=0;j<4;j++)daj(m,x,1+j*.82,.15,.13,.15,0x493e36,pal)
      daj(m,x,5.3,1.86,2.6,1.82,0xffffff,korony)
    }
    for(let m=6;m<122;m+=2){
      daj(m,3.76,.49,.12,1.14,.12,0x65432e)
      for(const y of [.36,.86])daj(m,3.76,y,.08,.105,2.12,0x9e7044)
      for(let j=0;j<11;j++)daj(m+los()*2,4.3+los()*4,.4,.18,.17,.19,0xffd535,liść)
    }
    for(const m of [80,433,714]){
      daj(m,4.5,1.1,1.4,2.5,1.4,0xffe6bd)
      for(let j=0;j<5;j++)daj(m,4.5,2.4+j*.16,1.9-j*.35,.17,1.9-j*.35,0x8c3424)
      daj(m,4.5,3.43,.08,.79,.08,0x43251c)
      daj(m,4.5,3.6,.47,.075,.08,0x43251c)
    }
    let sezon
    animuj=()=>{
      if(sezon===opcje.sezon)return
      sezon=opcje.sezon
      korony.material.color.set(({Wiosna:0xbace53,Lato:0x719036,Jesień:0xe37a21,Zima:0xe9f2fb})[sezon]??0x84a648)
      teren.material.color.set(sezon==='Jesień'?0xffcf95:sezon==='Zima'?0xd1e4ff:0xffffff)
      liść.visible=sezon!=='Zima'
    }
  }
  if(id==='gory'){
    const skala=partia(new T.DodecahedronGeometry(1),450,true)
    for(let i=0;i<420;i++){
      const m=i*1.91,x=7+los()*16
      const h=3+los()*8
      daj(m,x,.1,Math.min(x-3.5,h*.62),h,3+los()*4,i%2?0x677184:0x797985,skala)
    }
    for(const start of [96,526]){
      for(let m=start;m<start+31;m++){
        for(const x of [-3.6,3.6])daj(m,x,2.1,1,5,1.3,0x4d515b,box,false)
        daj(m,0,4.7,8,.75,1.3,0x363948,box,false)
        if(m%5===0)daj(m,0,4.29,1.5,.1,.33,0xffdda1,neon,false)
      }
    }
    for(const start of [18,235,673]){
      for(let m=start;m<start+35;m+=2)for(const x of [-2.95,2.95]){
        daj(m,x,.42,.12,1.12,.14,0xc74722,box,false)
        daj(m,x,.94,.13,.12,2.24,0xff7644,box,false)
      }
    }
    for(const m of [66,368,612]){
      daj(m,-9,-6,7.5,12,8.5,0x484959,box,false)
      daj(m,-9,2,7,5.3,8,0x703829,box,false)
      for(let j=0;j<7;j++)daj(m,-9,4.6+j*.32,8-j,.35,9,0xeeeef1,box,false)
      for(let j=-2;j<3;j++)daj(m+j*1.3,-5.48,3,.12,1,.82,0xffbc64,neon,false)
    }
    const woda=partia(new T.BoxGeometry(),72)
    for(const m of [27,314,704])for(let i=0;i<24;i++)
      daj(m+los()*5,4.8+los()*.52,5.5,.17,12+los()*3,.37,i%3?0x7dbcca:0xe9ffff,woda,false)
    animuj=s=>{woda.position.y=.36*Math.sin(9*s.t)}
  }
  if(id==='morze'){
    for(let m=0;m<800;m+=3){
      daj(m,-2.94,.52,.11,1.12,.11,0xf5ebd8,box,false)
      daj(m,-2.94,1,.13,.11,3.24,0x815341,box,false)
    }
    for(let m=30;m<800;m+=200){
      for(const y of [11.4,14.4])daj(m,10,y,3.9,.26,3.9,0x30374b,box,false)
      daj(m,10,13,2.58,2,2.58,0xffce71,neon,false)
      for(let j=0;j<24;j++){
        const d=szlak(m+24,-6-j*.68);d.y=.72
        inst(box,d,.66,.17,3.25,j%2?0xa57452:0xb88559,azymut(m+24))
        if(j%4===0)inst(pal,d,.14,2,.14,0x4e3e32)
      }
      const d=szlak(m,-24);d.y=.54
      inst(box,d,3,1.14,8,0x153851,m*.02)
      d.y=1.77
      inst(box,d,2.6,1.5,3.7,0xfff7dd,m*.02)
      d.y=2.28
      inst(box,d,2.66,.47,3.78,0x2b5265,m*.02)
    }
    const piana=partia(new T.IcosahedronGeometry(1),800)
    for(let i=0;i<800;i++){
      const p=szlak(i,-10-los()*8)
      p.y=.025
      inst(piana,p,.17,.13,1.6,0xc1f4ef,azymut(i))
    }
    animuj=s=>{piana.scale.setScalar(1+.011*Math.sin(s.t*1.35));piana.position.y=.064*Math.cos(s.t*1.35)}
  }
  if(id==='miasto'){
    // Pasy okien na dwóch brzegach, bez osobnych źródeł światła.
    for(let i=0;i<80;i++){
      const m=i*10
      const h=14+los()*49
      daj(m,-41,h/2-2,9,h+4,8,i%2?0x1d2541:0x26374d,box,false)
      for(let j=2;j<h;j+=3.4)daj(m,-36.4,j,.12,.65,6,0xffcb81,neon,false)
      daj(m,-41,h,9.3,.42,8.2,0xff8641,neon,false)
      daj(m,3.2,.46,.08,.08,10.2,0xff9f58,neon,false)
      daj(m,-3.15,.85,.1,.085,10.1,0x68bfff,neon,false)
    }
    for(const m of [42,244,543,735]){
      daj(m,-13,7,48,.85,5,0x1a2539,box,false)
      daj(m,-13,7.6,48,.15,5.2,0xffbd76,neon,false)
      for(const x of [-27,-6,6.96]){
        daj(m,x,7,.8,20,.8,0x364459,box,false)
        daj(m,x,17,1,.62,1,0xe8561e,neon,false)
      }
      szyld(m,0,6.65,7,1.52,'BIEGAMY   /   CITY')
    }
    const auta=partia(new T.BoxGeometry(),36)
    const lampy=partia(new T.BoxGeometry(),36)
    lampy.material.emissive.set(0xff6a22)
    animuj=(s,noc,profil)=>{
      auta.count=lampy.count=0
      for(let i=0;i<36;i++){
        const d=(s.t*8+i*22.2)%800
        // Wspólny korytarz komunikacyjny. Rezerwa na trzy wagony i odstęp.
        const tramwaj=61+(opcje.stabilna?0:s.t+(opcje.odcinek||0)*13)*6
        if(Math.abs((d-tramwaj%800+1200)%800-400)<20)continue
        if((profil==='Potato'||profil==='Low')&&(d-s.m+824)%800>116)continue
        daj(d,5.2,.58,1.52,1.04,3.6,i%2?0x7592af:0xaf4747,auta,false)
        daj(d-1.82,5.2,.7,1.38,.13,.06,0xff5124,lampy,false)
      }
      for(const a of [auta,lampy]){
        a.instanceMatrix.needsUpdate=true
        if(a.instanceColor)a.instanceColor.needsUpdate=true
        a.frustumCulled=false
      }
    }
    const niedroga={value:0}
    const ruch=animuj
    animuj=(s,noc,profil)=>{
      niedroga.value=+(profil==='Potato'||profil==='Low')
      ruch(s,noc,profil)
    }
    teren.material.onBeforeCompile=s=>{
      s.uniforms.niedroga=niedroga
      s.vertexShader='varying vec3 droga;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndroga=position;')
      s.fragmentShader='uniform float niedroga; varying vec3 droga;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 p=droga.xz;
        float a=niedroga>.5?p.x+p.y:atan(p.y,p.x)*127.324;
        float x=length(p)-127.324;
        float r=niedroga>.5?.54:.61+.22*sin(59.*p.x+sin(31.*p.y))+.16*cos(112.*p.y);
        float pole=exp(-abs(mod(a+5.,10.)-5.)*.9);
        outgoingLight+=r*pole*(vec3(.06,.22,.38)*smoothstep(0.,3.4,-x)+vec3(.54,.18,.04)*smoothstep(0.,3.4,x));
        #include <opaque_fragment>
      `)
    }
  }
  if(id==='stadion'){
    const tlum=partia(new T.IcosahedronGeometry(1),2000)
    for(let i=0;i<2000;i++){
      const j=Math.floor(los()*6)
      daj(los()*400,6+j,1.56+j*.68,.23,.47,.23,[0xff7432,0xf6e2bf,0x245792,0x4ab7c9][i%4],tlum)
    }
    for(let i=0;i<400;i+=4){
      if(i%20===0){
        daj(i,4,.93,.055,2,.055,0x142436)
        daj(i,4,1.7,.1,.53,1.1,i%40?0xff7536:0x24b9ce)
      }
      if(i%100===0){
        daj(i,0,.033,6.08,.02,.15,0xffffff)
        for(let x=-2;x<=2;x++)daj(i+3,x*1.22,.034,.36,.02,1.24,0xffc859)
      }
    }
    for(const m of [40,140,240,340]){
      daj(m,9,10,.5,20,.5,0x2a3644)
      for(let j=0;j<4;j++)daj(m,9,19+j*.56,.8,.42,6,0xfff9cd,neon)
    }
    const zegar=szyld(62,-10,5,14,3.5,'BIEGAMY ARENA')
    for(const x of [-15,-5])daj(62,x,2,.33,4,.33,0x1b253e)
    animuj=(s,noc,profil)=>{
      zegar('ARENA  '+Math.floor(s.m)+' m  '+Math.floor(s.t)+' s')
      const liczba=({'Spokojnie':0,'Klub':350,'Zawody':1200,'Mityng':1550,'Finał':2000})[opcje.arena]??900
      tlum.count=Math.min(liczba,profil==='Potato'?200:profil==='Low'?650:2000)
      tlum.position.y=.09*Math.sin(s.t*5)
    }
  }
  gotowe=true
  // Bufory źródłowe są stałe. Zmieniamy wyłącznie zakres instancji na karcie.
  const grupy=[]
  for(const [p,lista] of odcinki){
    if(lista.length!==p.count||p.count<60)continue
    p.frustumCulled=false
    grupy.push({p,lista,mac:p.instanceMatrix.array.slice(),rgb:p.instanceColor.array.slice()})
  }
  let sektor,ostatni
  return (s,noc,profil)=>{
    const nr=Math.floor(s.m/16)
    if(nr!==sektor||profil!==ostatni){
      sektor=nr
      ostatni=profil
      const zasieg=profil==='Potato'?66:profil==='Low'?108:800
      for(const {p,lista,mac,rgb} of grupy){
        p.count=0
        for(const [i,m] of lista){
          if((m-nr*16+834)%800>zasieg+50)continue
          p.instanceMatrix.array.set(mac.subarray(i*16,i*16+16),p.count*16)
          p.instanceColor.array.set(rgb.subarray(i*3,i*3+3),p.count*3)
          p.count++
        }
        p.instanceMatrix.needsUpdate=p.instanceColor.needsUpdate=true
      }
    }
    neon.material.emissiveIntensity=noc?1.4:.22
    animuj(s,noc,profil)
  }
}

// Tylko ostatni autoryzowany widok Areny. Bez ekstrapolacji za serwer.
export function uczestnicy({partia,inst,szlak,azymut}){
  const ciala=partia(new T.SphereGeometry(1,7,5),60*7)
  const pozycje=new Map()
  let tor=[],wiek=0,format,moj
  function arena(dane){
    wiek=0
    moj=dane?.moj
    format=dane?.format
    tor=Array.isArray(dane?.tor)?dane.tor.filter(t=>Number.isSafeInteger(t?.nr)&&t.nr>0&&Number.isFinite(t.m)&&t.m>=0&&t.m<=800&&!t.brak).slice(0,60):[]
    const aktywne=new Set(tor.map(t=>t.nr))
    for(const n of pozycje.keys())if(!aktywne.has(n))pozycje.delete(n)
  }
  function pokaz(s,dt){
    wiek+=dt
    if(wiek>20&&tor.length)arena(null)
    ciala.count=0
    const faza=1-Math.exp(-dt*3)
    for(const t of tor){
      if(t.nr===moj)continue
      const m=(pozycje.get(t.nr)??t.m)*(1-faza)+t.m*faza
      pozycje.set(t.nr,m)
      const d=m-s.m
      if(d< -10||d>95)continue
      const kolor=t.studio===2?0x9c77ff:0x26cbee
      const x=[-2.23,-1.34,.98,2.1][t.nr%4]
      const v=szlak(m,x),yaw=azymut(m),r=Math.sin(m*2.6)
      const czesc=(x,y,z,w,h,b,k)=>{
        const p=new T.Vector3(x,y,z).applyAxisAngle(new T.Vector3(0,1,0),yaw).add(v)
        inst(ciala,p,w,h,b,k,yaw)
      }
      czesc(0,1.22,0,.225,.38,.16,kolor)
      czesc(0,1.7,-.04,.13,.15,.13,0x29354a)
      for(const bok of [-1,1]){
        czesc(.1*bok,.49,.19*r*bok,.089,.49,.1,0x1b2b44)
        if(d<38)czesc(.24*bok,1.24,-.15*r*bok,.066,.29,.084,kolor)
      }
      if(d<38)czesc(0,1.99,0,.095,.095,.095,format==='sztafeta'?0xffb52c:kolor)
    }
    ciala.visible=!!ciala.count
    ciala.frustumCulled=false
    ciala.instanceMatrix.needsUpdate=true
    if(ciala.instanceColor)ciala.instanceColor.needsUpdate=true
  }
  return {arena,pokaz}
}
