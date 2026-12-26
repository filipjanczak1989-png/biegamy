// World Athletics TR14, TR17.5, Facilities Manual 2.2.1.6. Jednostki SI.
// u to stacja na linii toru 1. m to długość drogi biegacza.
export const K=36.5,R=K+.30,W=1.22,L=200-Math.PI*R,B=200-L
export const odsun=i=>(i-1)*W+(i===1?0:-.10)
export const obwod=i=>400+2*Math.PI*odsun(i)
const mod=(n,d)=>n%d<0?n%d+d:n%d
export function punkt(u,x=0){
  const k=Math.floor(u/200),b=k%2?-1:1,s=mod(u,200)
  const a=Math.min(s,B)/R
  return {x:b*(R+x)*Math.cos(a),z:b*(-L/2-(R+x)*Math.sin(a)+Math.max(0,s-B)),kat:k*Math.PI+a,u,bok:x}
}
export function stacja(m,x){
  const h=200+Math.PI*x,s=mod(m,h)
  return 200*Math.floor(m/h)+(s<B+Math.PI*x?s*R/(R+x):s-Math.PI*x)
}
export function linia(m,i){const x=odsun(i);return punkt(stacja(m,x),x)}
// Napięta nić z punktu bazowego do stycznej na dalszej części owalu.
// Przy starcie 1500 m styczna dla dalszych torów może wypaść za prostą.
export function nic(u,x){
  const p=punkt(u),luk=mod(u,200)<B-1e-8
  if(x<=0)return {...punkt(u,x),dl:0}
  let l=0,h=170,q
  for(let n=0;n<50;n++){
    const dl=(l+h)/2,t=punkt(u+dl)
    q={x:t.x+dl*Math.sin(t.kat),z:t.z+dl*Math.cos(t.kat),kat:t.kat,dl,u,bok:x}
    const od=luk?Math.hypot(q.x,q.z+(Math.floor(u/200)%2?-1:1)*L/2)-R:Math.abs(q.x)-R
    if(od<x)l=dl
    else h=dl
  }
  return q
}
export function przesuniecie(d,i){
  const x=odsun(i)
  if(d===800)return Math.PI*x+nic(B,x).z+L/2
  return d===400?2*Math.PI*x:d===200?Math.PI*x:0
}
function styczna(u,q,m){
  if(m>=q.dl)return punkt(u+m)
  return {...q,x:q.x-m*Math.sin(q.kat),z:q.z-m*Math.cos(q.kat),u:u+m}
}
export function konkurencja(d,i){
  const x=odsun(i)
  if(d===100)return m=>({x:R+x,z:100-m-L/2,kat:0,u:m-100,bok:x})
  if(d===200||d===400)return m=>linia(m+obwod(i)-d,i)
  if(d===800){
    const q=nic(B,x),start=przesuniecie(d,i)
    return m=>m<B?linia(start+m,i):styczna(B,q,m-B)
  }
  const u=mod(-d,400),q=nic(u,x)
  return m=>styczna(u,q,m)
}
// Zmiana toru jest parametryzowana drogą, nie liczbą klatek.
// Całkujemy ds²=(1+x/R)² du²+dx² w łuku. Na prostej krzywizna jest zerowa.
// Dla kroku symulacji (maks. 9 m) zwraca drogę do najbliższej mety.
// Liczymy ją na prostej przed łukiem, bo tu zmienia się skala współrzędnej u.
export function przesun(s,ds,meta=Infinity){
  let droga=0,przeciecie
  while(ds>1e-10){
    const cel=odsun(s.tor),dx=cel-s.x
    if(Math.abs(dx)<1e-9){
      s.x=cel
      const k=Math.floor(s.u/200),a=mod(s.u,200)
      if(przeciecie===undefined&&meta-s.u<=ds+1e-8)przeciecie=droga+meta-s.u
      s.u=stacja(k*(200+Math.PI*cel)+a+Math.min(B,a)*cel/R+ds,cel)
      s.skret=0
      return przeciecie
    }
    const krok=Math.min(ds,.02),v=Math.max(-.32,Math.min(.32,dx*.85))
    const x=s.x+v*krok/2,a=mod(s.u,200),prosto=krok*Math.sqrt(1-v*v)
    const luk=a<B,skala=luk?1+x/R:1,doKonca=((luk?B:200)-a)*skala
    if(przeciecie===undefined&&meta-s.u<=prosto+1e-8)przeciecie=droga+(meta-s.u)/Math.sqrt(1-v*v)
    droga+=krok
    s.u+=Math.min(prosto,doKonca)/skala+Math.max(0,prosto-doKonca)/(luk?1:1+x/R)
    s.x+=krok*v
    s.skret=-Math.asin(v)
    ds-=krok
  }
  return przeciecie
}
