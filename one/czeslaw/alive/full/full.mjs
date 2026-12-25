// Wariant Full: własny mały obraz 3D. Interfejs z kontraktu postaci (one/czeslaw/INTEGRACJA-ALIVE.md, część 6).
import {T,wczytaj,studio,POZIOMY} from './scena.mjs'
import {zycie} from './rdzen.mjs'
// środek kadru, wysokość i szerokość pola w metrach
export const KADRY={twarz:[1.612,.47,.40],popiersie:[1.385,.96,.80],postac:[.925,2.02,1.02]}
export async function zbuduj({kontener,adres=p=>new URL('../'+p,import.meta.url).href,kadr='popiersie',ograniczony=false,sygnal,jakosc='zwykly',przezroczysty=true,ziarno}={}){
  const q=POZIOMY[jakosc]??POZIOMY.zwykly,cv=document.createElement('canvas');Object.assign(cv.style,{display:'block',width:'100%',height:'100%'});cv.setAttribute('aria-hidden','true')
  const gl=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:przezroczysty,powerPreference:'low-power',preserveDrawingBuffer:jakosc==='wysoki'})
  gl.toneMapping=T.NeutralToneMapping;gl.toneMappingExposure=1.02;gl.shadowMap.enabled=!!q.cien;gl.shadowMap.type=T.PCFSoftShadowMap
  let koniec=false,raf=0,stoi=false,ost=0,kam=new T.PerspectiveCamera(24,1,.1,20),dpr=Math.min(q.dpr,globalThis.devicePixelRatio||1),zn=null,m,z,ro
  const zwolnij=()=>{if(koniec)return;koniec=true;cancelAnimationFrame(raf);ro?.disconnect();m?.zwolnij();zn?.zwolnij();gl.dispose();gl.forceContextLoss();cv.remove();sygnal?.removeEventListener('abort',zwolnij)}
  sygnal?.addEventListener('abort',zwolnij)
  try{m=await wczytaj(gl,adres,POZIOMY[jakosc]?jakosc:'zwykly')}catch(e){zwolnij();throw e}
  if(koniec||sygnal?.aborted){m.zwolnij();zwolnij();throw new DOMException('przerwano','AbortError')}
  zn=studio(gl,{cien:q.cien});zn.scena.add(m.postac);z=zycie(T,{korzen:m.postac,kosci:m.kosci,siatki:m.siatki,oczy:m.oczy},{ograniczony,ziarno:ziarno??(Date.now()&65535)})
  function rozmiar(){
    const w=kontener.clientWidth||300,h=kontener.clientHeight||375;gl.setPixelRatio(dpr);gl.setSize(w,h,false);const[y,H,W]=KADRY[kadr]??KADRY.popiersie,a=w/h,pole=Math.max(H,W/a),d=pole/2/Math.tan(12*Math.PI/180);kam.aspect=a;kam.position.set(d*.035,y+pole*.035,d+.12);kam.lookAt(0,y,.03);kam.updateProjectionMatrix();rysuj()
  }
  const rysuj=()=>{if(!koniec)gl.render(zn.scena,kam)}
  // 30 klatek na sekundę wystarcza rozmowie. Gdy karta nie nadąża, najpierw spada ostrość obrazu.
  let wolne=0,klatek=0,sumaMs=0
  function klatka(t){
    if(koniec||stoi)return;raf=requestAnimationFrame(klatka);const dt=(t-ost)/1000;if(dt<1/31)return;ost=t;const a=performance.now();z.krok(Math.min(dt,.1));rysuj();sumaMs+=performance.now()-a;klatek++
    if(dt>.05&&dt<.5){if(++wolne>25&&dpr>.75){dpr=Math.max(.75,dpr*.8);wolne=0;rozmiar()}}else wolne=Math.max(0,wolne-1)
  }
  kontener.append(cv);rozmiar();ro=new ResizeObserver(rozmiar);ro.observe(kontener)
  const raz=()=>{if(ograniczony&&!koniec){z.krok(.03);rysuj()}}
  if(!ograniczony)raf=requestAnimationFrame(t=>{ost=t;klatka(t)})
  return{
    stan(n,o){if(!koniec){z.stan(n,o);raz()}},usta(n){if(!koniec){z.usta(n);raz()}},mow(t){if(!koniec){z.mow(t);raz()}},
    pauza(t){if(koniec||ograniczony||stoi===!!t)return;stoi=!!t;cancelAnimationFrame(raf);if(!stoi)raf=requestAnimationFrame(t=>{ost=t;klatka(t)})},
    zwolnij,
    // ponad kontrakt: dokładne usta dla nagrań z czasami głosek, pojedyncze gesty, kierunek wzroku
    wizem(n,moc){if(!koniec)z.wizem(n,moc)},gest(n){return!koniec&&z.gest(n)},emocja(n){if(!koniec){z.emocja(n);raz()}},patrz(x,y){if(!koniec)z.patrz(x,y)},chod(v){if(!koniec)z.chod(v)},
    kadr(k){kadr=KADRY[k]?k:kadr;rozmiar()},
    pomiar(){const r={klatek,ms:klatek?sumaMs/klatek:0,dpr,trojkaty:gl.info.render.triangles,wywolania:gl.info.render.calls,tekstury:gl.info.memory.textures,geometrie:gl.info.memory.geometries};klatek=sumaMs=0;return r},
    reczne:{krok:d=>z.krok(d),rysuj,zycie:z,kamera:kam,gl,scena:zn.scena,T,model:m}
  }
}
