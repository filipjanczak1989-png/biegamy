// Kod QR z krótkim tekstem (adres aplikacji z kodami). Tryb bajtowy, poziom M, wersje 1 do 10. Bez bibliotek i bez sieci.
const EXP=[],LOG=[]
for(let i=0,x=1;i<255;i++){EXP[i]=x;LOG[x]=i;x<<=1;if(x&256)x^=285}
for(let i=255;i<512;i++)EXP[i]=EXP[i-255]
const mnoz=(a,b)=>a&&b?EXP[LOG[a]+LOG[b]]:0
// wersja: [słowa kontrolne na blok, [ile bloków, słowa danych] ...]
const M=[,[10,[1,16]],[16,[1,28]],[26,[1,44]],[18,[2,32]],[24,[2,43]],[16,[4,27]],[18,[4,31]],[22,[2,38],[2,39]],[22,[3,36],[2,37]],[26,[4,43],[1,44]]]
const WZORY=[,[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50]]
function kontrolne(dane,ile){
  let g=[1]
  for(let i=0;i<ile;i++){const n=Array(g.length+1).fill(0);g.forEach((c,k)=>{n[k]^=c;n[k+1]^=mnoz(c,EXP[i])});g=n}
  const r=[...dane,...Array(ile).fill(0)]
  for(let i=0;i<dane.length;i++){const c=r[i];if(c)g.forEach((x,k)=>{r[i+k]^=mnoz(x,c)})}
  return r.slice(dane.length)
}
export function macierzQr(tekst){
  const b=[...new TextEncoder().encode(tekst)],v=M.findIndex((m,i)=>i&&m.slice(1).reduce((n,[ile,d])=>n+ile*d,0)>=b.length+(i<10?2:3))
  if(v<1)throw Error('Za długi tekst na kod QR.')
  const [ec,...grupy]=M[v],pojemnosc=grupy.reduce((n,[ile,d])=>n+ile*d,0),bity=[]
  const pisz=(x,n)=>{for(let i=n-1;i>=0;i--)bity.push(x>>i&1)}
  pisz(4,4);pisz(b.length,v<10?8:16);for(const x of b)pisz(x,8)
  for(let i=0;i<4&&bity.length<pojemnosc*8;i++)bity.push(0)
  while(bity.length%8)bity.push(0)
  const slowa=[];for(let i=0;i<bity.length;i+=8)slowa.push(parseInt(bity.slice(i,i+8).join(''),2))
  for(let i=0;slowa.length<pojemnosc;i++)slowa.push(i%2?17:236)
  const bloki=[];let od=0
  for(const [ile,d] of grupy)for(let i=0;i<ile;i++){const x=slowa.slice(od,od+=d);bloki.push([x,kontrolne(x,ec)])}
  const ciag=[],max=Math.max(...bloki.map(x=>x[0].length))
  for(let i=0;i<max;i++)for(const [d] of bloki)if(i<d.length)ciag.push(d[i])
  for(let i=0;i<ec;i++)for(const [,e] of bloki)ciag.push(e[i])
  const n=17+4*v,m=Array.from({length:n},()=>Array(n).fill(null)),ustaw=(y,x,w)=>{if(y>=0&&x>=0&&y<n&&x<n)m[y][x]=w}
  for(const [y0,x0] of [[0,0],[0,n-7],[n-7,0]])for(let y=-1;y<8;y++)for(let x=-1;x<8;x++){
    const wew=y>=0&&x>=0&&y<7&&x<7
    ustaw(y0+y,x0+x,wew&&(y===0||y===6||x===0||x===6||y>1&&y<5&&x>1&&x<5)?1:0)
  }
  for(let i=8;i<n-8;i++){m[6][i]??=1-i%2;m[i][6]??=1-i%2}
  const w=WZORY[v],ost=w.at(-1)
  for(const y of w)for(const x of w)if(!(y===6&&x===6||y===6&&x===ost||y===ost&&x===6))for(let a=-2;a<3;a++)for(let c=-2;c<3;c++)m[y+a][x+c]=Math.max(Math.abs(a),Math.abs(c))===1?0:1
  m[n-8][8]=1
  const stale=m.map(r=>r.map(x=>x!==null))
  for(let i=0;i<9;i++){stale[8][i]=stale[i][8]=true;if(i<8)stale[8][n-1-i]=stale[n-1-i][8]=true}
  if(v>=7)for(let i=0;i<18;i++){const a=Math.floor(i/3),c=n-11+i%3;stale[a][c]=stale[c][a]=true}
  let k=0
  for(let x=n-1;x>0;x-=2){
    if(x===6)x--
    for(let i=0;i<n;i++)for(const c of [x,x-1]){
      const y=Math.floor((n-1-(x<6?x+1:x))/2)%2===0?n-1-i:i
      if(!stale[y][c]){m[y][c]=k<ciag.length*8?ciag[k>>3]>>(7-k%8)&1:0;k++}
    }
  }
  const MASKI=[(y,x)=>(y+x)%2===0,y=>y%2===0,(y,x)=>x%3===0,(y,x)=>(y+x)%3===0,(y,x)=>(Math.floor(y/2)+Math.floor(x/3))%2===0,(y,x)=>y*x%2+y*x%3===0,(y,x)=>(y*x%2+y*x%3)%2===0,(y,x)=>((y+x)%2+y*x%3)%2===0]
  const bch=(x,g,ile)=>{let r=x<<ile;for(let i=31;i>=ile;i--)if(r>>i&1)r^=g<<(i-ile);return x<<ile|r}
  const zMaska=nr=>{
    const q=m.map((r,y)=>r.map((x,c)=>stale[y][c]?x:x^(MASKI[nr](y,c)?1:0))),f=bch(nr,0x537,10)^0x5412
    for(let i=0;i<15;i++){
      const bit=f>>i&1,a=i<6?[i,8]:i<8?[i+1,8]:i<9?[8,7]:[8,14-i],c=i<8?[8,n-1-i]:[n-15+i,8]
      q[a[0]][a[1]]=q[c[0]][c[1]]=bit
    }
    if(v>=7){const t=bch(v,0x1f25,12);for(let i=0;i<18;i++){const a=Math.floor(i/3),c=n-11+i%3;q[a][c]=q[c][a]=t>>i&1}}
    return q
  }
  const kara=q=>{
    let s=0
    for(const r of [q,q[0].map((_,x)=>q.map(r=>r[x]))])for(const l of r){
      let bieg=1
      for(let i=1;i<=n;i++)if(l[i]===l[i-1])bieg++;else{if(bieg>4)s+=bieg-2;bieg=1}
      const t=l.join('');for(let i=0;i<n-10;i++)if(['10111010000','00001011101'].includes(t.slice(i,i+11)))s+=40
    }
    for(let y=1;y<n;y++)for(let x=1;x<n;x++)if(q[y][x]===q[y-1][x]&&q[y][x]===q[y][x-1]&&q[y][x]===q[y-1][x-1])s+=3
    return s+Math.floor(Math.abs(q.flat().reduce((a,b)=>a+b)/n/n*20-10))*10
  }
  return MASKI.map((_,i)=>zMaska(i)).map(q=>[kara(q),q]).sort((a,b)=>a[0]-b[0])[0][1]
}
export function qrSvg(tekst){
  const m=macierzQr(tekst),n=m.length+8
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+n+' '+n+'" shape-rendering="crispEdges"><rect width="'+n+'" height="'+n+'" fill="#fff"/><path d="'+m.flatMap((r,y)=>r.map((x,c)=>x?'M'+(c+4)+' '+(y+4)+'h1v1h-1z':'')).join('')+'"/></svg>'
}
