// Kod QR z poprawą błędów M. Kod wejścia mieści się w wersji 1 (21×21), adres na naklejce w wersjach 2–6. Większych nie potrzeba.
const ZNAKI='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:'
// Wersja: bloków, bajtów danych i bajtów poprawy w bloku.
const WERSJE=[[1,16,10],[1,28,16],[1,44,26],[2,32,18],[2,43,24],[4,27,16]]
const EXP=[],LOG=[]
for(let i=0,x=1;i<255;i++){EXP[i]=x;LOG[x]=i;x<<=1;if(x&256)x^=0x11d}
const mnoz=(a,b)=>a&&b?EXP[(LOG[a]+LOG[b])%255]:0
function poprawa(dane,POPRAWA){
  let g=[1]
  for(let i=0;i<POPRAWA;i++){const n=Array(g.length+1).fill(0);g.forEach((x,j)=>{n[j]^=x;n[j+1]^=mnoz(x,EXP[i])});g=n}
  const r=[...dane,...Array(POPRAWA).fill(0)]
  for(let i=0;i<dane.length;i++){const w=r[i];if(w)g.forEach((x,j)=>{r[i+j]^=mnoz(x,w)})}
  return r.slice(dane.length)
}
function slowa(tekst,DANE,bajty){
  const bity=[],dodaj=(x,n)=>{for(let i=n-1;i>=0;i--)bity.push(x>>i&1)}
  if(bajty){dodaj(4,4);dodaj(bajty.length,8);for(const x of bajty)dodaj(x,8)}
  else{dodaj(2,4);dodaj(tekst.length,9)}
  if(!bajty)for(let i=0;i<tekst.length;i+=2){
    const a=ZNAKI.indexOf(tekst[i])
    if(i+1<tekst.length)dodaj(a*45+ZNAKI.indexOf(tekst[i+1]),11)
    else dodaj(a,6)
  }
  dodaj(0,Math.min(4,DANE*8-bity.length))
  while(bity.length%8)bity.push(0)
  const b=[]
  for(let i=0;i<bity.length;i+=8)b.push(parseInt(bity.slice(i,i+8).join(''),2))
  for(let i=0;b.length<DANE;i++)b.push(i%2?0x11:0xec)
  return b
}
const MASKI=[(r,k)=>(r+k)%2===0,r=>r%2===0,(r,k)=>k%3===0,(r,k)=>(r+k)%3===0,(r,k)=>((r>>1)+Math.floor(k/3))%2===0,(r,k)=>r*k%2+r*k%3===0,(r,k)=>(r*k%2+r*k%3)%2===0,(r,k)=>((r+k)%2+r*k%3)%2===0]
function kara(m){
  const N=m.length
  let p=0
  const linie=[...m,...m[0].map((_,k)=>m.map(w=>w[k]))]
  for(const l of linie){
    let ile=1
    for(let i=1;i<=N;i++){if(i<N&&l[i]===l[i-1])ile++;else{if(ile>=5)p+=ile-2;ile=1}}
    const t=l.map(Number).join('')
    for(let i=0;i+11<=N;i++)if(['10111010000','00001011101'].includes(t.slice(i,i+11)))p+=40
  }
  for(let r=0;r<N-1;r++)for(let k=0;k<N-1;k++)if(m[r][k]===m[r+1][k]&&m[r][k]===m[r][k+1]&&m[r][k]===m[r+1][k+1])p+=3
  const ciemne=m.flat().filter(Boolean).length/(N*N)*100
  return p+Math.floor(Math.abs(ciemne-50)/5)*10
}
export function qr(tekst){
  const krotki=tekst&&tekst.length<=20&&[...tekst].every(z=>ZNAKI.includes(z)),bajty=krotki?null:new TextEncoder().encode(tekst??'')
  const nr=krotki?0:WERSJE.findIndex(([b,d])=>bajty.length&&bajty.length<=b*d-2)
  if(nr<0)throw Error('Ten tekst nie mieści się w kodzie.')
  const [ile,wBloku,POPRAWA]=WERSJE[nr],N=21+4*nr,dane=slowa(tekst,ile*wBloku,bajty),bloki=Array.from({length:ile},(_,i)=>dane.slice(i*wBloku,(i+1)*wBloku)),nad=bloki.map(b=>poprawa(b,POPRAWA))
  // Bajty bloków przeplatają się, więc plama na naklejce nie psuje jednego bloku w całości.
  const przeplot=l=>l[0].flatMap((_,i)=>l.map(b=>b[i])),bity=[...przeplot(bloki),...przeplot(nad)].flatMap(b=>Array.from({length:8},(_,i)=>b>>(7-i)&1))
  const m=Array.from({length:N},()=>Array(N).fill(false)),stale=Array.from({length:N},()=>Array(N).fill(false))
  const ustaw=(r,k,v)=>{m[r][k]=!!v;stale[r][k]=true}
  for(const [r0,k0] of [[0,0],[0,N-7],[N-7,0]])for(let r=-1;r<=7;r++)for(let k=-1;k<=7;k++)
    if(r0+r>=0&&r0+r<N&&k0+k>=0&&k0+k<N)ustaw(r0+r,k0+k,r>=0&&r<=6&&k>=0&&k<=6&&(r===0||r===6||k===0||k===6||r>=2&&r<=4&&k>=2&&k<=4))
  for(let i=8;i<N-8;i++){ustaw(6,i,i%2===0);ustaw(i,6,i%2===0)}
  if(nr)for(let r=-2;r<=2;r++)for(let k=-2;k<=2;k++)ustaw(N-7+r,N-7+k,Math.max(Math.abs(r),Math.abs(k))!==1)
  // Miejsca na opis formatu, wypełniane razem z maską.
  const A=[[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]]
  const B=[...Array.from({length:7},(_,i)=>[N-1-i,8]),...Array.from({length:8},(_,i)=>[8,N-8+i])]
  for(const [r,k] of [...A,...B])ustaw(r,k,false)
  ustaw(N-8,8,true)
  let i=0
  for(let k=N-1,wGore=true;k>0;k-=2,wGore=!wGore){
    if(k===6)k--
    for(let j=0;j<N;j++){
      const r=wGore?N-1-j:j
      for(const c of [k,k-1])if(!stale[r][c])m[r][c]=bity[i++]===1
    }
  }
  let najlepszy=null,min=Infinity
  MASKI.forEach((maska,nr)=>{
    const x=m.map((w,r)=>w.map((v,k)=>stale[r][k]?v:v!==maska(r,k)))
    // Poziom M ma w opisie formatu wartość 00.
    let f=nr<<10
    for(let b=14;b>=10;b--)if(f>>b&1)f^=0x537<<(b-10)
    f=(nr<<10|f)^0x5412
    for(let b=0;b<15;b++){const v=(f>>(14-b)&1)===1;x[A[b][0]][A[b][1]]=v;x[B[b][0]][B[b][1]]=v}
    const p=kara(x)
    if(p<min){min=p;najlepszy=x}
  })
  return najlepszy
}
// Zawsze ciemne na białym, z marginesem czterech pól. Czytniki nie znoszą kodu w kolorze marki.
export function rysujQr(tekst,opis='Kod wejścia'){
  const s=(t,a)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',t);for(const [k,v] of Object.entries(a))e.setAttribute(k,v);return e}
  const m=qr(tekst),n=m.length+8,svg=s('svg',{viewBox:'0 0 '+n+' '+n,role:'img','aria-label':opis,'shape-rendering':'crispEdges',class:'studio-qr'})
  svg.append(s('rect',{width:n,height:n,fill:'#fff'}),s('path',{fill:'#000',d:m.flatMap((w,r)=>w.map((v,k)=>v?'M'+(k+4)+' '+(r+4)+'h1v1h-1z':'')).join('')}))
  return svg
}
