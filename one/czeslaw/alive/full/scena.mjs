// Wygląd Wiesława w three.js: materiały, światło, poziomy jakości. Nie wie nic o rozmowie ani o danych.
import * as T from './three.mjs'
// Poziomy od najlżejszego. „wysoki” to pełna siatka i tekstury 2048 do luster, wideo i zdjęć; w zwykłym One go nie ma.
export const POZIOMY={
  oszczedny:{dpr:1,cien:0,fizyczny:false},
  zwykly:{dpr:1.5,cien:1024,fizyczny:false},
  wysoki:{dpr:2,cien:2048,fizyczny:true}
}
// Studio rysowane z prostych powierzchni zamiast pobieranej mapy otoczenia: nic nie idzie do sieci.
function otoczenie(gl){
  const s=new T.Scene(),p=(k,i,x,y,z,w,h)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(k).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)}
  s.background=new T.Color('#4b5058').multiplyScalar(.55)
  p('#fff1df',7,3,4,4,3,2.4);p('#cfe0ff',2.4,-5,2,2,3,5);p('#ffffff',3.5,0,6,-1,5,3);p('#ff9a5c',1.6,4,1,-4,2,4);p('#6b5a4c',.8,0,-5,0,12,12)
  const g=new T.PMREMGenerator(gl),t=g.fromScene(s,.035).texture;g.dispose();s.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});return t
}
// Skóra: ciepłe światło przechodzące przez cienkie partie i miękka granica cienia. Tanie przybliżenie, bez dodatkowych przebiegów.
const cialo=m=>{m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>',`#include <lights_fragment_begin>
#if NUM_DIR_LIGHTS>0
{ vec3 L=directionalLights[0].direction; float n=dot(normal,L); float w=clamp((n+.38)/1.38,0.,1.); float o=clamp(n,0.,1.);
  reflectedLight.directDiffuse+=(w*w-o*.98)*step(o,w*w)*vec3(.62,.17,.09)*directionalLights[0].color*diffuseColor.rgb*.34; }
#endif`)};m.customProgramCacheKey=()=>'cialo';return m}
export async function wczytaj(gl,adres,poziom='zwykly'){
  const q=POZIOMY[poziom],tl=new T.TextureLoader(),an=Math.min(q.fizyczny?8:4,gl.capabilities.getMaxAnisotropy()),tex=[],czeka=[],kat=poziom==='wysoki'?'wysoki/':'full/'
  const t=(n,barwa=true)=>{let ok;czeka.push(new Promise(r=>ok=r));const x=tl.load(adres((poziom==='wysoki'?'wysoki/':'full/t/')+n+'.webp'),ok,undefined,ok);x.flipY=false;x.colorSpace=barwa?T.SRGBColorSpace:T.NoColorSpace;x.anisotropy=an;x.wrapS=x.wrapT=T.RepeatWrapping;tex.push(x);return x}
  const Mat=q.fizyczny?T.MeshPhysicalMaterial:T.MeshStandardMaterial,sheen=q.fizyczny?{sheen:.5,sheenRoughness:.6,sheenColor:new T.Color('#8ea2c4')}:{}
  const nm=(n,s=1)=>({normalMap:t(n+'-n',false),normalScale:new T.Vector2(s,-s)})
  const M={
    skora:()=>{const r=t('skora-r',false);return cialo(new Mat({map:t('skora'),...nm('skora',1.0),roughnessMap:r,roughness:1,envMapIntensity:.85,...(q.fizyczny?{specularIntensity:.75}:{})}))},
    oko:()=>new Mat({map:t('oko'),roughness:.07,envMapIntensity:1.15,...(q.fizyczny?{clearcoat:1,clearcoatRoughness:.02}:{})}),
    emalia:()=>new Mat({vertexColors:true,roughness:.25,side:T.DoubleSide,envMapIntensity:.5}),
    wlos:()=>new Mat({vertexColors:true,roughness:.62,side:T.DoubleSide,envMapIntensity:.8}),
    czapka:()=>new Mat({map:t('czapka'),...nm('czapka'),roughness:.95,...sheen}),
    bluza:()=>new Mat({map:t('bluza'),...nm('bluza'),roughness:.86,side:T.DoubleSide,...sheen}),
    spodnie:()=>new Mat({map:t('spodnie'),...nm('spodnie'),roughness:.88,side:T.DoubleSide,...sheen}),
    sciagacz:()=>new Mat({map:t('sciagacz'),...nm('sciagacz'),vertexColors:true,roughness:.94,side:T.DoubleSide}),
    but_l:()=>new Mat({map:t('but_l'),...nm('but_l'),roughness:.8}),but_r:()=>new Mat({map:t('but_r'),...nm('but_r'),roughness:.8}),
    guma:()=>new Mat({vertexColors:true,roughness:.7}),metal:()=>new Mat({vertexColors:true,roughness:.28,metalness:.85,envMapIntensity:1.3}),tarcza:()=>new Mat({map:t('tarcza'),roughness:.12,envMapIntensity:.8})
  }
  const g=await new T.GLTFLoader().loadAsync(adres(kat+(poziom==='wysoki'?'wieslaw-wysoki.glb':'wieslaw.glb'))),got={},postac=g.scene,kosci={},siatki=[]
  postac.traverse(o=>{
    if(o.isBone)kosci[o.name]=o
    if(!o.isMesh)return
    const n=o.material.name;o.material.dispose();o.material=got[n]??=(M[n]??M.guma)();o.castShadow=!!q.cien&&n!=='oko';o.receiveShadow=!!q.cien&&!['oko'].includes(n);o.frustumCulled=false
    if(n==='emalia')o.castShadow=false
    siatki.push(o)
  })
  await Promise.all(czeka)
  const oczy=['oko_l','oko_p'].map(n=>postac.getObjectByName(n))
  return {postac,kosci,siatki,oczy,zwolnij(){siatki.forEach(o=>{o.geometry.dispose();o.skeleton?.dispose()});Object.values(got).forEach(m=>m.dispose());tex.forEach(x=>x.dispose())}}
}
export function studio(gl,{cien=1024}={}){
  const s=new T.Scene();s.environment=otoczenie(gl);s.environmentIntensity=.95
  const k=new T.DirectionalLight('#fff0de',2.7);k.position.set(1.6,3.2,3.1);k.target.position.set(0,1.1,0);s.add(k,k.target)
  if(cien){k.castShadow=true;k.shadow.mapSize.set(cien,cien);Object.assign(k.shadow.camera,{left:-1.15,right:1.15,top:1.25,bottom:-1.3,near:.5,far:8});k.shadow.bias=-.0004;k.shadow.normalBias=.012;k.shadow.radius=5}
  const b=new T.DirectionalLight('#ffb27a',1.5);b.position.set(-2.4,2.6,-2.6);b.target.position.set(0,1.2,0);s.add(b,b.target)
  return {scena:s,zwolnij(){s.environment.dispose();k.shadow.map?.dispose();k.dispose();b.dispose()}}
}
export {T}
