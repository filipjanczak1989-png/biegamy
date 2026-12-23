import * as T from './three.module.js'
import {petla,profile,kolejkaObrazu,rysujeProcesor} from './gra.mjs'
import {zawodnik} from './postac.mjs'

const pi=Math.PI
const R=petla/(2*pi)
const {cos,sin}=Math
function szlak(m,x=0){
  const a=m/R
  const promien=R+x+3.1*sin(6*a)+2*cos(4*a)
  const h=1.84-1.17*sin(3*a)-.39*sin(8*a)
  return new T.Vector3(promien*cos(a),h,-promien*sin(a))
}
function azymut(m){
  const v=szlak(m+1).sub(szlak(m-1))
  return Math.atan2(-v.x,-v.z)
}
export function krajobraz(canvas){
  // Bez karty graficznej każda jakość rysuje się jak Low i bez wygładzania krawędzi.
  // Klatka liczona procesorem trwała 250-780 ms i gra stawała na limicie 500 ms. Sam limit się nie zmienia.
  const procesor=rysujeProcesor(()=>document.createElement('canvas').getContext('webgl2',{failIfMajorPerformanceCaveat:true}))
  canvas.dataset.obraz=procesor?'procesor':'karta'
  const r=new T.WebGLRenderer({canvas,antialias:!procesor,powerPreference:'low-power'})
  const kolejka=kolejkaObrazu(r.getContext())
  canvas.addEventListener('webglcontextlost',kolejka.zwolnij)
  const scena=new T.Scene()
  const oko=new T.PerspectiveCamera(54,1,.08,590)
  const slonce=new T.DirectionalLight(0xffe6be,2.4)
  const wypelnienie=new T.HemisphereLight(0xfff6e1,0x8292ae,1.8)
  scena.add(wypelnienie,slonce,slonce.target)
  slonce.castShadow=true
  Object.assign(slonce.shadow.camera,{left:-22,right:22,top:25,bottom:-25,near:1,far:110})
  slonce.shadow.camera.updateProjectionMatrix()
  slonce.shadow.normalBias=.018
  r.shadowMap.type=T.PCFShadowMap
  scena.fog=new T.FogExp2(0xffe5bd,.0046)
  const niebo=new T.Mesh(new T.SphereGeometry(490,44,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{kolor:{value:new T.Color()},brzeg:{value:new T.Color()}},
    vertexShader:'varying vec3 kierunek;void main(){kierunek=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 kierunek;
      uniform vec3 kolor,brzeg;
      void main(){
        vec3 v=normalize(kierunek);
        float d=distance(v,normalize(vec3(-.72,.24,-1.)));
        vec3 t=mix(brzeg,kolor,smoothstep(-.05,.58,v.y));
        t+=vec3(1.,.62,.24)*(.38*exp(-5.*d)+1.-smoothstep(.047,.05,d));
        gl_FragColor=vec4(t,1.);
        #include <colorspace_fragment>
      }`
  }))
  scena.add(niebo)
  function pora(v){
    const [g,h,moc]=({wschod:[0x609ac6,0xffd5a1,2.4],dzien:[0x2479c9,0xc0eafb,2.9],wieczor:[0x403978,0xff9785,1.35]})[v]
    niebo.material.uniforms.kolor.value.set(g)
    niebo.material.uniforms.brzeg.value.set(h)
    scena.fog.color.set(h)
    slonce.intensity=moc
    wypelnienie.intensity=.8+moc*.39
  }
  pora('wschod')
  let seed=873
  function los(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  const grupa=new T.Group()
  scena.add(grupa)
  function dodaj(geo,mat,g=grupa){
    const m=new T.Mesh(geo,mat)
    m.receiveShadow=true
    g.add(m)
    return m
  }
  function powierzchnia(p,c){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
    geo.computeVertexNormals()
    const m=dodaj(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
    return m
  }
  // Współdzielone brzegi pasów zapobiegają szczelinom na zakrętach.
  const ziemia=[],barwy=[]
  function pas(a,b,c,d,kolor,zmiana=.06){
    const k=new T.Color(kolor).multiplyScalar(1-zmiana*los())
    for(const v of [a,b,c,b,d,c]){
      ziemia.push(...v.toArray())
      barwy.push(k.r,k.g,k.b)
    }
  }
  function grunt(m,x){
    const v=szlak(m,x)
    if(x<-2.9) v.y-=(Math.abs(x)-2.9)*(.42+.15*cos(m/R*5))
    if(x>2.9) v.y+=(x-2.9)*(.32+.18*sin(m/R*7)+.09*cos(m/R*15))
    return v
  }
  const pasy=[-30,-6,-3.3,-2.9,-2.6,-2.53,-1.6,1.6,2.53,2.6,2.9,3.3,7,15,32,63,105]
  const kolory=[0x86a954,0x97b65c,0xaaa074,0xc89b72,0xfde5b6,0xd9ad81,0xdcb387,0xd9ad81,0xfde5b6,0xc89b72,0xaaa074,0x91b75a,0x68934c,0x5c874f,0x487457,0x3e6855]
  for(let m=0;m<petla;m+=2){
    for(let i=1;i<pasy.length;i++){
      const a=pasy[i-1],b=pasy[i]
      pas(grunt(m,a),grunt(m,b),grunt(m+2,a),grunt(m+2,b),kolory[i-1],a>3?.3:.03)
    }
  }
  // Korona gór z dwoma grzbietami i plamami śniegu.
  for(let j=0;j<2;j++){
    const grzbiet=[]
    for(let i=0;i<160;i++){
      const a=2*pi*i/160
      const x=cos(a),z=sin(a)
      const h=21+j*21+Math.abs(sin(a*7+j))*31+los()*19
      const d=213+j*54
      grzbiet.push([new T.Vector3(x*(d-38),-4,z*(d-38)),new T.Vector3(x*d,h*.77,z*d),new T.Vector3(x*(d+8),h,z*(d+8))])
    }
    grzbiet.forEach(([a,b,c],i)=>{
      const [d,e,f]=grzbiet[(i+1)%grzbiet.length]
      pas(a,b,d,e,j?0x656e93:0x375369,.35)
      pas(b,c,e,f,j&&c.y>68?0xffefe3:0x698298,.22)
    })
  }
  powierzchnia(ziemia,barwy)
  const jezioro=dodaj(new T.CircleGeometry(R+6,150),new T.MeshPhongMaterial({color:0x19879f,specular:0xa8efff,shininess:26}))
  jezioro.rotation.x=-pi/2
  // Instancje zamiast tysięcy obiektów na scenie.
  function partia(geo,n,cien=false){
    const m=new T.InstancedMesh(geo,new T.MeshLambertMaterial({flatShading:true}),n)
    m.castShadow=cien
    m.receiveShadow=true
    m.count=0
    grupa.add(m)
    return m
  }
  const tmp=new T.Object3D()
  function inst(m,v,w,h,d,kolor,kat=0){
    tmp.position.copy(v)
    tmp.scale.set(w,h,d)
    tmp.rotation.set(0,kat,0)
    tmp.updateMatrix()
    m.setMatrixAt(m.count,tmp.matrix)
    m.setColorAt(m.count++,new T.Color(kolor))
  }
  const pnie=partia(new T.CylinderGeometry(.66,1,1,6),1300,true)
  const igly=partia(new T.ConeGeometry(1,1,8),3900,true)
  const liscie=partia(new T.DodecahedronGeometry(1),1300,true)
  for(let i=0;i<1300;i++){
    const m=los()*petla
    const x=los()<.14&&m>40?-3.8-los()*3:(m<46?10:4)+los()**2*55
    const v=grunt(m,x)
    const h=4+los()*9
    const y=v.y
    v.y=y+h*.24
    inst(pnie,v,h*.023,h*.55,h*.023,0x634335)
    if(los()<.77){
      const odcien=los()<.5?[0x124b45,0x1d6650,0x2d7957]:[0x1d5146,0x377857,0x5a9355]
      for(let j=0;j<3;j++){
        const w=h*(.24-.047*j)
        v.y=y+h*(.48+j*.177)
        inst(igly,v,w,h*(.58-.075*j),w,odcien[j],los())
      }
    }else{
      v.y=y+h*.65
      inst(liscie,v,h*.32,h*.4,h*.3,[0xbfc046,0xe68c36,0x8db74b,0xf6b43b][i%4],los()*pi)
    }
  }
  const kamienie=partia(new T.DodecahedronGeometry(1),3400)
  const trawy=partia(new T.ConeGeometry(1,1,4),4500)
  for(let i=0;i<3400;i++){
    const m=los()*petla,bok=los()>.5?1:-1
    if(i<1300){
      const v=grunt(m,bok*(3.25+los()*5))
      const w=.08+los()**3*.65
      inst(kamienie,v,w,.75*w,w*.87,i%3?0x778775:0x838682,los()*pi)
    }else{
      const v=grunt(m,bok*los()*2.46)
      v.y+=.014
      inst(kamienie,v,.012+los()*.053,.012,.02+los()*.041,i%2?0xa47656:0xf1d1ac)
    }
  }
  for(let i=0;i<4500;i++){
    const m=los()*petla
    const v=grunt(m,(los()<.5?-1:1)*(3+los()**2*4.3))
    v.y+=.1
    inst(trawy,v,.09,.18+los()*.55,.08,i%13===0?0xffdd66:i%2?0x93af39:0x517e36)
  }
  const fale=partia(new T.BoxGeometry(),1300)
  for(let i=0;i<1300;i++){
    const a=los()*pi*2,d=Math.sqrt(los())*(R-7)
    inst(fale,new T.Vector3(cos(a)*d,.027,sin(a)*d),.4+los()*2,.016,.045,i%4?0x4caeba:0xa2e1da,a)
  }
  // Pomost, żagle i barwne boje ułatwiają rozpoznanie brzegu i kierunku biegu.
  const pomost=partia(new T.BoxGeometry(),100,true)
  for(let i=0;i<36;i++){
    const v=szlak(35,-5-i*.36)
    v.y=.44
    inst(pomost,v,.34,.11,2.1,i%3?0xa36842:0xc49158,35/R)
    if(i%5===0){
      for(const z of [-1,1]){
        const b=szlak(35+z,-5-i*.36)
        b.y=.42
        inst(pomost,b,.16,1.3,.16,0x714734)
      }
    }
  }
  for(const [x,z,h] of [[85,-36,7],[66,-22,5],[29,-78,9],[-75,44,6],[56,65,8]]){
    const lodz=new T.Group()
    scena.add(lodz)
    lodz.position.set(x,0,z)
    lodz.scale.setScalar(h/6)
    lodz.rotation.y=-.63
    const kadlub=dodaj(new T.CylinderGeometry(1,.7,.62,8),new T.MeshLambertMaterial({color:0x9c422f}),lodz)
    kadlub.scale.x=2.6
    kadlub.position.y=.32
    const maszt=dodaj(new T.CylinderGeometry(.036,.054,6,6),new T.MeshLambertMaterial({color:0x523a2a}),lodz)
    maszt.position.y=3.45
    for(const znak of [1,-1]){
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute([znak*.13,1,0,znak*2.2,1.25,0,znak*.13,znak===1?6.3:5.1,0],3))
      geo.computeVertexNormals()
      dodaj(geo,new T.MeshLambertMaterial({color:znak===1?0xfff6d5:0xff6a38,side:T.DoubleSide}),lodz)
    }
  }
  const slupki=partia(new T.BoxGeometry(),160,true)
  for(let i=0;i<80;i++){
    const v=grunt(i*10,-3.16)
    v.y+=.44
    inst(slupki,v,.13,1,.13,0x875333)
    v.y+=.37
    inst(slupki,v,.14,.12,.14,0xffde82)
  }
  const biegacz=zawodnik()
  scena.add(biegacz.baza)
  const cien=dodaj(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x321f26,transparent:true,opacity:.32}))
  cien.scale.set(.36,.56,1)
  cien.rotation.x=-pi/2
  const mat=c=>new T.MeshLambertMaterial({color:c})
  const pom=mat(0xff511a),bialy=mat(0xfff6e9),czarny=mat(0x263344)
  const zloto=new T.MeshStandardMaterial({color:0xffbb17,emissive:0x844500,roughness:.36})
  const znak=new T.TorusGeometry(.36,.084,8,26)
  const kostka=new T.BoxGeometry()
  // Stała pula obiektów z trzech następnych fragmentów trasy.
  function model(typ){
    const g=new T.Group()
    scena.add(g)
    function belka(x,y,w,h,d,material){
      const b=dodaj(kostka,material,g)
      b.scale.set(w,h,d)
      b.position.set(x,y,0)
      b.castShadow=true
      return b
    }
    if(typ==='moneta')dodaj(znak,zloto,g).position.y=1
    else if(typ==='unik'){
      belka(0,.66,1.32,1.32,.42,pom)
      for(const i of [-1,0,1])belka(i*.36,.66,.15,1,.45,bialy).rotation.z=-.28
    }else{
      const x=typ==='brama'?2.74:.77
      const h=typ==='brama'?3.25:typ==='skok'?.42:1.55
      for(const a of [-x,x])belka(a,h/2,.12,h,.16,czarny)
      belka(0,h,2*x+.12,.22,.24,pom)
      for(const a of [-x*.7,x*.7])belka(a,h,.2,.23,.25,bialy)
    }
    g.visible=false
    return g
  }
  const obiekty=Array.from({length:3},()=>Object.fromEntries(['moneta','brama','skok','przysiad','unik'].map(k=>[k,model(k)])))
  const pelne=[pnie,igly,liscie,kamienie,trawy,fale].map(m=>[m,m.count])
  let aktywna
  function jakosc(nazwa,odtworz=false){
    if(aktywna===nazwa&&!odtworz)return false
    aktywna=nazwa
    const [skala,mapa,ile]=profile[procesor?'Low':nazwa]
    r.setPixelRatio(Math.min(skala,devicePixelRatio))
    r.shadowMap.enabled=mapa>0
    slonce.shadow.map?.dispose()
    slonce.shadow.map=null
    slonce.shadow.mapSize.set(mapa||256,mapa||256)
    for(const [m,n] of pelne){
      m.count=Math.round(n*ile/1300)
      m.computeBoundingSphere()
    }
    scena.traverse(m=>{if(m.material)m.material.needsUpdate=true})
    rozmiar()
    return true
  }
  function rozmiar(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    oko.aspect=w/h
    oko.fov=w<h?68:54
    oko.updateProjectionMatrix()
    r.setSize(w,h,false)
  }
  const cel=new T.Vector3()
  let poprzedni=null
  function rysuj(g,dt){
    const s=g.s
    const x=s.x*1.63
    const v=szlak(s.m,x)
    biegacz.baza.position.copy(v)
    biegacz.baza.rotation.y=azymut(s.m)
    biegacz.poza(s)
    cien.position.copy(v)
    cien.position.y+=.033
    cien.rotation.order='YXZ'
    cien.rotation.y=azymut(s.m)
    cien.rotation.x=-pi/2+Math.atan((szlak(s.m+1).y-szlak(s.m-1).y)/2)
    const poczatek=Math.floor(s.m/25)
    for(let i=0;i<3;i++){
      const z=g.naTrasie(poczatek+i)
      const pula=obiekty[i]
      for(const k in pula)pula[k].visible=false
      if(z.m>petla)continue
      const o=pula[z.typ]
      o.visible=true
      o.position.copy(szlak(z.m,z.typ==='brama'?0:z.tor*1.63))
      o.rotation.y=azymut(z.m)+(z.typ==='moneta'?sin(s.t*3)*.65:0)
    }
    const widok=s.stan==='gotowy'||s.stan==='koniec'
    const tyl=szlak(s.m-(widok?5.3:(oko.aspect<.8?5.6:4.85)),x*.7+(widok?5.4:1.04))
    tyl.y=v.y+(widok?2.16:2.02)
    const przod=szlak(s.m+4.4,x*.55-(widok?6.8:1.02))
    przod.y=v.y+(widok?1.98:(oko.aspect<.8?1.1:1.52))
    const k=poprzedni===g?1-Math.exp(-11*dt):1
    poprzedni=g
    oko.position.lerp(tyl,k)
    cel.lerp(przod,k)
    oko.lookAt(cel)
    niebo.position.copy(oko.position)
    slonce.target.position.copy(v)
    slonce.position.copy(v).add(new T.Vector3(-22,38,-24))
    fale.rotation.y=.001*sin(s.t*.7)
    r.render(scena,oko)
    if(s.stan==='gra')kolejka.wyslano()
    else kolejka.zwolnij()
  }
  return {gotowa:kolejka.gotowa,jakosc,pora,rysuj,rozmiar,info:()=>({...r.info.memory,wywolania:r.info.render.calls})}
}
