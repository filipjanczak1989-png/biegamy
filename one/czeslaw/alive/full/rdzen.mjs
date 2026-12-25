// Ruch, mimika i mowa Wiesława. Bez DOM, bez sieci, bez zegara: kto rysuje, ten woła krok(dt).
// Dłonie i stopy prowadzi kinematyka odwrotna, więc gest to „dłoń do wąsa”, a nie lista kątów, i można go przerwać w każdej chwili.
import {EMOCJE,STANY,USTA,WIZEMY,CHWYTY,POZY,GESTY,NICNIEROBIENIE,ZASTEPSTWA} from './repertuar.mjs'
const ogr=(x,a,b)=>x<a?a:x>b?b:x,gladko=x=>{x=ogr(x,0,1);return x*x*(3-2*x)}
export function losowe(z=7){return()=>{z=z+0x6D2B79F5|0;let t=Math.imul(z^z>>>15,1|z);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function zycie(T,{korzen,kosci:K,siatki,oczy=[]},{ziarno=7,ograniczony=false}={}){
  const los=losowe(ziarno),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion(),os={x:V(1),y:V(0,1),z:V(0,0,1)}
  korzen.updateWorldMatrix(true,true)
  const odw=korzen.matrixWorld.clone().invert(),sp={};for(const k in K)sp[k]=V().setFromMatrixPosition(K[k].matrixWorld).applyMatrix4(odw)
  const rodzic={};for(const k in K)rodzic[k]=K[K[k].parent?.name]?K[k].parent.name:null
  K.head.scale.setScalar(GLOWA_SKALA)
  const poz0={};for(const k in K)poz0[k]=K[k].position.clone()
  // stan szkieletu liczony w układzie postaci: W to obrót, P położenie
  const W={},P={},L={};for(const k in K){W[k]=Q();P[k]=sp[k].clone();L[k]=Q()}
  const kolej=[];(function w(r){for(const k in K)if(rodzic[k]===r){kolej.push(k);w(k)}})(null)
  const t1=V(),t2=V(),t3=V(),q1=Q(),q2=Q(),m1=new T.Matrix4(),m2=new T.Matrix4()
  const licz=k=>{const r=rodzic[k];if(r){W[k].copy(W[r]).multiply(L[k]);P[k].copy(poz0[k]).add(K[k].przes??t3.set(0,0,0)).applyQuaternion(W[r]).add(P[r])}else{W[k].copy(L[k]);P[k].copy(poz0[k])}}
  const obr=(k,x=0,y=0,z=0)=>L[k]?.setFromEuler(new T.Euler(x,y,z,'YXZ'))
  const baza=(m,a,b)=>{const c=t1.copy(a).normalize(),e=t2.copy(b).addScaledVector(c,-b.dot(c)).normalize(),f=t3.crossVectors(c,e);return m.makeBasis(c,e,f)}
  const zBaz=(cel,a0,b0,a,b)=>{baza(m1,a0,b0);m1.transpose();baza(m2,a,b);return cel.setFromRotationMatrix(m2.multiply(m1))}
  const kr=(a,b)=>sp[b].clone().sub(sp[a]).normalize()
  function konczyna(gora,srodek,koniec,przod){const u=kr(gora,srodek);return{gora,srodek,koniec,l1:sp[gora].distanceTo(sp[srodek]),l2:sp[srodek].distanceTo(sp[koniec]),u,f:kr(srodek,koniec),h:V().crossVectors(u,V(0,0,przod)).normalize()}}
  const R={},N={}
  for(const s of['l','r']){
    const r=R[s]=konczyna('upperarm_'+s,'lowerarm_'+s,'hand_'+s,1),z=s==='l'?1:-1;N[s]=konczyna('thigh_'+s,'calf_'+s,'foot_'+s,-1)
    const kn=sp['middle_01_'+s]??sp['hand_'+s].clone().add(r.f);r.palce=kn.clone().sub(sp['hand_'+s]).normalize()
    if(sp['index_01_'+s]){r.dlon=V().crossVectors(sp['index_01_'+s].clone().sub(sp['hand_'+s]),sp['pinky_01_'+s].clone().sub(sp['hand_'+s])).normalize();if(r.dlon.y>0)r.dlon.negate()}else r.dlon=V(-z*.5,-.8,-.3).normalize()
    r.zgiecie=V().crossVectors(r.palce,r.dlon).normalize();r.z=z
  }
  // dwa odcinki do celu: łokieć albo kolano zawsze po stronie bieguna
  const kE=V(),kd=V(),kp=V(),kh=V()
  function doCelu(c,cel,biegun){
    const S=P[c.gora];kd.copy(cel).sub(S);let d=kd.length();const mx=(c.l1+c.l2)*.9965,mn=Math.abs(c.l1-c.l2)+.05;kd.normalize();d=ogr(d,mn,mx)
    const a=(c.l1*c.l1-c.l2*c.l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,c.l1*c.l1-a*a));kp.copy(biegun).addScaledVector(kd,-biegun.dot(kd)).normalize();kE.copy(S).addScaledVector(kd,a).addScaledVector(kp,h);const kon=kd.multiplyScalar(d).add(S)
    const u=kE.clone().sub(S),f=kon.clone().sub(kE);kh.crossVectors(u,f).normalize();const hh=kh.clone();zBaz(W[c.gora],c.u,c.h,u,hh);zBaz(W[c.srodek],c.f,c.h,f,hh);P[c.srodek].copy(kE);P[c.koniec].copy(kon);return f.normalize()
  }
  const lokalnie=k=>L[k].copy(W[rodzic[k]]).invert().multiply(W[k])
  // --- sprężyny: każda wielkość dąży do celu i ma własną prędkość, dlatego przejścia nie szarpią
  const spr={};const S=(n,cel,f=2.2,t=1)=>{const s=spr[n]??={x:cel,v:0};if(ograniczony){s.x=cel;return cel}const w=2*Math.PI*f,h=dt_;s.v=(s.v+w*w*(cel-s.x)*h)/(1+2*t*w*h+w*w*h*h);s.x+=s.v*h;return s.x}
  let dt_=0,czas=0
  const morfy={};for(const m of siatki)for(const n in m.morphTargetDictionary??{})(morfy[n]??=[]).push([m.morphTargetInfluences,m.morphTargetDictionary[n]])
  const M={},ustaw=(n,w)=>{M[n]=(M[n]??0)+w}
  // --- stan
  let stan='spoczynek',sila=1,od=0,gest=null,gestOd=0,mowi=false,ksztalt=USTA[0],mocUst=1,glosnosc=0,patrzNa=null,chod=0,faza=0,ostatni='',nastepny=7,akcent=0
  let mrug=-1,nastMrug=1.6,podwojny=false,spojrz={x:0,y:0},nastSpojrz=1.5,przelot=null
  const ruch=()=>gest??STANY[stan].gest
  function pozaTeraz(){
    const g=ruch(),b=STANY[stan];let p=b.poza??'luz',e=b.emocja,wzrok=b.wzrok,glowa=b.glowa,kiwniecie=0,przeczenie=0,fal=null
    if(g){const G=GESTY[g],t=czas-gestOd;let i=0;while(i<G.kroki.length-1&&t>=G.kroki[i+1].t)i++;const k=G.kroki[i];p=k.poza??p;e=k.emocja??G.emocja??e;wzrok=k.wzrok??wzrok;glowa=k.glowa??glowa;fal=k.fala?{...k.fala,t:t-k.t}:null;kiwniecie=k.tak??0;przeczenie=k.nie??0
      if(t>G.czas&&!G.trwa){if(gest)gest=null;else if(!b.powtarza)gestOd=-1e9}}
    return{p,e,wzrok,glowa,fal,kiwniecie,przeczenie}
  }
  function krok(dt){
    if(!(dt>0))return;dt=Math.min(dt,.1);const n=Math.max(1,Math.ceil(dt/.017));for(let i=0;i<n;i++){dt_=dt/n;czas+=dt_;licz_()}zapisz()
  }
  const ce={l:V(),r:V()},cm=V()
  function licz_(){
    for(const k in M)M[k]=0
    const a=pozaTeraz(),E=EMOCJE[a.e]??EMOCJE.neutralny,poza=POZY[a.p]??POZY.luz,oddech=ograniczony?0:Math.sin(czas*2*Math.PI/(4.3-.5*(E.tempo??0)))
    if(stan==='spoczynek'&&!gest&&!ograniczony&&!mowi&&!chod&&czas-od>nastepny){let l=NICNIEROBIENIE.filter(x=>x!==ostatni);ostatni=l[Math.floor(los()*l.length)];gest=ostatni;gestOd=czas;od=czas;nastepny=9+los()*11}
    // mimika
    const w=ograniczony?1:E.moc??1;for(const k in EMOCJE_KLUCZE)ustaw(k,S('e_'+k,(E.twarz[k]??0)*w*(.55+.45*sila),k.startsWith('brew')?2.6:2.1))
    const c=mowi?ksztalt:USTA[0];for(const k of KSZTALT_KLUCZE){const v=S('u_'+k,(c[k]??0)*(mowi?mocUst:1),mowi?6.2:7.5,.92);ustaw(k,v)}
    const otw=Math.max(0,spr.u_usta_otwarte.x);if(mowi||otw>.02){M.usmiech*=1-.35*otw;ustaw('policzki_gora',-.12*otw);ustaw('nozdrze_l',.12*otw);ustaw('nozdrze_p',.12*otw)}
    akcent+=((otw>.36?1:0)-akcent)*Math.min(1,dt_*7);const ak=S('ak',mowi?akcent:0,1.6)
    for(const s of'lp'){ustaw('brew_gora_'+s,.35*ak);ustaw('brew_srodek_'+s,.10*ak)}
    // wzrok i mruganie
    if(!ograniczony&&czas>nastSpojrz){const roz=a.wzrok==='rozmowca'?.045:.10;spojrz={x:(los()-.5)*roz,y:(los()-.5)*roz*.6};nastSpojrz=czas+.7+los()*2.4}
    let gx=spojrz.x,gy=spojrz.y;const kier=WZROK[a.wzrok]??WZROK.rozmowca;gx+=kier[0];gy+=kier[1];if(patrzNa&&a.wzrok==='rozmowca'){gx+=patrzNa.x;gy+=patrzNa.y}
    if(ruch()==='rozejrzyj'){const t=czas-gestOd;gx=.55*Math.sin(gladko(t/3.6)*Math.PI*2);gy=.03}
    const px=spr.gx?.x??0;const ex=S('gx',gx,7.5),ey=S('gy',gy,7.5);if(!ograniczony&&Math.abs(gx-px)>.3&&mrug<0&&los()<.05)mrug=0
    if(!ograniczony&&mrug<0&&czas>nastMrug){mrug=0;podwojny=los()<.14;nastMrug=czas+2.1+los()*4.2-(mowi?.7:0)}
    let zam=0;if(mrug>=0){mrug+=dt_;zam=mrug<.075?gladko(mrug/.075):mrug<.115?1:1-gladko((mrug-.115)/.15);if(mrug>.27){mrug=podwojny?0:-1;podwojny=false}}
    for(const s of'lp')ustaw('oko_szeroko_'+s,.62*(1-zam));const op=ogr(-ey*1.5,-.35,.75);for(const s of'lp'){M['powieka_'+s]=ogr((M['powieka_'+s]??0)*(1-zam)+zam+Math.max(0,op)*.55*(1-zam),0,1);if(op<0)ustaw('oko_szeroko_'+s,-op*(1-zam));if(zam>.3){M['oko_szeroko_'+s]*=1-zam;M['mruz_'+s]*=1-zam*.6}}
    // tułów
    const g=E.cialo??{},gl=GLOWA[a.glowa]??GLOWA.prosto,cie=ograniczony?.25:Math.sin(czas*.41)*.62+Math.sin(czas*.173+1.3)*.5,cz=S('ciezar',a.p==='luz'?cie:cie*.45,.45),ch=S('chod',chod,.9)
    faza+=dt_*(ch>.02?(.62+.42*ch):0);const f2=faza*2*Math.PI,bieg=ogr((ch-1.6)/1.2,0,1),sw=ogr(ch*1.4,0,1)
    const kiw=a.kiwniecie*Math.max(0,Math.sin((czas-gestOd)*7.4))*Math.min(1,(czas-gestOd)*3),prz=a.przeczenie*Math.sin((czas-gestOd)*6.2)*Math.min(1,(czas-gestOd)*3)
    const mr=mowi?1:0,mx=S('mx',mr*(.035*Math.sin(czas*2.3)+.05*ak),1.8),my=S('my',mr*.05*Math.sin(czas*1.37+.6),1.4),mz=S('mz',mr*.028*Math.sin(czas*1.03),1.2)
    const pochyl=S('pochyl',(g.pochyl??0)+(poza.pochyl??0),1.3),skret=S('skret',(poza.skret??0)+gx*.10,1.2),bio=.016*cz
    const skok=S('skok',poza.skok?Math.abs(Math.sin((czas-gestOd)*6.5))*.02:0,5)
    obr('Root');K.pelvis.przes??=V();const gorDol=-.007-.004*Math.abs(cz)-.02*sw*(.5+.5*Math.cos(2*f2))-.028*bieg;K.pelvis.przes.set(bio*(1-sw)+sw*.018*Math.sin(f2),gorDol+skok-(poza.ugiecie??0),(poza.cofnij??0)-pochyl*.10)
    obr('pelvis',-.02+pochyl*.25+.05*bieg,skret*.25+sw*.10*Math.sin(f2),-cz*.026)
    obr('spine_01',pochyl*.3+.04*sw,skret*.2-sw*.09*Math.sin(f2),cz*.018);obr('spine_02',.012*oddech*-1+pochyl*.25,skret*.25-sw*.09*Math.sin(f2),cz*.016);obr('spine_03',-.016*oddech+pochyl*.2+S('klatka',-(g.klatka??0),1.4),skret*.3-sw*.05*Math.sin(f2),cz*.012)
    const hx=S('hx',gl[0]+(E.glowa?.[0]??0)-ey*.42,1.9)+kiw*.17+mx,hy=S('hy',gl[1]+(E.glowa?.[1]??0)+gx*.62,2)+prz*.26+my,hz=S('hz',gl[2]+(E.glowa?.[2]??0),1.5)+mz
    obr('neck_01',hx*.35-pochyl*.4,hy*.38-skret*.45,hz*.4);obr('head',hx*.65-pochyl*.42+.006*oddech,hy*.62-skret*.4,hz*.6-cz*.012)
    ustaw('brzuch',.45*oddech+S('brz',-(spr.brzV??0)*26,3.1,.28)*.5);ustaw('piers',.6*oddech);spr.brzV=(gorDol+skok-(spr.brzP??0))/dt_;spr.brzP=gorDol+skok
    for(const k of['Root','pelvis','spine_01','spine_02','spine_03','neck_01','head'])licz(k)
    // ręce
    for(const s of['l','r']){
      const r=R[s],z=r.z,o=poza[s]??poza.obie??POZY.luz.obie,n=k=>'r'+s+k,uk=o.wzgl==='glowa'?'head':o.wzgl==='swiat'?null:'spine_03',fal=a.fal&&(a.fal.reka??'r')===s?a.fal:null,c=ce[s]
      let [tx,ty,tz]=o.cel;if(a.fal?.obie||fal){const f_=a.fal,q=Math.sin(f_.t*f_.hz*2*Math.PI+(f_.przes&&s==='l'?Math.PI:0))*gladko(f_.t*4);tx+=(f_.x??0)*q;ty+=(f_.y??0)*q;tz+=(f_.z??0)*q}
      if(o===POZY.luz.obie&&!ograniczony){tx+=.004*Math.sin(czas*.7+z);tz+=.008*Math.sin(czas*.53+z*2)}
      if(mowi&&o.mowa){ty+=o.mowa*(.4*ak+.35*Math.sin(czas*2.6+z*1.1));tz+=o.mowa*.6*Math.sin(czas*1.9+z*.7);tx+=o.mowa*.5*Math.sin(czas*1.45+z)}
      if(sw>.01){const q=Math.sin(f2)*z;tz+=(-1)*sw*q*(.13+.05*bieg);ty+=bieg*.24+sw*.02;tx+=-.05*bieg;}
      const fr=o.f??1.35;tx=S(n('x'),tx,fr);ty=S(n('y'),ty,fr);tz=S(n('z'),tz,fr);const wgl=S(n('w'),uk==='head'?1:0,2)
      // cel zapisany jest w spoczynkowym układzie tułowia albo głowy i jedzie razem z nimi
      const cel=V(tx*z,ty,tz),pt=cel.clone().sub(sp.spine_03).applyQuaternion(W.spine_03).add(P.spine_03);if(wgl>.001)pt.lerp(cel.clone().sub(sp.head).multiplyScalar(GLOWA_SKALA).applyQuaternion(W.head).add(P.head),wgl)
      // brzuch jest prawdziwą przeszkodą: nadgarstek obchodzi go po powierzchni
      const b=V(0,1.05,.035).sub(sp.spine_01).applyQuaternion(W.spine_01).add(P.spine_01),dx=(pt.x-b.x)/.243,dy=(pt.y-b.y)/.34,dz=(pt.z-b.z)/.262,d2=Math.hypot(dx,dy,dz);if(d2<1&&d2>1e-4){pt.x=b.x+dx/d2*.243;pt.y=b.y+dy/d2*.34;pt.z=b.z+dz/d2*.262}
      const un=ogr((pt.y-1.18)/.35,0,1),kl='clavicle_'+s;obr(kl,0,-z*S(n('kp'),ogr((pt.z-.25)*.5,0,.16),1.6),z*(S(n('kl'),un*.24+(o.barki??0),1.5)+.012*oddech+(g.barki??0)*.0));licz(kl);licz(r.gora)
      const bg=o.lokiec??[.5,-.6,-.7],bieg_=V(S(n('bx'),bg[0],1.7)*z,S(n('by'),bg[1],1.7),S(n('bz'),bg[2],1.7)),f=doCelu(r,pt,bieg_)
      const pd=o.palce??[0,-1,.1],nd=o.dlon??[-1,0,0],fd=V(S(n('fx'),pd[0],1.9)*z,S(n('fy'),pd[1],1.9),S(n('fz'),pd[2],1.9)),nn=V(S(n('nx'),nd[0],1.9)*z,S(n('ny'),nd[1],1.9),S(n('nz'),nd[2],1.9))
      if(wgl>.5){fd.applyQuaternion(W.head);nn.applyQuaternion(W.head)}
      if(fal?.obrot){const q=fal.obrot*Math.sin(fal.t*fal.hz*2*Math.PI)*gladko(fal.t*4);fd.applyAxisAngle(os.z,q);nn.applyAxisAngle(os.z,q)}
      const zg=Math.acos(ogr(fd.normalize().dot(f),-1,1));if(zg>1.15){const x=V().crossVectors(f,fd).normalize(),z_=fd.clone();fd.copy(f).applyAxisAngle(x,1.15);nn.applyQuaternion(q2.setFromUnitVectors(z_,fd))}
      const hk='hand_'+s;zBaz(W[hk],r.palce,r.dlon,fd,nn)
      // skręt nadgarstka dzieli się z przedramieniem, inaczej skóra i mankiet zwijają się jak cukierek
      q1.copy(W[r.srodek]).invert().multiply(W[hk]);const kt=2*Math.atan2(q1.x*r.f.x+q1.y*r.f.y+q1.z*r.f.z,q1.w),ks=Math.atan2(Math.sin(kt),Math.cos(kt));W[r.srodek].multiply(q2.setFromAxisAngle(r.f,ks*.55))
      lokalnie(r.gora);lokalnie(r.srodek);lokalnie(hk)
      const ch=CHWYTY[o.chwyt??'luz'];['thumb','index','middle','ring','pinky'].forEach((p,i)=>{if(!K[p+'_01_'+s])return;const zw=S(n(p),ch[i]+(o.chwyt?0:.03*Math.sin(czas*.6+i*.8)),2.4);for(let j=1;j<4;j++){const b_=p+'_0'+j+'_'+s;if(i){const roz=j===1?S(n(p+'r'),(ch.roz??0)*[0,.12,.02,-.08,-.2][i],2):0;L[b_].setFromAxisAngle(r.zgiecie,zw*[1.5,1.78,1.15][j-1]);if(roz)L[b_].multiply(q2.setFromAxisAngle(r.dlon,roz*z))}else{const kc=ch.kciuk??0,kk=S(n('kc'),kc,2.2);q2.setFromAxisAngle(r.palce,j===1?z*(zw*.75-kk*.35):0);L[b_].setFromAxisAngle(r.dlon,j===1?-z*(zw*.35-kk*.55):-z*zw*[0,.55,.8][j-1]).multiply(q2)}}})
    }
    // nogi: stopy stoją tam, gdzie stoją
    for(const s of['l','r']){
      const c=N[s],z=s==='l'?1:-1,k0=sp['foot_'+s],fz=(faza+(z<0?.5:0))%1,q=cm.copy(k0);q.x+=z*(poza.nogi??-.012);let pal=0
      if(sw>.01){const dl=(.18+.16*ogr(ch-1,0,2))*sw,pr=.62-.27*bieg;if(fz<pr){const u=fz/pr;q.z+=dl*(1-2*u);const od_=gladko((u-.62)/.38);q.y+=od_*.045*sw;pal=od_*.55*sw-.22*sw*(1-gladko(u/.16))}else{const u=(fz-pr)/(1-pr);q.z+=dl*(2*gladko(u)-1);q.y+=(.045*(1-u)+Math.sin(u*Math.PI)*(.06+.16*bieg))*sw;pal=sw*(.55*(1-gladko(u*1.6))-.22*gladko((u-.5)*2)+.5*bieg*Math.sin(u*Math.PI))}q.x-=z*.03*sw;q.y+=bieg*.0}
      const h='thigh_'+s;licz(h);const f=doCelu(c,q,V(z*.16,.05,1)),st='foot_'+s,wyk=z*(.07);W[st].setFromEuler(new T.Euler(pal,wyk,0,'YXZ'));lokalnie(h);lokalnie('calf_'+s);lokalnie(st);obr('ball_'+s,-Math.max(0,pal)*.8)
    }
    // stoper zwisa z szyi i kołysze się z opóźnieniem
    if(K.stoper){const e=q1.copy(W.spine_03),nx=-2*(e.y*e.z-e.w*e.x);obr('stoper',ogr(S('st_x',-Math.asin(ogr(nx,-1,1))*-0-pochyl*.6-sw*.03,1.15,.16),-.35,.02),0,ogr(S('st_z',-cz*.03-sw*.10*Math.sin(f2),1.15,.16),-.3,.3))}
    const oy=ex-hy-skret*.0,ox=-ey-(spr.hx.x);przelot={x:ogr(ox,-.42,.42),y:ogr(oy,-.62,.62)}
  }
  function zapisz(){
    for(const k in K){K[k].quaternion.copy(L[k]);if(K[k].przes)K[k].position.copy(poz0[k]).add(K[k].przes)}
    for(const o of oczy)if(o)o.quaternion.setFromEuler(new T.Euler(przelot.x,przelot.y,0,'YXZ'))
    for(const n in morfy){const x=ogr(M[n]??0,n==='brzuch'||n==='piers'?-1.2:0,MAX[n]??1.6);for(const[a,i]of morfy[n])a[i]=x}
  }
  const api={
    stan(nazwa,{sila:s=1}={}){if(!STANY[nazwa])nazwa=ZASTEPSTWA[nazwa]??'spoczynek';stan=nazwa;sila=ogr(s,0,1);od=czas;gest=null;gestOd=czas;nastepny=6+los()*5},
    usta(n){ksztalt=USTA[ogr(Math.round(+n||0),0,4)];mocUst=1},
    wizem(n,moc=1){ksztalt=WIZEMY[n]??USTA[0];mocUst=ogr(moc,0,1.4)},
    mow(t){mowi=!!t;if(!mowi)ksztalt=USTA[0]},
    gest(n){if(!GESTY[n])return false;gest=n;gestOd=czas;od=czas;return GESTY[n].czas},
    emocja(n){STANY.proba={emocja:EMOCJE[n]?n:'neutralny',wzrok:'rozmowca'};api.stan('proba')},
    patrz(x,y){patrzNa=x==null?null:{x:ogr(x,-.6,.6),y:ogr(y,-.35,.35)}},
    chod(v){chod=ogr(+v||0,0,3)},
    // ta sama poza z innymi ustami albo powiekami, bez upływu czasu: do warstw wariantu Lite
    klatka({usta=0,powieki=0}={}){const z={...M};for(const k of KSZTALT_KLUCZE)M[k]=(M[k]??0)-(spr['u_'+k]?.x??0)+(USTA[usta][k]??0);const o=Math.max(0,USTA[usta].usta_otwarte??0);M.usmiech*=1-.35*o;for(const s of'lp'){M['powieka_'+s]=Math.max(M['powieka_'+s]??0,powieki);M['oko_szeroko_'+s]*=1-powieki}zapisz();for(const k in M)M[k]=z[k]??0},
    krok,get teraz(){return{stan,gest,mowi,czas,mruga:mrug>=0}},kosci:K,punkt:k=>P[k]
  }
  // pierwsza klatka od razu w pozie spoczynkowej, bez rozkładania rąk na oczach człowieka
  for(let i=0;i<150;i++){dt_=.02;czas+=.02;licz_()}zapisz();od=czas;return api
}
const GLOWA_SKALA=1.08
const EMOCJE_KLUCZE={};for(const e of Object.values(EMOCJE))for(const k in e.twarz)EMOCJE_KLUCZE[k]=1
const KSZTALT_KLUCZE=[...new Set([...USTA,...Object.values(WIZEMY)].flatMap(o=>Object.keys(o)))]
const MAX={oko_szeroko_l:1.9,oko_szeroko_p:1.9,usta_otwarte:.75,powieka_l:1,powieka_p:1,usmiech:2.6,brew_gora_l:2.4,brew_gora_p:2.4,brew_dol_l:2.2,brew_dol_p:2.2,brew_srodek_l:2.2,brew_srodek_p:2.2,policzki_gora:2.2}
// kierunki w radianach: dodatnie x to lewa strona Wiesława, dodatnie y to góra
const WZROK={rozmowca:[0,0],bok:[-.38,.12],dol:[.03,-.42],dane:[.52,.02],daleko:[.2,.06],stoper:[0,-.55]}
const GLOWA={prosto:[0,0,0],nachylona:[.05,.03,.10],opuszczona:[.16,0,0],uniesiona:[-.09,0,0],bok:[-.02,-.08,-.07],cofnieta:[-.06,.02,-.05]}
