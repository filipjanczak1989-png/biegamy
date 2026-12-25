import * as T from './three.module.js'

// Każdy zestaw używa tych samych wymiarów i współrzędnych szlaku.
export function kolekcja({id,partia,inst,szlak,grunt,azymut,scena,los,teren,opcje}){
  const box=partia(new T.BoxGeometry(),2400,true)
  const liść=partia(new T.IcosahedronGeometry(1,0),1100)
  const pal=partia(new T.CylinderGeometry(.76,1,1,7),700,true)
  const neon=partia(new T.BoxGeometry(),2400)
  neon.material.emissiveIntensity=.3
  neon.material.emissive.set(0xffcd85)
  function daj(m,x,y,w,h,d,c,typ=box,ziemia=true){
    const v=(ziemia?grunt:szlak)(m,x)
    v.y+=y
    if(typ.count>=typ.instanceMatrix.count)throw RangeError('Zbyt wiele instancji '+id)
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
  return (s,noc,profil)=>{
    neon.material.emissiveIntensity=noc?1.4:.22
    animuj(s,noc,profil)
  }
}
