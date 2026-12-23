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
  for(const bok of [-1,1]){
    owal(glowa,skora,bok*.111,.002,.001,.02,.034,.022)
    const pasek=bryla(tulow,new T.BoxGeometry(.034,.252,.024),czern,bok*.168,.298,.061)
    pasek.rotation.z=-bok*.19
    const odblask=bryla(tulow,new T.BoxGeometry(.106,.021,.022),biel,bok*.111,.471,.131)
    odblask.rotation.z=bok*.11
  }
  const numer=bryla(tulow,new T.BoxGeometry(.187,.13,.012),biel,0,.346,.143)
  numer.rotation.x=.175
  for(let i=0;i<3;i++){
    const kreska=bryla(numer,new T.BoxGeometry(.024,.068,.005),i===2?koszulka:czern,(i-1)*.042,0,.008)
    kreska.rotation.z=-.37
  }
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
    biodra.position.set(jazda?0:.025*Math.sin(f)*bieg,jazda?1:.955-.043*Math.cos(2*f-2.14)*bieg-.33*kuc+.85*lot,jazda?.12:0)
    tulow.rotation.x=jazda?-.78:-.13*bieg-.54*kuc
    tulow.rotation.y=jazda?0:.16*Math.cos(f+.5)*bieg
    glowa.rotation.x=-tulow.rotation.x*.8
    for(const {udo,lydka,but,bok} of nogi){
      const t=f+(bok<0?Math.PI:0)
      if(jazda){
        const y=.70-.16*Math.cos(t),z=.12+.16*Math.sin(t)
        const kat=Math.acos(Math.hypot(y,z)/.878)
        udo.rotation.x=Math.atan2(z,y)+kat
        lydka.rotation.x=-2*kat
      }else{
        // Faza podporu i powrotu stopy. Biodro i kolano rozwiązane z długości
        // obu kości, pięta wędruje pod pośladek w fazie lotu.
        const cykl=(t/(2*Math.PI))%1
        const podp=cykl<.34
        const u=podp?cykl/.34:(cykl-.34)/.66
        const wykrok=Math.min(.39,.17+s.v*.049)*bieg
        const z=podp?wykrok*(1-2*u):-wykrok*Math.cos(Math.PI*u)
        const podnies=podp?0:bieg*Math.sin(Math.PI*u)**2*(.29+.17*Math.sin(2*Math.PI*u))
        const wys=biodra.position.y-.087-podnies-.85*lot-.12*lot
        const d=Math.min(.877,Math.max(.16,Math.hypot(wys,z)))
        const kat=Math.acos((d*d-.443**2-.435**2)/(2*.443*.435))
        udo.rotation.x=Math.atan2(z,wys)+Math.atan2(.435*Math.sin(kat),.443+.435*Math.cos(kat))
        lydka.rotation.x=-kat
        but.rotation.x=kat-udo.rotation.x-(podp?0:.96*bieg*Math.sin(Math.PI*u)**2)
      }
      if(jazda)but.rotation.x=-(udo.rotation.x+lydka.rotation.x)
    }
    for(const {ramie,lokiec,bok} of rece){
      ramie.rotation.z=.1*bok
      ramie.rotation.x=jazda?.62:-.11-bieg*(.24-.72*Math.cos(f+.5)*bok)+kuc*.8
      lokiec.rotation.x=jazda?.64:.19+bieg*(1.15+.15*Math.cos(f+.5)*bok)
    }
    for(const k of kola) k.rotation.x=-s.m/.337
  }
  return {baza,poza}
}