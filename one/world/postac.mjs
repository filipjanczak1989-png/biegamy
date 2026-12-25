import * as T from './three.module.js'
// Postać jest zwrócona w kierunku lokalnej osi -Z.
export function zawodnik(wariant='klub'){
  const grupa=(rodzic,x=0,y=0,z=0)=>{
    const g=new T.Group()
    rodzic?.add(g)
    g.position.set(x,y,z)
    return g
  }
  const baza=grupa(), biodra=grupa(baza), tulow=grupa(biodra)
  const materialy=new Map()
  function bryla(g,geo,c,x,y,z){
    if(!materialy.has(c)) materialy.set(c,new T.MeshStandardMaterial({color:c,roughness:.8}))
    const a=new T.Mesh(geo,materialy.get(c))
    a.position.set(x,y,z)
    a.castShadow=true
    g.add(a)
    return a
  }
  const kula=new T.SphereGeometry(1,10,7)
  function owal(g,c,x,y,z,w,h,d){
    const a=bryla(g,kula,c,x,y,z)
    a.scale.set(w,h,d)
    return a
  }
  function stozek(g,c,x,y,z,a,b,h){
    return bryla(g,new T.CylinderGeometry(a,b,h,14),c,x,y,z)
  }
  const skora=0xab5b3e, koszulka=0xff501d, czern=0x17223a, biel=0xfffaeb
  owal(biodra,czern,0,.005,0,.183,.134,.134)
  // Profil tułowia: przekroje klatki piersiowej, talii i barków.
  const przekroje=[[.03,.161],[.12,.166],[.21,.159],[.32,.19],[.422,.226],[.475,.221],[.507,.185],[.552,.083]]
  const koszula=bryla(tulow,new T.LatheGeometry(przekroje.map(([y,x])=>new T.Vector2(x,y)),24),koszulka,0,0,0)
  koszula.scale.z=.665
  stozek(tulow,czern,0,.052,0,.17,.171,.096).scale.z=.73
  stozek(tulow,czern,0,.55,0,.088,.098,.02).scale.z=.93
  stozek(tulow,skora,0,.585,0,.069,.083,.12)
  const glowa=grupa(tulow,0,.694,-.036)
  owal(glowa,skora,0,0,0,.112,.147,.117)
  owal(glowa,0x231821,0,.044,.023,.12,.121,.121)
  owal(glowa,czern,0,.102,0,.132,.084,.144)
  owal(glowa,czern,0,.056,-.124,.126,.015,.115)
  owal(glowa,koszulka,0,.06,.135,.052,.014,.006)
  const wlosy=grupa(glowa,0,.03,.098)
  for(let i=0;i<5;i++)owal(wlosy,0x331e18,0,-.038*i,.026*i,.046-i*.005,.065,.044)
  const trener=wariant==='czeslaw'
  if(trener){
    materialy.get(czern).color.set(0xd4441c)
    materialy.get(skora).color.set(0xec9860)
    owal(tulow,0xffbb33,0,.36,-.154,.035,.043,.018)
  }
  const oczy=[]
  owal(glowa,skora,0,-.012,-.115,.021,.027,.02)
  const usta=owal(glowa,0x63362e,0,-.06,-.107,.032,.006,.006)
  for(const bok of [-1,1]){
    oczy.push(owal(glowa,0x101822,bok*.047,.01,-.109,trener?.012:.057,trener?.017:.035,.012))
    owal(glowa,0x321f1b,bok*.047,.046,-.108,.033,.007,.01)
    if(trener)owal(glowa,0xeddfcf,bok*.026,-.036,-.115,.035,.014,.015).rotation.z=-bok*.28
    owal(glowa,skora,bok*.111,.002,.001,.02,.034,.022)
    const pasek=bryla(tulow,new T.BoxGeometry(.034,.252,.024),czern,bok*.168,.298,.061)
    pasek.rotation.z=-bok*.19
    const odblask=bryla(tulow,new T.BoxGeometry(.106,.021,.022),biel,bok*.111,.471,.131)
    odblask.rotation.z=bok*.11
  }
  const tkanina=document.createElement('canvas')
  tkanina.width=256;tkanina.height=256
  const ctx=tkanina.getContext('2d')
  ctx.fillStyle='#101828';ctx.fillRect(0,0,256,256)
  ctx.textAlign='center';ctx.fillStyle='#fff'
  ctx.font='italic bold 48px sans-serif';ctx.fillText('BiegaMy',128,57)
  ctx.font='italic bold 169px sans-serif';ctx.fillText('03',124,213)
  ctx.fillStyle='#ff752a';ctx.fillRect(0,235,256,21)
  const mapa=new T.CanvasTexture(tkanina);mapa.colorSpace=T.SRGBColorSpace
  const numer=new T.Mesh(new T.PlaneGeometry(.21,.204),new T.MeshBasicMaterial({map:mapa}))
  numer.position.set(0,.33,.15);numer.rotation.x=.175;tulow.add(numer)
  const nogi=[],rece=[]
  for(const bok of [-1,1]){
    const udo=grupa(biodra,bok*.096,0,0)
    stozek(udo,skora,0,-.25,0,.093,.058,.395)
    stozek(udo,czern,0,-.114,0,.106,.094,.244)
    stozek(udo,koszulka,0,-.216,0,.096,.096,.012)
    const lydka=grupa(udo,0,-.443,0)
    owal(lydka,skora,0,0,0,.058,.068,.065)
    stozek(lydka,skora,0,-.19,0,.056,.031,.39)
    owal(lydka,skora,0,-.145,.019,.058,.14,.056)
    stozek(lydka,biel,0,-.36,0,.046,.041,.14)
    stozek(lydka,czern,0,-.31,0,.047,.047,.018)
    const but=grupa(lydka,0,-.435,0)
    owal(but,czern,0,-.022,-.053,.066,.059,.137)
    owal(but,0xff6536,0,-.061,-.053,.068,.028,.141)
    owal(but,biel,0,-.042,-.067,.07,.017,.138)
    owal(but,koszulka,0,-.01,.066,.044,.023,.012)
    for(let i=0;i<3;i++)owal(but,biel,0,.02-i*.005,-.07-i*.026,.058,.006,.008)
    nogi.push({udo,lydka,but,bok})
    const ramie=grupa(tulow,bok*.219,.45,0)
    stozek(ramie,skora,0,-.17,0,.064,.045,.289)
    owal(ramie,koszulka,0,-.038,0,.082,.123,.093)
    const lokiec=grupa(ramie,0,-.307,0)
    owal(lokiec,skora,0,0,0,.047,.051,.05)
    stozek(lokiec,skora,0,-.131,0,.051,.032,.263)
    if(bok===-1) stozek(lokiec,czern,0,-.226,0,.041,.042,.044)
    owal(lokiec,skora,0,-.299,0,.047,.068,.044)
    if(bok===-1)owal(lokiec,0x5ddde0,-.039,-.226,0,.008,.022,.021)
    owal(lokiec,skora,-.031*bok,-.298,-.032,.023,.04,.019)
    for(let i=0;i<4;i++)owal(lokiec,skora,.005*bok,-.34,-.03+i*.019,.029,.035,.012)
    rece.push({ramie,lokiec,bok})
  }
  const rower=grupa(baza)
  const kola=[]
  for(const z of [-.55,.55]){
    const k=grupa(rower,0,.337,z)
    kola.push(k)
    bryla(k,new T.TorusGeometry(.317,.02,6,40),czern,0,0,0).rotation.y=Math.PI/2
    for(let i=0;i<8;i++) stozek(k,0xaec4c7,0,0,0,.004,.004,.62).rotation.x=i*Math.PI/8
  }
  const rura=(a,b,c=0x05a6a7)=>{
    const p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p)
    const m=stozek(rower,c,...p.add(q).multiplyScalar(.5).toArray(),.018,.018,v.length())
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
  }
  const A=[0,.34,.55],B=[0,.3,0],C=[0,.89,.12],D=[0,.84,-.43]
  for(const [a,b] of [[A,B],[A,C],[B,C],[C,D],[B,D],[D,[0,.34,-.55]],[D,[0,1,-.47]]]) rura(a,b)
  rura([-.24,1,-.47],[.24,1,-.47],czern)
  owal(rower,czern,0,.89,.12,.1,.036,.13)
  const korby=[]
  for(const bok of [-1,1]){
    const korba=grupa(rower,bok*.096,.30,0)
    stozek(korba,czern,0,.08,0,.015,.015,.16)
    const pedal=bryla(korba,new T.BoxGeometry(.115,.018,.082),czern,0,.16,0)
    korby.push({korba,pedal,bok})
    rura([bok*.22,1,-.47],[bok*.22,.94,-.53],czern)
    rura([bok*.22,.94,-.53],[bok*.22,.88,-.45],czern)
  }
  bryla(rower,new T.TorusGeometry(.098,.011,5,24),czern,.075,.3,0).rotation.y=Math.PI/2
  for(const y of [.205,.395])rura([.075,y,0],[.075,.34,.55],0x384759)
  stozek(rower,biel,0,.58,-.06,.039,.037,.19).rotation.x=.19
  // Łączymy sztywne elementy w lokalnej przestrzeni stawu.
  // Części zmieniające kolor lub pozę pozostają niezależne.
  const zbiorczy=new T.MeshStandardMaterial({vertexColors:true,roughness:.8})
  const ruchome=new Set([...oczy,usta,...korby.map(k=>k.pedal)])
  const wezly=[]
  baza.traverse(o=>{if(o.isGroup)wezly.push(o)})
  for(const g of wezly){
    const stale=g.children.filter(o=>o.isMesh&&!ruchome.has(o)&&!o.material.map&&
      o.material!==materialy.get(koszulka)&&o.material!==materialy.get(0x05a6a7))
    if(stale.length<2)continue
    const xyz=[],normalne=[],barwy=[],ind=[]
    for(const o of stale){
      o.updateMatrix()
      const geo=o.geometry.clone().applyMatrix4(o.matrix)
      const offset=xyz.length/3
      xyz.push(...geo.attributes.position.array)
      normalne.push(...geo.attributes.normal.array)
      for(let i=0;i<geo.attributes.position.count;i++)barwy.push(...o.material.color.toArray())
      const n=geo.index?.count??geo.attributes.position.count
      for(let i=0;i<n;i++)ind.push(offset+(geo.index?geo.index.getX(i):i))
      g.remove(o)
      geo.dispose()
    }
    const geo=new T.BufferGeometry()
    for(const [k,v] of [['position',xyz],['normal',normalne],['color',barwy]])
      geo.setAttribute(k,new T.Float32BufferAttribute(v,3))
    geo.setIndex(ind)
    const m=new T.Mesh(geo,zbiorczy)
    m.castShadow=true
    g.add(m)
  }
  function poza(s,stok=0,stroj=wariant,zakret=0){
    const kit=stroj==='mieta',kucyk=kit||stroj==='warkocz'
    wlosy.visible=kucyk
    materialy.get(koszulka).color.set(trener?0x1253ad:kit?0x12cbbb:0xff501d)
    tulow.scale.x=kucyk?.88:1
    wlosy.rotation.x=.32+.21*Math.sin(s.ruch*2)
    if(trener){
      for(const oko of oczy)oko.scale.y=Math.sin(s.t*2)>.992?.002:.017
      usta.scale.y=.007+.008*Math.abs(Math.sin(s.t*5))
    }
    const jazda=s.tryb==='rower'
    rower.visible=jazda
    const f=s.ruch
    const bieg=Math.min(1,s.v/1.5)
    const intens=Math.min(1,s.v/5)
    const stoj=Math.max(0,Math.min(1,(s.v-6.5)/2))
    const meta=s.stan==='koniec'&&s.m>=800
    const oddech=.007*Math.sin(s.t*3)*(1-bieg)
    const kuc=s.nisko?Math.min(1,s.nisko*5,(1.25-s.nisko)*5):0
    const lot=Math.sin(s.skok/.92*Math.PI)
    biodra.position.set(jazda?0:.018*Math.sin(f)*bieg,jazda?.99+.065*stoj:.95+oddech-(.049+.023*Math.cos(2*f-2.14))*bieg-.33*kuc+.85*lot,jazda?.12-.09*stoj:0)
    biodra.rotation.y=jazda?0:-.07*Math.cos(f+.5)*bieg
    baza.rotation.z=jazda?Math.max(-.19,Math.min(.19,zakret*s.v*s.v/9.81)):0
    biodra.rotation.z=jazda?0:.028*Math.sin(f)*bieg
    tulow.rotation.x=jazda?-.86:-.19*intens-.54*kuc-1.6*stok*bieg+oddech
    tulow.rotation.z=jazda?.055*stoj*Math.sin(f):-biodra.rotation.z*.74
    tulow.rotation.y=jazda?0:.16*Math.cos(f+.5)*bieg
    glowa.rotation.x=-tulow.rotation.x*.84+.014*bieg*Math.sin(2*f)
    glowa.rotation.y=-.63*tulow.rotation.y
    for(const {udo,lydka,but,bok} of nogi){
      const t=f+(bok<0?Math.PI:0)
      if(jazda){
        const y=biodra.position.y-.396-.16*Math.cos(t),z=biodra.position.z-.055+.16*Math.sin(t)
        const kat=Math.acos(Math.min(1,(y*y+z*z-.443**2-.435**2)/(2*.443*.435)))
        udo.rotation.x=Math.atan2(z,y)+Math.atan2(.435*Math.sin(kat),.443+.435*Math.cos(kat))
        lydka.rotation.x=-kat
      }else{
        // Faza podporu i powrotu stopy. Biodro i kolano rozwiązane z długości
        // obu kości, pięta wędruje pod pośladek w fazie lotu.
        const cykl=(t/(2*Math.PI))%1
        const hz=Math.max(.01,Math.min(1.7,s.v/2.5))
        const czas=Math.min(.48-.18*intens,.61*hz/Math.max(.01,s.v))
        const podp=cykl<czas
        const u=podp?cykl/czas:(cykl-czas)/(1-czas)
        const wykrok=czas*s.v/(2*hz)*bieg
        const z=podp?wykrok*(1-2*u):-wykrok*Math.cos(Math.PI*u)
        const palce=podp?Math.max(0,(u-.72)/.28):Math.max(0,1-6*u)
        const podnies=.054*palce*bieg+(podp?0:bieg*Math.sin(Math.PI*u)**2*(.08+.31*intens+.14*intens*Math.sin(2*Math.PI*u)))
        const wys=biodra.position.y-.087-podnies-.85*lot-.12*lot
        const d=Math.min(.877,Math.max(.16,Math.hypot(wys,z)))
        const kat=Math.acos((d*d-.443**2-.435**2)/(2*.443*.435))
        udo.rotation.x=Math.atan2(z,wys)+Math.atan2(.435*Math.sin(kat),.443+.435*Math.cos(kat))
        lydka.rotation.x=-kat
        but.rotation.x=kat-udo.rotation.x-.3*palce*bieg-(podp?0:.96*bieg*Math.sin(Math.PI*u)**2)
      }
      if(jazda)but.rotation.x=-(udo.rotation.x+lydka.rotation.x)
    }
    for(const {ramie,lokiec,bok} of rece){
      ramie.rotation.z=(meta||s.kibic?2.54+.28*Math.sin(s.t*6):.1)*bok
      ramie.rotation.x=jazda?.83:meta||s.kibic?0:-.11-bieg*(.24+(.44+.37*intens)*Math.cos(f-.92)*bok)+kuc*.8
      lokiec.rotation.x=jazda?.57:meta||s.kibic?.32:.19+bieg*(.26+Math.min(.9,intens*1.35)+.15*Math.cos(f+.5)*bok)
      if(jazda&&!meta){
        // Cel dłoni na kierownicy, układ barku w płaszczyźnie strzałkowej.
        const y=biodra.position.y+.45*Math.cos(tulow.rotation.x)-1
        const z=biodra.position.z+.45*Math.sin(tulow.rotation.x)+.47
        const a=Math.acos(Math.min(1,Math.hypot(y,z)/.606))
        ramie.rotation.z=0
        ramie.rotation.x=Math.atan2(z,y)-a-tulow.rotation.x
        lokiec.rotation.x=2*a
      }
    }
    if(trener&&!jazda){
      const reka=rece[1]
      medal.visible=s.gest==='meta'
      if(s.gest==='start'){
        reka.ramie.rotation.z=2.54+.34*Math.sin(6*s.t)
        reka.lokiec.rotation.x=.4
      }else if(s.gest==='tempo'){
        glowa.rotation.x=-.38
        rece[0].lokiec.rotation.x=1.96
      }else if(['rozwidlenie','zapowiedz','meta'].includes(s.gest)){
        reka.ramie.rotation.set(1.33,0,.24)
        reka.lokiec.rotation.x=.19
      }else if(s.gest==='brama')reka.ramie.rotation.z=2.47
    }
    for(const {korba,pedal,bok} of korby){
      korba.rotation.x=-f+(bok<0?Math.PI:0)
      pedal.rotation.x=-korba.rotation.x
    }
    for(const k of kola) k.rotation.x=-s.m/.337
  }
  // Projekcja wyposażenia zatwierdzonego przez hosta, bez trwałego stanu.
  const medal=owal(tulow,0xffbd3d,0,.32,-.16,.042,.044,.014)
  const nogawki=nogi.map(({lydka})=>stozek(lydka,czern,0,-.18,0,.079,.049,.4))
  const rekawy=rece.map(({lokiec})=>stozek(lokiec,koszulka,0,-.105,0,.063,.043,.245))
  function ubierz({numerStartowy='03',rower='turkus',dol,gora,odznaczenie}={}){
    const nr=/^[0-9]{1,4}$/.test(String(numerStartowy))?String(numerStartowy):'03'
    ctx.fillStyle='#101828';ctx.fillRect(0,62,256,167)
    ctx.fillStyle='#fff';ctx.fillText(nr,124,213,242);mapa.needsUpdate=true
    materialy.get(0x05a6a7).color.set(({turkus:0x05a6a7,pomarancz:0xe8561e,stal:0x7791b7})[rower]??0x05a6a7)
    for(const a of nogawki)a.visible=dol==='legginsy'
    for(const a of rekawy)a.visible=gora==='kurtka'
    medal.visible=odznaczenie==='medal'
  }
  ubierz()
  return {baza,poza,ubierz}
}