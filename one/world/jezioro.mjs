import * as T from './three.module.js'
import {zawodnik} from './postac.mjs'

// Sylwetka świerka na dwóch przecinających się płaszczyznach.
// Jedna mapa alfa dla całego lasu, generowana raz przy wejściu do sektora.
function swierk(los){
  const c=document.createElement('canvas')
  c.width=256;c.height=512
  const g=c.getContext('2d')
  g.fillStyle='#755036'
  g.fillRect(125,40,6,472)
  for(let i=0;i<180;i++){
    const t=1-i/180,y=10+t*410,b=i%2?1:-1
    const l=b*(7+t*110)*(.45+.55*los())
    const ton=Math.floor(110+95*los()+44*(1-t))
    g.strokeStyle='rgb('+[ton,ton,ton]+')'
    g.lineWidth=2+t*3
    g.beginPath()
    for(let j=0;j<26;j++){
      const u=j/26,x=128+l*u,h=y+Math.abs(l)*(.55*u-.22*u*u)
      g.moveTo(x,h)
      g.lineTo(x+b*los()*(6+12*t),h+(los()-.38)*(12+t*35))
    }
    g.stroke()
  }
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  return map
}
export function dolina({polska,iten,scena,partia,inst,grunt,szlak,azymut,los,bryla,teren,igly,trawy,liscie}){
  const czas={value:0},mokro={value:0},noc={value:0}
  let krajobraz=()=>{}
  if(polska){
  const las=partia(new T.PlaneGeometry(1,1),2800,true)
  las.material.map=swierk(los)
  las.material.side=T.DoubleSide
  las.material.alphaTest=.42
  las.material.shadowSide=T.DoubleSide
  for(let i=0;i<1400;i++){
    const m=los()*800
    const tunel=m>132&&m<242||m>498&&m<610
    const x=tunel&&los()<.43?-4-los()*3:4.7+los()**2*44
    if((m<65||m>760)&&x<9||m>320&&m<398&&x<16)continue
    const p=grunt(m,x),h=Math.min(5+los()*14,(Math.abs(x)-2.84)*5)
    p.y+=h*.47
    for(const a of [0,Math.PI/2])inst(las,p,h*.46,h,1,[0x235149,0x366954,0x53805b,0x254942][i%4],a+m)
  }
  for(const a of [las,igly,liscie,trawy]){
    a.material.onBeforeCompile=s=>{
      s.uniforms.sek=czas
      s.vertexShader='uniform float sek;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        transformed.x+=pow(max(0.,position.y+.5),2.)*.037*sin(sek*1.6+instanceMatrix[3].z*.6);
      `)
    }
  }
  const pelny=teren.material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{mokro,noc})
    s.vertexShader='varying vec3 teren;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nteren=position;')
    s.fragmentShader=`
      varying vec3 teren;
      uniform float mokro,noc;
      float hash(vec2 p){
        vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float szum(vec2 p){
        vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
        return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
      }
    `+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p=teren.xz;
      float m=atan(-p.y,p.x)*127.324;
      float x=length(p)-127.324-3.1*sin(m*.047124)-2.*cos(m*.031416);
      float detal=1.-smoothstep(8.,45.,distance(cameraPosition,teren));
      float ziarnisty=szum(p*57.)*.36+szum(p*9.)*.22+szum(p*.8)*.26;
      float cien=smoothstep(.33,.64,szum(p*.29)+szum(p*2.)*.18);
      outgoingLight*=.79+detal*(ziarnisty-.42)+cien*.24;
      outgoingLight*=1.-.26*smoothstep(1.75,3.,abs(x));
      if(abs(x)<2.9){
        outgoingLight*=1.-.16*(1.-smoothstep(.02,.18,abs(abs(x)-.97+sin(m*.3)*.06)))*detal;
        float w=smoothstep(.68,.76,szum(p*vec2(.8,2.4))+.09*ziarnisty);
        outgoingLight=mix(outgoingLight,outgoingLight*.46+vec3(.085,.112,.14)*w*(1.-noc*.8),mokro);
        float l=length(vec2(x-3.,mod(m+10.,20.)-10.));
        outgoingLight+=noc*vec3(.65,.31,.095)*exp(-l*l*.075);
      }
      #include <opaque_fragment>
    `)
  }
  const lampy=partia(new T.BoxGeometry(),40)
  lampy.material.emissive.set(0xffc472)
  for(let m=0;m<800;m+=20){
    bryla(m,3.35,.61,.09,1.42,.09,0x302937)
    bryla(m,3.35,1.33,.16,.22,.16,0xffcf78,lampy)
  }
  for(const m of [332,350,371,388]){
    bryla(m,10,2.3,6,5,7,0x874329)
    for(let j=0;j<12;j++)bryla(m,10,4.84+j*.23,7.5-j*.6,.26,7.8,0x323041)
    for(const d of [-2,0,2])bryla(m+d,6.93,3.5,.16,1.5,1.2,0xffc869)
    bryla(m,11,7,.6,2,.6,0xa05e43)
  }
  for(let m=270;m<304;m+=.25){
    bryla(m,0,.009,5.92,.025,.245,m%1?0x996543:0xa47551)
    for(const x of [-2.94,2.94]){
      if(m%2===0)bryla(m,x,.49,.14,1.1,.14,0x693d24)
      bryla(m,x,1,.14,.12,.29,0xbd8655)
    }
  }

  for(let m=100;m<=800;m+=100){
    const c=document.createElement('canvas');c.width=256;c.height=160
    const g=c.getContext('2d')
    g.fillStyle='#101724';g.fillRect(0,0,256,160)
    g.fillStyle='#e8561e';g.fillRect(0,0,256,42)
    g.textAlign='center';g.fillStyle='white';g.font='bold 27px sans-serif'
    g.fillText(m===800?'META':'BIEGAMY',128,32)
    g.font='bold 60px sans-serif';g.fillText('0,'+m/100+' km',128,123)
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
    const znak=new T.Mesh(new T.PlaneGeometry(.96,.6),new T.MeshBasicMaterial({map}))
    znak.position.copy(szlak(m,3.35));znak.position.y+=1.75
    znak.rotation.y=azymut(m)-.24
    scena.add(znak)
  }
  // Sarny na skraju polany przy drugim wyjściu z lasu.
  const stado=new T.Group()
  const futro=new T.MeshLambertMaterial({color:0xb2794d})
  const owal=new T.IcosahedronGeometry(1,1)
  for(const [m,x] of [[636,7],[640,9],[643,8]]){
    const sarna=new T.Group()
    sarna.position.copy(grunt(m,x))
    sarna.rotation.y=azymut(m)-.56
    stado.add(sarna)
    function czesc(x,y,z,w,h,d){
      const o=new T.Mesh(owal,futro)
      o.position.set(x,y,z);o.scale.set(w,h,d);sarna.add(o)
      return o
    }
    czesc(0,.84,0,.21,.23,.57)
    czesc(0,1.08,-.42,.13,.34,.12).rotation.x=-.48
    czesc(0,1.34,-.64,.12,.13,.24)
    for(const bok of [-1,1]){
      czesc(.085*bok,1.49,-.55,.054,.145,.05).rotation.z=-.42*bok
      for(const z of [-.32,.32])czesc(.119*bok,.4,z,.043,.48,.042)
    }
  }
  scena.add(stado)
  const ileDrzew=las.count
  krajobraz=(s,profil,pogoda,trener,ciemno)=>{
    const oszczedny=profil==='Potato'||profil==='Low'
    const efekt=oszczedny&&pogoda!=='Deszcz'&&!ciemno?T.Material.prototype.onBeforeCompile:pelny
    if(teren.material.onBeforeCompile!==efekt){
      teren.material.onBeforeCompile=efekt
      teren.material.needsUpdate=true
    }
    las.count=Math.min(ileDrzew,profil==='Potato'?480:oszczedny?1150:ileDrzew)
    czas.value=s.t
    mokro.value=+(pogoda==='Deszcz')
    noc.value=+ciemno
    lampy.material.emissiveIntensity=ciemno?2:.1
    const tani=profil==='Potato'
    stado.visible=!tani&&s.m>555&&s.m<659
    for(const [i,sarna] of stado.children.entries())sarna.rotation.y=azymut(636)-.56+.21*Math.sin(s.t+i)
  }
  }
  const ludzie=[ [iten?12:19,2.5,-2.14],iten?[14,2.5,1.94]:[56,1.2,2.16],iten?[17,2.5,-.87]:[92,5.6,-2.2],[207,2.9,2.2],[350,0,-2.66],[603,0,2.65],[0,0,-2.2] ].map(([m,v,x],i)=>{
    const a=zawodnik(i===6?'czeslaw':i%2?'klub':'mieta')
    scena.add(a.baza)
    return {a,m,v,x}
  })
  const punkty=new T.BufferGeometry()
  punkty.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:2700},()=>los()*24-12),3))
  const opad=new T.Points(punkty,new T.PointsMaterial({transparent:true,opacity:.66}))
  scena.add(opad)
  return (s,profil,pogoda,trener,ciemno,opcje)=>{
    const tani=profil==='Potato',oszczedny=tani||profil==='Low'
    mokro.value=+(pogoda==='Deszcz')
    krajobraz(s,profil,pogoda,trener,ciemno)
    opad.visible=['Deszcz','Śnieg','Kurz','Liście'].includes(pogoda)
    if(opad.visible){
      const kurz=pogoda==='Kurz',lisc=pogoda==='Liście'
      opad.position.copy(szlak(s.m))
      opad.rotation.y=azymut(s.m)
      opad.material.color.set(kurz?0xffdfae:lisc?0xff8b21:0xffffff)
      opad.material.size=mokro.value?.028:lisc?.105:.066
      const a=punkty.attributes.position,n=kurz||lisc?70:tani?220:900
      punkty.setDrawRange(0,n)
      for(let i=0;i<n;i++){
        const t=s.t*(mokro.value?10:1)
        a.setXYZ(i,kurz?s.x*1.63+Math.sin(i):11*Math.sin(i*17+s.t*.09),
          kurz?(s.t+i*.71)%1.2:12-((i*3.71+t)%12),kurz?.3+Math.cos(i)*.45:12*Math.cos(i*13))
      }
      a.needsUpdate=true
    }
    ludzie.forEach(({a,m,v,x},i)=>{
      const coach=i===6,bok=coach&&trener==='Obok'
      const powitanie=s.m<10&&s.stan!=='koniec'
      const d=bok?s.m+1.5:coach?(powitanie?6:799):(m+s.t*v)%800
      const delta=(d-s.m+820)%800-20
      a.baza.visible=delta>-9&&delta<(oszczedny?14:55)&&(!coach||trener!=='Wyłącz')&&(!tani||coach)
      if(!a.baza.visible)return
      a.baza.position.copy(szlak(d,x))
      a.baza.rotation.y=azymut(d)+(v||bok?0:Math.PI)
      const gest=coach?(s.stan==='koniec'&&s.m>=800?'meta':powitanie?'start':s.t-opcje.od<3?opcje.akcja:''):null
      a.poza(bok?{...s,gest,nisko:0,skok:0}:{...s,gest,v,m:d,tryb:v>5?'rower':'trening',ruch:s.t*(v>5?7.6:v<2?5:8),skok:0,nisko:0,kibic:!v})
    })
  }
}
