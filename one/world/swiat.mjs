import {stadion3D} from "./obiekt.mjs"
import {punkt,linia,odsun,W,B,L} from './bieznia.mjs'
import {gospodarz,otoczenie,regulatorObrazu} from "./zycie.mjs"
import {kolekcja,uczestnicy} from './kolekcja.mjs'
import * as T from './three.module.js'
import {dolina} from './jezioro.mjs'
import {petla,profile as podstawowe,kolejkaObrazu,rysujeProcesor} from './gra.mjs'
import {zawodnik} from './postac.mjs'

const profile={...podstawowe,UHD605:[.54,0,120]}
const pi=Math.PI
const R=petla/(2*pi)
const {cos,sin}=Math
import {wysokosc} from './atlas.mjs'
import {szlaki} from './trasy.mjs'
export function krajobraz(canvas,{galeria=false}={}){
  const procesor=rysujeProcesor(()=>document.createElement('canvas').getContext('webgl2',{failIfMajorPerformanceCaveat:true}))
  canvas.dataset.obraz=procesor?'procesor':'karta'
  const r=new T.WebGLRenderer({canvas,antialias:!procesor,powerPreference:'low-power'})
  const gl=r.getContext()
  const opis=gl.getExtension('WEBGL_debug_renderer_info')
  if(opis&&/UHD.*605/i.test(gl.getParameter(opis.UNMASKED_RENDERER_WEBGL)))canvas.dataset.oszczedny='1'
  const kolejka=kolejkaObrazu(r.getContext())
  canvas.addEventListener('webglcontextlost',kolejka.zwolnij)
  let aktywny,rezerwa,koniec=false,stary
  const regulator=regulatorObrazu()
  const opcje={kamera:'Pościg',pogoda:'Pogodnie',trener:'Przy trasie',stabilna:false,auto:true}
  const budowa={porcje:0,suma:0,max:0,brama:0}
  let ostatniProfil,ostatniaKlatka=0
  function rozpocznij(id){
    const trasa=szlaki.find(x=>x.id===id)
    if(!trasa||koniec)throw RangeError()
    return {id,etapy:zbuduj(trasa,r,canvas,kolejka,procesor)}
  }
  function porcja(w,limit){
    const od=performance.now()
    do{
      const k=w.etapy.next()
      if(k.done){w.scena=k.value;break}
    }while(performance.now()-od<limit)
    const ms=performance.now()-od
    budowa.porcje++
    budowa.suma+=ms
    budowa.max=Math.max(budowa.max,ms)
  }
  function anuluj(){
    const poprzednia=rezerwa
    rezerwa=null
    if(!poprzednia)return
    if(poprzednia.zadanie!=null){
      if(window.cancelIdleCallback)cancelIdleCallback(poprzednia.zadanie)
      else clearTimeout(poprzednia.zadanie)
    }
    // Niedokończona scena nie trafia do WebGL. Zamknięcie iteratora zwalnia referencje.
    poprzednia.etapy.return()
    poprzednia.scena?.usun()
  }
  function przygotuj(id){
    if(!szlaki.some(x=>x.id===id)||koniec)throw RangeError()
    if(rezerwa?.id===id)return
    anuluj()
    const wpis=rezerwa=rozpocznij(id)
    function laduj(deadline){
      if(rezerwa!==wpis)return
      wpis.zadanie=null
      porcja(wpis,Math.max(.5,Math.min(3,(deadline?.timeRemaining()??4)-1)))
      if(!wpis.scena)zamow()
    }
    function zamow(){
      wpis.zadanie=window.requestIdleCallback?requestIdleCallback(laduj,{timeout:100}):setTimeout(laduj,18)
    }
    zamow()
  }
  function wybierz(id){
    if(koniec)throw RangeError()
    const od=performance.now()
    const w=rezerwa?.id===id?rezerwa:rozpocznij(id)
    if(!w.scena)porcja(w,Infinity)
    const nowa=w.scena
    if(w===rezerwa)w.scena=null
    anuluj()
    // Stary komplet materiałów żyje do pierwszego rysowania następcy.
    // Three może wtedy ponownie wykorzystać skompilowane programy.
    stary?.usun()
    stary=aktywny
    aktywny=nowa
    canvas.dataset.trasa=id
    budowa.brama=performance.now()-od
    return nowa
  }
  function zwolnij(){
    if(koniec)return
    koniec=true
    anuluj()
    stary?.usun()
    aktywny?.usun()
    kolejka.zwolnij()
    canvas.removeEventListener('webglcontextlost',kolejka.zwolnij)
    r.dispose()
  }
  return wybierz('polska')
  function* zbuduj(trasa,r,canvas,kolejka,procesor){
  const polska=trasa.id==='polska',iten=trasa.id==='iten'
  let noc=false
const indeks=szlaki.indexOf(trasa)
const stadion=trasa.id==='stadion',miasto=trasa.id==='miasto'
function szlak(m,x=0,out=new T.Vector3()){
  if(stadion){
    const p=punkt(m,x)
    return out.set(p.x,1.84,p.z)
  }
  const a=m/R
  const promien=R+x+trasa.zakret*(3.1*sin(6*a)+2*cos(4*a)+.63*sin(9*a+.4))
  const h=wysokosc(indeks,m)
  return out.set(promien*cos(a),h,-promien*sin(a))
}
const lewy=new T.Vector3(),prawy=new T.Vector3()
function azymut(m){
  if(stadion)return punkt(m).kat
  const v=szlak(m+1,0,lewy).sub(szlak(m-1,0,prawy))
  return Math.atan2(-v.x,-v.z)
}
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
    uniforms:{lekki:{value:0},zegar:{value:0},noc:{value:0},chmury:{value:0},kolor:{value:new T.Color()},brzeg:{value:new T.Color()}},
    vertexShader:'varying vec3 kierunek;void main(){kierunek=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 kierunek;
      uniform vec3 kolor,brzeg;
      uniform float lekki,zegar,noc,chmury;
      float hash(vec2 p){return fract(sin(dot(mod(p,1024.),vec2(12.9898,78.233)))*43758.54);}
      float n(vec2 p){
        vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
        return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
      }
      void main(){
        vec3 v=normalize(kierunek);
        float d=distance(v,normalize(vec3(-.63,.32,-1.)));
        vec3 t=mix(brzeg,kolor,smoothstep(-.09,.65,v.y));
        t+=vec3(.12,.044,.008)*(1.-noc)*exp(-abs(v.y)*11.);
        vec2 uv=v.xz/max(.06,v.y)*vec2(1.8,4.)+zegar*.009;
        float f=lekki>.5?n(uv)*.8:n(uv)*.56+n(uv*2.9)*.26+n(uv*6.)*.13+n(uv*13.)*.05;
        t=mix(t,mix(brzeg,vec3(.96,.84,.74),.38)*(1.-noc*.91),smoothstep(.46-chmury,.76-chmury,f)*smoothstep(.05,.4,v.y)*.86);
        t+=mix(vec3(1.,.51,.17),vec3(.28,.39,.61),noc)*(.65*exp(-5.*d)+.54*exp(-14.*d)+3.*(1.-smoothstep(.038,.041,d)));
        t+=noc*step(.998,hash(floor(v.xy*390.)))*.5;
        gl_FragColor=vec4(t,1.);
        #include <colorspace_fragment>
      }`
  }))
  scena.add(niebo)
  const swiatla={
    wschod:[0x417cb0,0xffc595,2.25,0xffce97,.0038],
    zlota:[0x3886b6,0xffd39b,2.85,0xffcb89,.0031],
    noc:[0x070c26,0x293d66,.46,0x9abaff,.005],
    dzien:[0x2479c9,0xc0eafb,2.9,0xfff9ea,.0036],
    wieczor:[0x322c65,0xff9876,1.28,0xffb788,.0053]
  }
  const barwa=new T.Color(),horyzont=new T.Color(),promien=new T.Color()
  let moc,mgla
  function przejscie(a){
    const u=niebo.material.uniforms
    u.kolor.value.lerp(barwa,a)
    u.brzeg.value.lerp(horyzont,a)
    scena.fog.color.copy(u.brzeg.value)
    scena.fog.density+=((opcje.pogoda==='Mgła'?.025:mgla)-scena.fog.density)*a
    slonce.color.lerp(promien,a)
    slonce.intensity+=(moc-slonce.intensity)*a
    wypelnienie.intensity=.8+slonce.intensity*.39
  }
  function pora(v,natychmiast=true){
    noc=v==='noc'
    niebo.material.uniforms.noc.value=+noc
    const [g,h,n,b,d]=swiatla[v]
    if(document.body.dataset.meteo)opcje.pogoda=({deszcz:'Deszcz',mgla:'Mgła',sucho:'Pogodnie',snieg:'Śnieg',kurz:'Kurz',liscie:'Liście'})[document.body.dataset.meteo]||'Pogodnie'
    moc=document.body.dataset.meteo==='deszcz'?n*.62:n
    mgla=d+(document.body.dataset.meteo==='mgla'?.014:document.body.dataset.meteo==='deszcz'?.006:0)
    barwa.set(g)
    horyzont.set(h)
    promien.set(b)
    if(!noc){
      if(iten){promien.multiply(new T.Color(0xffe6be));mgla*=1.22}
      else if(trasa.id==='gory'){horyzont.multiply(new T.Color(0xc9e6ff));mgla*=.85}
      else if(trasa.id==='morze'){barwa.multiply(new T.Color(0x9cffee));mgla*=1.12}
    }
    if(natychmiast)przejscie(1)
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
  const pigment=new T.Color()
  function pas(a,b,c,d,kolor,zmiana=.06){
    const k=pigment.set(kolor).multiplyScalar(1-zmiana*los())
    for(const v of [a,b,c,b,d,c]){
      ziemia.push(v.x,v.y,v.z)
      barwy.push(k.r,k.g,k.b)
    }
  }
  function grunt(m,x){
    const v=szlak(m,x)
    if(trasa.id==='stadion')return v
    if(trasa.id==='morze'&&x<-2.9){v.y-=(Math.abs(x)-2.9)*.26;return v}
    if(trasa.id==='gory'&&x<-2.9){v.y-=(Math.abs(x)-2.9)*1.78;return v}
    if(miasto&&x>=-2.9)return v
    if(x>3.3)v.y+=Math.min(1,(x-3.3)/6)*(.32*sin(m/R*14)+.23*cos(m/R*21+x*.32))
    if(iten){v.y+=Math.max(0,Math.abs(x)-2.9)*(.06*sin(m/R*5)+(x>0?.08:-.19));return v}
    if(x<-2.9) v.y-=(Math.abs(x)-2.9)*(.42+.15*cos(m/R*5))
    if(x>2.9) v.y+=(x-2.9)*(.32+.18*sin(m/R*7)+.09*cos(m/R*15))
    return v
  }
  const pasy=[-30,-6,-3.3,-2.9,-2.6,-2.53,-1.6,1.6,2.53,2.6,2.9,3.3,7,15,32,63,105]
  const kolory=[0x86a954,0x97b65c,0xaaa074,0xc89b72,0xfde5b6,0xd9ad81,0xdcb387,0xd9ad81,0xfde5b6,0xc89b72,0xaaa074,0x91b75a,0x68934c,0x5c874f,0x487457,0x3e6855]
  if(stadion){
    pasy.splice(0,pasy.length,-32,-.35,-.3)
    kolory.splice(0,kolory.length,0x378351,0xffffff)
    for(let i=1;i<=8;i++){
      const x=i*W-.30
      pasy.push(x)
      kolory.push(i%2?0xc04432:0xb83c2d)
    }
    pasy.push(11,28)
    kolory.push(0x295a76,0x1b2537)
  }
  if(miasto)kolory.fill(0x424652)
  // Na prostej wszystkie tory są współliniowe. Zachowaj gęstą siatkę na łukach.
  for(let m=0,krokTerenu;m<(stadion?400:petla);m+=krokTerenu){
    krokTerenu=stadion?(m%200>=B?Math.min(4,200-m%200):.5):2
    if(m%64<krokTerenu)yield
    // Ten sam ciąg pseudolosowy dla wyposażenia i widowni.
    if(stadion)for(let k=.5;k<krokTerenu;k+=.5)for(let i=1;i<pasy.length;i++)los()
    for(let i=1;i<pasy.length;i++){
      const a=pasy[i-1],b=pasy[i]
      pas(grunt(m,a),grunt(m,b),grunt(m+krokTerenu,a),grunt(m+krokTerenu,b),(stadion?kolory[i-1]:trasa.id==='morze'&&i<5?0xffdb94:trasa.id==='gory'&&(i<4||i>10)?0x687078:iten?(i>=4&&i<=10?0xbd4d2a:i<4?0xbf8e42:0x949344):i>=6&&i<=8?trasa.kolor:kolory[i-1]),stadion?.045:a>3?.3:.03)
    }
  }
  // Korona gór z dwoma grzbietami i plamami śniegu.
  for(let j=0;j<(trasa.id==='morze'||trasa.id==='stadion'?0:2);j++){
    const grzbiet=[]
    for(let i=0;i<160;i++){
      const a=2*pi*i/160
      const x=cos(a),z=sin(a)
      const h=trasa.id==='gory'?45+j*35+Math.abs(sin(a*6))*56+los()*16:iten?19+14*j+9*sin(a*8)+los()*2:polska?18+j*32+Math.abs(sin(a*5+j))*22+sin(a*14)*6+los()*8:21+j*21+Math.abs(sin(a*7+j))*31+los()*19
      const d=213+j*54
      grzbiet.push([new T.Vector3(x*(d-38),-4,z*(d-38)),new T.Vector3(x*d,h*.77,z*d),new T.Vector3(x*(d+8),h,z*(d+8))])
    }
    grzbiet.forEach(([a,b,c],i)=>{
      const [d,e,f]=grzbiet[(i+1)%grzbiet.length]
      pas(a,b,d,e,j?0x555d88:0x25445b,.35)
      pas(b,c,e,f,j&&c.y>68?0xffefe3:0x698298,.22)
    })
  }
  yield
  const teren=powierzchnia(ziemia,barwy)
  // Tafla z proceduralnymi falami, odbiciem nieba i smugą słońca.
  const woda=new T.ShaderMaterial({
    uniforms:{lustro:{value:null},macierz:{value:new T.Matrix4()},odbicia:{value:0},czas:{value:0},niebo:niebo.material.uniforms.brzeg,detal:{value:0}},
    vertexShader:`varying vec3 punkt;
      void main(){vec4 p=modelMatrix*vec4(position,1.);punkt=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 punkt;
      uniform float czas,detal,odbicia;
      uniform sampler2D lustro;
      uniform mat4 macierz;
      uniform vec3 niebo;
      void main(){
        vec2 p=punkt.xz;
        vec3 v=normalize(cameraPosition-punkt);
        float a=sin(p.x*1.32+sin(p.y*1.8+p.x*.72)*1.3+p.y*2.7+czas*1.4);
        float b=sin(p.y*5.1-p.x*.4+a*1.65+cos(p.x*3.)+czas*1.9);
        float c=detal>0.?sin(p.y*21.+a*4.+czas*3.):0.;
        vec3 n=normalize(vec3(.023*a,1.,.026*b+.011*c));
        float fr=pow(1.-clamp(dot(v,n),0.,1.),3.);
        vec3 r=reflect(-v,n);
        float glans=pow(max(0.,dot(r,normalize(vec3(-.63,.32,-1.)))),72.);
        float brzeg=smoothstep(94.,123.,length(p)+.42*a+.23*b);
        float kat=atan(r.z,r.x);
        float gory=.19+.08*sin(kat*5.)+.035*cos(kat*17.)+.013*sin(kat*68.);
        vec3 odbicie=mix(vec3(.08,.14,.21),niebo,smoothstep(gory-.07,gory+.1,r.y));
        if(odbicia>.5){
          vec4 q=macierz*vec4(punkt,1.);
          vec2 uv=q.xy/q.w*.5+.5+vec2(a*.002,b*.007);
          float k=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
          odbicie=mix(odbicie,texture2D(lustro,uv).rgb,.88*smoothstep(0.,.04,k));
        }
        vec3 barwa=mix(mix(vec3(.008,.102,.136),vec3(.045,.38,.32),brzeg),odbicie,fr);
        barwa*=.26+.74*smoothstep(.04,.5,niebo.r);
        barwa+=vec3(1.,.76,.42)*glans*niebo.r*1.52+vec3(.006,.014,.021)*(a+b+.3*c);
        gl_FragColor=vec4(barwa,1.);
        #include <colorspace_fragment>
      }`
  })
  const jezioro=dodaj(new T.CircleGeometry(R+6,150),woda)
  jezioro.rotation.x=-pi/2
  // Używamy projekcji z ostatniej aktualizacji, także między odbiciami.
  let lustro,ostatnieOdbicie=-1,koszt=0,sciany=0
  const odbita=new T.PerspectiveCamera()
  const brzeg=[new T.Plane(new T.Vector3(0,1,0),0)]
  function odbij(t,dt){
    koszt=sciany=0
    if(!woda.uniforms.odbicia.value||dt&&t>=ostatnieOdbicie&&t-ostatnieOdbicie<.13*(1+poziom*2))return
    ostatnieOdbicie=t
    lustro??=new T.WebGLRenderTarget(384,216)
    odbita.copy(oko)
    odbita.position.y*=-1
    odbita.lookAt(cel.x,-cel.y,cel.z)
    odbita.updateMatrixWorld()
    woda.uniforms.macierz.value.multiplyMatrices(odbita.projectionMatrix,odbita.matrixWorldInverse)
    const klip=r.clippingPlanes,cienie=r.shadowMap.autoUpdate
    jezioro.visible=false
    try{
      r.clippingPlanes=brzeg
      r.shadowMap.autoUpdate=false
      r.setRenderTarget(lustro)
      r.render(scena,odbita)
      koszt=r.info.render.calls
      sciany=r.info.render.triangles
      woda.uniforms.lustro.value=lustro.texture
    }finally{
      r.setRenderTarget(null)
      r.clippingPlanes=klip
      r.shadowMap.autoUpdate=cienie
      jezioro.visible=true
    }
  }
  // Instancje zamiast tysięcy obiektów na scenie.
  function partia(geo,n,cien=false){
    const m=new T.InstancedMesh(geo,new T.MeshLambertMaterial({flatShading:true}),n)
    m.castShadow=cien
    m.receiveShadow=true
    m.count=0
    grupa.add(m)
    return m
  }
  const tmp=new T.Object3D(),barwnik=new T.Color()
  function inst(m,v,w,h,d,kolor,kat=0){
    tmp.position.copy(v)
    tmp.scale.set(w,h,d)
    tmp.rotation.set(0,kat,0)
    tmp.updateMatrix()
    m.setMatrixAt(m.count,tmp.matrix)
    m.setColorAt(m.count++,barwnik.set(kolor))
  }
  yield
  const pnie=partia(new T.CylinderGeometry(.66,1,1,6),1300,true)
  // Nieregularne piętra gałęzi na wspólnej geometrii.
  const korona=new T.ConeGeometry(1,1,13,4)
  const punkty=korona.attributes.position
  for(let i=0;i<punkty.count;i++){
    const x=punkty.getX(i),z=punkty.getZ(i),y=punkty.getY(i)
    const kat=Math.atan2(z,x)
    const w=1+.17*sin(kat*6+y*16)+.1*cos(kat*4)
    punkty.setXYZ(i,x*w,y+.085*sin(kat*5)*Math.hypot(x,z),z*w)
  }
  korona.computeVertexNormals()
  const igly=partia(korona,3900,true)

  const liscie=partia(new T.DodecahedronGeometry(1),1300,true)
  for(let i=0;i<(polska?290:trasa.las);i++){
    const m=los()*petla
    const x=los()<.14&&m>40&&m<760&&(!polska||m>125&&m<245||m>490&&m<620)?-3.8-los()*3:(m<46||m>760?10:5)+los()**2*55
    if(stadion||miasto&&x<17||trasa.id==='morze'&&Math.abs(m%200-30)<9||(['morze','gory'].includes(trasa.id)&&x<6))continue
    if(polska&&m>318&&m<398&&x<16)continue
    const v=grunt(m,x)
    const h=Math.min(4+los()*9,polska?(Math.abs(x)-2.75)*4:20)
    const y=v.y
    v.y=y+h*.24
    inst(pnie,v,h*.023,h*.55,h*.023,0x634335)
    if(trasa.id==='iten'){
      v.y=y+h*.6
      inst(liscie,v,h*.48,h*.14,h*.43,0x81973a)
    }else if(los()<.77){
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
  yield
  const kamienie=partia(new T.DodecahedronGeometry(1),3400)
  const trawy=partia(new T.ConeGeometry(1,1,4),4500)
  for(let i=0;i<3400;i++){
    if(i%640===0)yield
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
    if(i%640===0)yield
    const m=los()*petla
    const v=grunt(m,(los()<.5?-1:1)*(3+los()**2*4.3))
    v.y+=.1
    inst(trawy,v,.09,.18+los()*.55,.08,i%13===0?0xffdd66:i%2?0x93af39:0x517e36)
  }
  const fale=partia(new T.BoxGeometry(),1300)
  for(let i=0;i<1300;i++){
    if(i%640===0)yield
    const a=los()*pi*2,d=Math.sqrt(los())*(R-7)
    inst(fale,new T.Vector3(cos(a)*d,.027,sin(a)*d),.4+los()*2,.016,.045,i%4?0x4caeba:0xa2e1da,a)
  }
  // Pomost, żagle i barwne boje ułatwiają rozpoznanie brzegu i kierunku biegu.
  yield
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
  if(polska){
    for(let i=0;i<18;i++){
      const v=szlak(35,-3-i*.12)
      v.y=.44+(szlak(35).y-.44)*(1-i/18)
      inst(pomost,v,.125,.18,2.1,0x966340,35/R)
    }
    const trzcina=partia(new T.ConeGeometry(1,1,4),900)
    for(let j=0;j<45;j++){
      const m=j*17.73
      if(m>31&&m<39)continue
      for(let i=0;i<20;i++){
        const d=m+sin(i*4.3)*2.1
        const v=grunt(d,-2.9-szlak(d).y/(.42+.15*cos(d/R*5))+.28*cos(i))
        v.y=.22
        inst(trzcina,v,.047,.45+.6*Math.abs(sin(i)),.056,i%3?0x809143:0xe6be68,d)
      }
    }
  }
  const lodzie=[]
  for(const [x,z,h] of [[85,-36,7],[66,-22,5],[29,-78,9],[-75,44,6],[56,65,8]]){
    const lodz=new T.Group()
    scena.add(lodz)
    lodzie.push(lodz)
    lodz.position.set(x,0,z)
    lodz.scale.setScalar(h/6)
    lodz.rotation.y=-.63
    const kadlub=dodaj(new T.CylinderGeometry(1,.7,.62,8),new T.MeshLambertMaterial({color:0x9c422f}),lodz)
    kadlub.scale.x=2.6
    kadlub.position.y=.32
    const maszt=dodaj(new T.CylinderGeometry(.036,.054,6,6),new T.MeshLambertMaterial({color:0x523a2a}),lodz)
    maszt.position.y=3.45
    const listwa=dodaj(new T.BoxGeometry(4.5,.1,.86),new T.MeshLambertMaterial({color:0xffe6bc}),lodz)
    listwa.position.y=.68
    const flaga=dodaj(new T.BoxGeometry(.83,.29,.03),new T.MeshBasicMaterial({color:0xff5d27}),lodz)
    flaga.position.set(.4,6.34,0)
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
  // Grupy przy brzegu. Najdalsze szczegóły tracą gęstość stopniowo.
  const detale=partia(new T.IcosahedronGeometry(1,0),2800)
  const lodygi=partia(new T.ConeGeometry(1,1,5),2800)
  for(let i=0;i<350;i++){
    const m=los()*petla,bok=los()>.5?-1:1
    for(let j=0;j<8;j++){
      const v=grunt(m+los()*1.8,bok*(3.25+los()*2))
      const h=.14+los()*.44
      v.y+=h/2
      inst(lodygi,v,.042,h,.045,0x697f32)
      v.y+=h/2
      inst(detale,v,.058,.048,.052,[0xffd75a,0xff8840,0xfffaf0,0xa9a4ff][i%4])
    }
  }
  const krzewy=partia(new T.IcosahedronGeometry(1,1),1080,true)
  for(let i=0;i<360;i++){
    const m=los()*petla,x=(m>760?9:4)+los()*8
    for(let j=0;j<3;j++){
      const v=grunt(m+j*.46,x+los()),h=.3+los()*.74
      v.y+=h*.28
      inst(krzewy,v,h*.97,h*.83,h*1.14,[0x376f4d,0x6a913f,0x9ca747][j],los()*pi)
    }
  }
  // Fragmenty gór w oddali. Warstwa chmur zmienia położenie bez nowych obiektów.
  const obloki=partia(new T.IcosahedronGeometry(1,1),160)
  for(let i=0;i<20;i++){
    const a=los()*pi*2,y=62+los()*55
    for(let j=0;j<8;j++){
      const d=a+j*.031
      inst(obloki,new T.Vector3(cos(d)*255,y+los()*6,sin(d)*255),
        14+los()*8,3+los()*6,13+los()*8,0xfff8ec,-d)
    }
  }
  const ptaki=partia(new T.ConeGeometry(1,1,3),24)
  for(let i=0;i<12;i++){
    const v=new T.Vector3(85-i*1.8,12+sin(i)*2,-42-Math.abs(i-6)*2)
    inst(ptaki,v,.67,.085,.18,0x354854,i*.06)
    v.x+=1
    inst(ptaki,v,.67,.085,.18,0x354854,-i*.06)
  }
  const droga=partia(new T.BoxGeometry(),160)
  for(let i=0;i<80;i++)for(const bok of [-1,1]){
    const v=grunt(i*10+4,bok*.813)
    v.y+=.018
    inst(droga,v,.064,.012,1.8,0xf5ddb7,azymut(i*10+4))
  }
  slupki.visible=polska
  if(trasa.id==='gory'){
    jezioro.position.y=-26
    pomost.visible=fale.visible=false
    for(const lodz of lodzie)lodz.visible=false
  }
  yield
  const budynki=partia(new T.BoxGeometry(),1200,true)
  const wieze=partia(new T.CylinderGeometry(.8,1,1,10),160,true)
  function bryla(m,x,y,w,h,d,c,mesh=budynki){
    const v=szlak(m,x)
    v.y+=y
    inst(mesh,v,w,h,d,c,azymut(m))
  }
  for(let m=0;m<(stadion?400:800);m+=10){
    if(trasa.id==='miasto'){
      const h=7+los()*27
      bryla(m,12,h/2,9,h,9,m%30?0x40516a:0xc88161)
      for(let j=4;j<h;j+=3)bryla(m,7.44,j,.14,1.1,7,0xd5c0a3)
      bryla(m,-4,2,.12,5,.12,0x283849)
      bryla(m,-4,4.5,.55,.3,.55,0xffdb7a)
    }else if(trasa.id==='morze'&&m%200===30){
      for(let i=0;i<5;i++)bryla(m,10,i*3,2.6-i*.2,3,2.6-i*.2,i%2?0xd33c22:0xfdf6dc,wieze)
      bryla(m,10,14,2,1,2,0xffdb50,wieze)
    }else if(trasa.id==='gory'){
      bryla(m,-3.3,.32,.3,.95,.3,0xebd2a7)
      bryla(m,-3.3,.8,.31,.23,.31,0xc82c31)
    }else if(trasa.id==='iten'&&m%40===0){
      bryla(m,7,1,4,3.8,5,0xc59263)
      bryla(m,7,3,5,.26,6,0x5e4439)
    }
  }
  if(['stadion','iten'].includes(trasa.id)){
    jezioro.material=new T.MeshLambertMaterial({color:trasa.id==='stadion'?0x429653:0xcaa451})
    jezioro.position.y=trasa.id==='stadion'?1.83:0
    for(const lodz of lodzie)lodz.visible=false
    pomost.visible=fale.visible=false
  }
  if(stadion||miasto){
    for(const lodz of lodzie)lodz.visible=false
    pomost.visible=fale.visible=false
  }
  const grupaAreny=uczestnicy({partia,inst,szlak,azymut})
  yield
  const zestaw=(stadion?stadion3D:kolekcja)({id:trasa.id,partia,inst,szlak,grunt,azymut,scena,los,teren,opcje})
  const trener=gospodarz(T,scena,szlak,azymut,opcje)
  const ruchTla=stadion?()=>{}:otoczenie(T,trasa.id,partia,inst,szlak,azymut)
  yield
  const zycie=dolina({polska,iten,scena,partia,inst,grunt,szlak,azymut,los,bryla,teren,igly,trawy,liscie})
  const duch=new T.Group()
  const blask=new T.MeshBasicMaterial({color:0x67fff1,transparent:true,opacity:.6,depthWrite:false})
  for(const [g,y] of [[new T.CapsuleGeometry(.22,.62,4,8),1.04],[new T.SphereGeometry(.18,10,8),1.76]]){
    const czesc=new T.Mesh(g,blask)
    czesc.position.y=y
    duch.add(czesc)
  }
  const partner=duch.clone()
  const bursztynPartnera=blask.clone()
  bursztynPartnera.color.set(0xffbf42)
  for(const p of partner.children)p.material=bursztynPartnera
  scena.add(duch,partner)
  yield
  const biegacz=zawodnik()
  scena.add(biegacz.baza)
  let zestawStroju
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
  yield
  const obiekty=Array.from({length:3},()=>Object.fromEntries(['moneta','brama','skok','przysiad','unik'].map(k=>[k,model(k)])))
  // Statyczne macierze i kolory w paczkach po 25 m. Zmiana LOD dotyka
  // tylko przedziałów w zasięgu wzroku. Nie zmieniamy toru ani przeszkód.
  // Las doliny Świetlika domyka kadr dalej niż pozostałe trasy, więc ma własny zasięg.
  const odleglosci=polska?{Potato:[36,0,0,0],Low:[62,19,0,0],Medium:[85,36,22,18],High:[105,44,26,22],Ultra:[145,65,46,28]}:
    {Potato:[30,0,0,0],Low:[48,0,0,0],Medium:[76,24,0,0],High:[105,44,26,0],Ultra:[145,65,46,28]}
  const paczki=[]
  for(const [mesh,poziom] of [[pnie,0],[igly,0],[liscie,0],[kamienie,1],[trawy,1],[krzewy,2],[detale,3],[lodygi,3]]){
    yield
    if(stadion||miasto&&poziom>0){mesh.visible=false;continue}
    const pojemniki=Array.from({length:32},()=>[])
    const macierz=new T.Matrix4(),kolor=new T.Color()
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,macierz)
      const e=macierz.elements
      const m=(Math.atan2(-e[14],e[12])*R+petla)%petla
      pojemniki[Math.floor(m/25)].push(i)
    }
    mesh.removeFromParent()
    pojemniki.forEach((indeksy,k)=>{
      if(!indeksy.length)return
      const p=new T.InstancedMesh(mesh.geometry,mesh.material,indeksy.length)
      p.receiveShadow=true
      p.castShadow=mesh.castShadow
      indeksy.forEach((i,j)=>{
        mesh.getMatrixAt(i,macierz)
        mesh.getColorAt(i,kolor)
        p.setMatrixAt(j,macierz)
        p.setColorAt(j,kolor)
      })
      p.matrixAutoUpdate=false
      p.computeBoundingSphere()
      grupa.add(p)
      paczki.push({p,m:k*25+12.5,poziom})
    })
    mesh.dispose()
  }
  let sektor=-1,aktywna,skalaDynamiczna=1,poziom=0,skalaBazowa=1,uhd=false,klatka=0
  function widocznosc(m){
    const nr=Math.floor(m/5)
    if(sektor===nr)return
    sektor=nr
    const zasieg=odleglosci[uhd?'Potato':aktywna]
    for(const grupa of paczki){
      const d=(grupa.m-m+petla+40)%petla-40
      const limit=grupa.poziom>3-poziom?0:zasieg[grupa.poziom]*(1-poziom*.13)*((uhd||aktywna==='Potato')&&grupa.poziom>=2 ? .72 : 1)
      grupa.p.visible=limit>0&&d<=limit+12.5&&d>=-22
    }
  }
  const uproszczona=new T.ConeGeometry(1,1,5,1,true)
  const liscLOD=new T.OctahedronGeometry(1)
  const pnieLOD=new T.CylinderGeometry(.66,1,1,4,1,true)
  const krzaki=paczki.filter(({p})=>p.geometry===liscie.geometry||p.geometry===pnie.geometry).map(({p})=>[p,p.geometry])
  const mini=new T.ConeGeometry(1,1,3,1,true)
  const iglaste=paczki.filter(({p})=>p.geometry===korona)
  const ileFal=fale.count
  function jakosc(nazwa,odtworz=false){
    if(!Object.hasOwn(profile,nazwa))return false
    const intel=nazwa==='UHD605'
    if(procesor&&!galeria&&!intel&&nazwa!=='Potato')nazwa='Low'
    if(aktywna===nazwa&&!odtworz)return false
    aktywna=nazwa
    niebo.material.uniforms.lekki.value=+(nazwa==='Potato'||nazwa==='Low'||intel)
    uhd=intel
    if(ostatniProfil!==nazwa||odtworz){regulator.reset(nazwa);ostatniProfil=nazwa;ostatniaKlatka=0}
    skalaBazowa=procesor&&!galeria?(nazwa==='Potato'?.52:uhd?.58:.64):1
    poziom=opcje.auto?regulator.poziom():0
    skalaDynamiczna=skalaBazowa*(1-poziom*.09)
    const [,mapa,ile]=profile[nazwa]
    r.shadowMap.enabled=mapa>0
    slonce.shadow.map?.dispose()
    slonce.shadow.map=null
    slonce.shadow.mapSize.set(mapa||256,mapa||256)
    sektor=-1
    const tani=nazwa==='Potato'||nazwa==='Low'||uhd
    for(const [p,geo] of krzaki)p.geometry=tani?(geo===pnie.geometry?pnieLOD:liscLOD):geo
    for(const {p} of iglaste)p.geometry=uhd||nazwa==='Potato'?mini:tani||nazwa==='Medium'?uproszczona:korona
    for(const lodz of lodzie)lodz.visible=(polska||trasa.id==='morze')&&nazwa!=='Potato'
    fale.count=tani?0:Math.round(ileFal*ile/2600)
    obloki.visible=!polska&&mapa>0
    ptaki.visible=nazwa==='High'||nazwa==='Ultra'
    droga.visible=!polska&&!stadion&&mapa>0
    woda.uniforms.odbicia.value=+(ptaki.visible&&['polska','morze','miasto'].includes(trasa.id))
    if(!woda.uniforms.odbicia.value&&lustro){
      lustro.dispose()
      lustro=woda.uniforms.lustro.value=null
      ostatnieOdbicie=-1
    }
    woda.uniforms.detal.value=ptaki.visible?1:0
    slonce.shadow.radius=nazwa==='Ultra'?2.4:1.2
    r.shadowMap.type=nazwa==='Medium'?T.BasicShadowMap:T.PCFShadowMap
    canvas.dataset.profil=nazwa
    if(odtworz)scena.traverse(m=>{if(m.material)m.material.needsUpdate=true})
    rozmiar()
    return true
  }
  function rozmiar(){
    const w=canvas.clientWidth||1,h=canvas.clientHeight||1
    const limit={Potato:235000,UHD605:295000,Low:420000,Medium:920000,High:1600000,Ultra:2550000}[aktywna]
    const skala=Math.min(profile[aktywna][0],devicePixelRatio,Math.sqrt(limit/(w*h)))
    const ratio=skala*skalaDynamiczna
    canvas.dataset.skala=String(Math.round(skalaDynamiczna*100))

    oko.aspect=w/h
    oko.fov=w<h?68:54
    oko.updateProjectionMatrix()
    if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio))r.setDrawingBufferSize(w,h,ratio)
  }
  const cel=new T.Vector3(),kierunekSwiatla=new T.Vector3(-24,26,-37)
  const cpu={swiat:0,animacja:0,render:0}
  const probka=new T.Vector3()

  let poprzedni=null,tlumienie=1
  function rysuj(g,dt){
    const s=g.s
    const poczatekCPU=performance.now()
    if(dt>0&&s.stan==='gra'){
      const ms=poczatekCPU-ostatniaKlatka
      if(ostatniaKlatka&&opcje.auto&&!galeria)regulator.probka(ms)
      ostatniaKlatka=poczatekCPU
    }else ostatniaKlatka=0
    const stan=opcje.auto&&!galeria?regulator.poziom():0
    if(poziom!==stan){
      poziom=stan
      skalaDynamiczna=skalaBazowa*(1-poziom*.09)
      sektor=-1
      rozmiar()
    }
    const detal=uhd||poziom===3?'Potato':poziom>=2&&aktywna!=='Potato'?'Low':aktywna
    slonce.shadow.autoUpdate=poziom===0
    if(poziom&&klatka++%(1+poziom)===0)slonce.shadow.needsUpdate=true
    ptaki.visible=poziom===0&&(aktywna==='High'||aktywna==='Ultra')
    woda.uniforms.odbicia.value=+(poziom<3&&['High','Ultra'].includes(aktywna)&&(polska||miasto||trasa.id==='morze'))
    widocznosc(s.m)
    niebo.material.uniforms.zegar.value=s.t
    niebo.material.uniforms.chmury.value=['Deszcz','Śnieg','Mgła'].includes(opcje.pogoda)?.23:0
    grupaAreny.pokaz(s,dt)
    zestaw(s,noc,detal)
    ruchTla(s,detal,noc,opcje)
    trener.krok(s,dt,detal)
    const klimat=opcje.pogoda!=='Pogodnie'?opcje.pogoda:
      iten&&s.v>0?'Kurz':polska&&opcje.sezon==='Zima'?'Śnieg':polska&&opcje.sezon==='Jesień'?'Liście':'Pogodnie'
    zycie(s,detal,klimat,opcje.trener,noc,opcje)
    if(dt)przejscie(1-Math.exp(-dt*.8))
    obloki.rotation.y=s.t*.0014
    ptaki.rotation.y=s.t*.037
    ptaki.position.y=.6*sin(s.t*1.6)
    for(let i=0;i<lodzie.length;i++){
      if(aktywna==='Low'&&(polska||trasa.id==='morze'))lodzie[i].visible=lodzie[i].position.distanceToSquared(szlak(s.m,0,probka))<4200
      lodzie[i].rotation.z=.055*sin(s.t*1.25+i)
      lodzie[i].position.y=.06*sin(s.t*1.6+i)
    }
    const at=stadion&&opcje.at
    if(stadion&&noc)wypelnienie.intensity=2.15
    const x=stadion?(at?at.p.bok:s.tryb==='przygoda'||s.tryb==='dzieci'?(1+s.x)*1.22-.10:0):s.x*1.63
    const v=szlak(s.m,x)
    if(at)v.set(at.p.x,1.84,at.p.z)
    const rywal=(obj,m,i)=>{
      if(!stadion)return obj.position.copy(szlak(m,i===2?1.62:-1.62))
      const q=linia(m,i)
      obj.position.set(q.x,1.84,q.z)
    }
    partner.visible=Number.isFinite(g.partner)&&g.partner<=800&&Math.abs(g.partner-s.m)<65
    if(partner.visible)rywal(partner,g.partner,2)
    duch.visible=Number.isFinite(g.duch)&&g.duch>s.m+.5&&g.duch<s.m+65
    if(duch.visible)rywal(duch,g.duch,1)
    biegacz.baza.position.copy(v)
    biegacz.baza.rotation.y=at?at.p.kat:azymut(s.m)
    const stok=Math.atan((szlak(s.m+1).y-szlak(s.m-1).y)/2)
    biegacz.baza.rotation.order='YXZ'
    biegacz.baza.rotation.x=stok
    if(zestawStroju!==opcje.ubior){
      zestawStroju=opcje.ubior
      biegacz.ubierz(zestawStroju)
    }
    const startPozy=performance.now()
    biegacz.poza(s,stok,g.stroj,Math.sin(azymut(s.m+1)-azymut(s.m-1))/2)
    cpu.animacja=performance.now()-startPozy
    cien.position.copy(v)
    cien.position.y+=.033
    cien.rotation.order='YXZ'
    cien.rotation.y=biegacz.baza.rotation.y
    cien.rotation.x=-pi/2+stok
    const poczatek=Math.floor(s.m/25)
    for(let i=0;i<3;i++){
      if(at||stadion&&opcje.stadionMenu){for(const o of Object.values(obiekty[i]))o.visible=false;continue}
      const z=g.naTrasie(poczatek+i)
      const pula=obiekty[i]
      for(const k in pula)pula[k].visible=false
      if(z.m>petla)continue
      const o=pula[z.typ]
      o.visible=true
      o.position.copy(szlak(z.m,stadion?(z.typ==='brama'?1.12:odsun(2+z.tor)):z.typ==='brama'?0:z.tor*1.63))
      o.rotation.y=azymut(z.m)+(z.typ==='moneta'?sin(s.t*3)*.65:0)
    }
    const widok=s.stan==='gotowy'||s.stan==='koniec'
    const film=opcje.stabilna?0:Math.sin(s.t*.23)
    const kamery={
      'Pościg':[4.65+(opcje.stabilna?0:s.v*.074),.32,1.66,6,-.46,1.45],
      'Blisko':[2.78,.53,1.45,5,-.4,1.66],
      'Oczy':[0,0,1.67,15,0,1.46],
      'Bok':[1.1,-3.6,1.25,1,0,1.05],
      'Panorama':[6,3.8,3.5,4,-4.6,.38],
      'Dron':[9,0,16,6,0,0],
      'Przy trasie':[opcje.stabilna?3:(s.m%18)-9,-2.5,1.27,0,0,1.08],
      'Film':[5+film*2,film*4,2.7+film,3,-film*2,1.48]
    }
    let [tylM,bok,h,celM,dx,hy]=widok?[4.9,3.8,1.76,4,-7.8,1.52]:kamery[opcje.kamera]
    if(rezerwa&&s.m>770&&!opcje.stabilna&&opcje.kamera==='Pościg'){
      const u=(s.m-770)/30
      h+=.62*u*u*(3-2*u)
      dx*=1-u
    }
    // Obniż także kamerę za zawodnikiem, zanim przekroczy portal tunelu.
    const dystans=trasa.id==='gory'?Math.min(Math.abs(s.m-111.5),Math.abs(s.m-541.5)):Infinity
    const tunel=dystans<27
    const zjazd=Math.min(1,Math.max(0,(47-dystans)/20))
    h-=Math.max(0,h-2.72)*zjazd*zjazd*(3-2*zjazd)
    const limit=2.55
    const przesuniecie=Math.min(limit,Math.max(-limit,bok+x))
    const za=opcje.kamera==='Bok'?1.25+Math.max(0,1.7-Math.abs(przesuniecie-x)):tylM
    const tyl=szlak(s.m-za,przesuniecie)
    tyl.y=Math.max(v.y+h,grunt(s.m-za,przesuniecie).y+.45)
    const przod=szlak(s.m+celM,x*.82+dx)
    przod.y+=hy
    if(at){
      const a=at.p.kat,ox=cos(a),oz=-sin(a)
      // Układ lokalny również na prostej 100 m i na stycznej po zejściu.
      tyl.set(v.x+ox*bok-oz*za,v.y+h,v.z+oz*bok+ox*za)
      // Zewnętrzny tor zostawia mniej miejsca na panoramiczne ujęcia.
      const dz=tyl.z-Math.max(-L/2,Math.min(L/2,tyl.z)),r=Math.hypot(tyl.x,dz)
      if(r>48.5&&h<11){tyl.x*=48.5/r;tyl.z+=dz*(48.5/r-1)}
      przod.set(v.x+ox*dx+oz*celM,v.y+hy,v.z+oz*dx-ox*celM)
    }
    biegacz.baza.visible=widok||opcje.kamera!=='Oczy'
    cien.visible=biegacz.baza.visible
    const ujecie=opcje.kamera+":"+g.ujecie
    // Wygładź pobliskie przełączenie. Nie interpoluj przez trybuny ani portal.
    const blisko=poprzedni&&!tunel&&!poprzedni.startsWith('Oczy:')&&oko.position.distanceToSquared(tyl)<(at?36:9)&&opcje.kamera!=='Oczy'
    const k=((poprzedni===ujecie&&oko.position.distanceToSquared(tyl)<400)||blisko)&&dt>0&&opcje.kamera!=='Przy trasie'?1-Math.exp(-(opcje.stabilna?6:14)*dt):1
    poprzedni=ujecie
    tlumienie=k
    oko.position.lerp(tyl,k)
    if(tunel)oko.position.y=Math.min(oko.position.y,tyl.y)
    cel.lerp(przod,k)
    oko.lookAt(cel)
    niebo.position.copy(oko.position)
    slonce.target.position.copy(v)
    slonce.position.copy(v).add(kierunekSwiatla)
    woda.uniforms.czas.value=s.t
    fale.rotation.y=.001*sin(s.t*.7)
    const przedGPU=performance.now()
    cpu.swiat=przedGPU-poczatekCPU-cpu.animacja
    odbij(s.t,dt)
    r.render(scena,oko)
    if(stary){stary.usun();stary=null}
    cpu.render=performance.now()-przedGPU
    if(s.stan==='gra')kolejka.wyslano()
    else kolejka.zwolnij()
  }
  function usun(){
    trener.zwolnij()
    const zasoby=new Set([liscLOD,pnieLOD,mini,pnie.geometry,liscie.geometry,lustro,uproszczona,korona,woda,slonce.shadow.map])
    scena.traverse(o=>{
      zasoby.add(o.geometry)
      for(const mat of [o.material].flat()){zasoby.add(mat);zasoby.add(mat?.map)}
      if(o.isInstancedMesh)zasoby.add(o)
    })
    for(const z of zasoby)z?.dispose()
    r.renderLists.dispose()
  }
  return {wieslaw:trener.podlacz,arena:grupaAreny.arena,opcje,szlak,wybierz,przygotuj,usun,zwolnij,gotowa:kolejka.gotowa,jakosc,pora,rysuj,rozmiar,info:()=>({...r.info.memory,cpu:{...cpu},budowa:{...budowa},poziom,tlumienie,plynnosc:tlumienie,wywolania:r.info.render.calls+koszt,trojkaty:r.info.render.triangles+sciany,programy:r.info.programs.length,profil:aktywna,skala:skalaDynamiczna,szerokosc:canvas.width,wysokosc:canvas.height})}
}
}
