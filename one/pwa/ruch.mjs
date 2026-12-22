// Tylko lokalna próba geometrii. Żadna klatka nie pochodzi z kamery.
export function sylwetka(i){
  const u=Math.max(0,Math.min(1,(24-Math.abs(40-i))/18))
  const a=u*Math.PI/2
  const p=Array.from({length:17},()=>({x:0,y:0,score:0}))
  const wez=(k,x,y)=>{p[k]={x,y,score:1}}
  const x=120-50*Math.sin(a),y=190-50*Math.cos(a)
  wez(15,120,240)
  wez(13,120,190)
  wez(11,x,y)
  const b=x+22*u,h=y-66
  wez(5,b,h)
  wez(0,b+4,h-24)
  wez(7,b+32,h)
  wez(9,b+64,h)
  return p
}
export function pokaz(canvas,status){
  const test=BM_NEXT_POZA.utworz('przysiad')
  const ctx=canvas.getContext('2d')
  let i=0
  const timer=setInterval(()=>{
    const p=sylwetka(i)
    const w=test.krok(p,i*70)
    ctx.clearRect(0,0,240,260)
    ctx.lineWidth=12
    ctx.lineCap=ctx.lineJoin='round'
    ctx.strokeStyle='#ff814f'
    ctx.beginPath()
    for(const k of [15,13,11,5,7,9])ctx.lineTo(p[k].x,p[k].y)
    ctx.stroke()
    ctx.fillStyle='white'
    ctx.beginPath()
    ctx.arc(p[0].x,p[0].y,14,0,Math.PI*2)
    ctx.fill()
    status.textContent=w.licznik?'Rozpoznano przysiad w symulacji.':i===80?'Ruch nierozpoznany.':'Analiza syntetycznych punktów…'
    if(++i>80)clearInterval(timer)
  },70)
  return ()=>clearInterval(timer)
}
