import * as T from './three.module.js'
// Postać jest zwrócona w kierunku lokalnej osi -Z.
export function zawodnik(){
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
  const kula=new T.SphereGeometry(1,14,10)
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
  stozek(tulow,koszulka,0,.255,0,.203,.151,.46).scale.z=.69
  owal(tulow,koszulka,0,.455,0,.239,.116,.14)
  stozek(tulow,czern,0,.07,0,.166,.163,.055).scale.z=.76
  stozek(tulow,skora,0,.57,0,.073,.08,.14)
  const glowa=grupa(tulow,0,.695,-.025)
  owal(glowa,skora,0,0,0,.117,.148,.118)
  owal(glowa,0x231821,0,.046,.023,.121,.121,.12)
  owal(glowa,czern,0,.102,0,.133,.084,.144)
  owal(glowa,czern,0,.056,-.124,.126,.015,.115)
  owal(glowa,koszulka,0,.06,.135,.052,.014,.006)
  const numer=bryla(tulow,new T.BoxGeometry(.202,.142,.017),biel,0,.35,.13)
  numer.rotation.x=.07
  for(const x of [-.04,.04]) bryla(tulow,new T.BoxGeometry(.023,.08,.006),czern,x,.35,.141)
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
    nogi.push({udo,lydka,but,bok})
    const ramie=grupa(tulow,bok*.219,.45,0)
    stozek(ramie,skora,0,-.17,0,.064,.045,.289)
    owal(ramie,koszulka,0,-.038,0,.082,.123,.093)
    const lokiec=grupa(ramie,0,-.307,0)
    owal(lokiec,skora,0,0,0,.047,.051,.05)
    stozek(lokiec,skora,0,-.131,0,.051,.032,.263)
    if(bok===-1) stozek(lokiec,czern,0,-.226,0,.041,.042,.044)
    owal(lokiec,skora,0,-.299,0,.047,.068,.044)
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
  function poza(s){
    const jazda=s.tryb==='rower'
    rower.visible=jazda
    const f=s.ruch
    const bieg= Math.min(1,s.v/1.5)
    const kuc=s.nisko?Math.min(1,s.nisko*5,(1.25-s.nisko)*5):0
    const lot=Math.sin(s.skok/.92*Math.PI)
    biodra.position.set(0,jazda?1:.962+.045*Math.cos(2*f)*bieg-.33*kuc+.85*lot,jazda?.12:0)
    tulow.rotation.x=jazda?-.78:-.13*bieg-.54*kuc
    tulow.rotation.y=jazda?0:.19*Math.sin(f)*bieg
    glowa.rotation.x=-tulow.rotation.x*.8
    for(const {udo,lydka,but,bok} of nogi){
      const t=f+(bok<0?Math.PI:0)
      if(jazda){
        const y=.70-.16*Math.cos(t),z=.12+.16*Math.sin(t)
        const kat=Math.acos(Math.hypot(y,z)/.878)
        udo.rotation.x=Math.atan2(z,y)+kat
        lydka.rotation.x=-2*kat
      }else{
        const ugiecie=.14+bieg*(.27+1.32*Math.max(0,-Math.cos(t)))+kuc*1.12+lot*.65
        udo.rotation.x=.08+bieg*(.31+.69*Math.sin(t))+kuc*.58+lot*.38
        lydka.rotation.x=-ugiecie
      }
      but.rotation.x=-(udo.rotation.x+lydka.rotation.x)*(jazda?1:.65)
    }
    for(const {ramie,lokiec,bok} of rece){
      ramie.rotation.z=.1*bok
      ramie.rotation.x=jazda?.62:-.11-bieg*(.44+.66*Math.sin(f)*bok)+kuc*.8
      lokiec.rotation.x=jazda?.64:.23+bieg*1.18
    }
    for(const k of kola) k.rotation.x=-s.m/.337
  }
  return {baza,poza}
}