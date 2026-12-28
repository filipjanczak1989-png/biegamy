import {krawedzie} from './ruch.mjs'
export async function model(){
 const {FilesetResolver,PoseLandmarker}=await import('/model/vision_bundle.mjs')
 return PoseLandmarker.createFromOptions(await FilesetResolver.forVisionTasks('/model/wasm'),{
 baseOptions:{modelAssetPath:'/model/pose.task',delegate:'CPU'},runningMode:'VIDEO',numPoses:2,minPoseDetectionConfidence:.55})
}
export function punkty(r,w,h){
 if(r.landmarks.length!==1)return null
 const p=[]
 for(let i=11;i<=32;i++){
  const {x,y,visibility,presence}=r.landmarks[0][i]
  p[i]={x:x*w,y:y*h,q:x<0||x>1||y<0||y>1?0:Math.min(visibility??0,presence??1)}
 }
 return p
}
export function rysuj(canvas,p,{video,ukryj,szkielet,slad,trener}){
 const c=canvas.getContext('2d'),w=video?.videoWidth||640,h=video?.videoHeight||600
 const skala=Math.min(640/w,600/h)
 c.clearRect(0,0,640,600)
 c.save()
 c.translate(320,300)
 c.scale(video?-skala:skala,skala)
 c.translate(-w/2,-h/2)
 if(video&&!ukryj&&video.readyState>=2)c.drawImage(video,0,0)
 if(!p){c.restore();return}
 function linia(a,b,d,kolor){
  c.strokeStyle=kolor;c.lineWidth=d;c.lineCap='round'
  c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()
 }
 function kolo(a,d,kolor){
  c.beginPath();c.arc(a.x,a.y,d,0,Math.PI*2);c.fillStyle=kolor;c.fill()
 }
 if(trener){
  const sr=n=>({x:(p[n].x+p[n+1].x)/2,y:(p[n].y+p[n+1].y)/2})
  const a=sr(11),b=sr(23),kat=Math.atan2(a.x-b.x,b.y-a.y)
  const noga=(i,kolor)=>{
   linia(p[23+i],p[25+i],50,kolor);linia(p[25+i],p[27+i],34,kolor)
   linia(p[27+i],p[29+i],26,'#dfe8e9');linia(p[29+i],p[31+i],28,'#ff672d')
   linia({...p[29+i],y:p[29+i].y+10},{...p[31+i],y:p[31+i].y+10},8,'#fff')
  }
  const reka=(i,kolor)=>{
   linia(p[11+i],p[13+i],33,kolor);linia(p[13+i],p[15+i],26,kolor);kolo(p[15+i],16,kolor)
   linia(p[11+i],{x:(p[11+i].x+p[13+i].x)/2,y:(p[11+i].y+p[13+i].y)/2},43,i?'#bd4626':'#ff793b')
  }
  noga(1,'#34445a');reka(1,'#bd795d');noga(0,'#556986')
  c.save();c.translate(a.x,a.y);c.rotate(kat)
  const d=Math.hypot(a.x-b.x,a.y-b.y),s=Math.abs(p[11].x-p[12].x)/2+14
  linia({x:0,y:-35},{x:0,y:0},34,'#d89570')
  kolo({x:0,y:-61},35,'#f4b88e');kolo({x:-6,y:-77},32,'#252938')
  c.fillStyle='#ff5925'
  c.beginPath();c.moveTo(-s,-12);c.lineTo(s,-12);c.lineTo(s*.76,d);c.lineTo(-s*.76,d);c.closePath();c.fill()
  c.fillStyle='#fff';c.font='italic 900 29px sans-serif';c.fillText('B',-10,46)
  c.restore();reka(0,'#f3b38b')
 }
 if(szkielet){
  if(slad){
   for(let i=1;i<slad.length;i++){c.globalAlpha=.7*i/slad.length;linia(slad[i-1],slad[i],5,'#ff993d')}
   c.globalAlpha=1
  }
  for(const [a,b] of krawedzie)if(Math.min(p[a].q,p[b].q)>=.65)linia(p[a],p[b],trener?4:7,'#6cf9db')
  p.forEach(a=>{if(a.q>0){kolo(a,9,'#0c242c');kolo(a,6,a.q>=.65?'#acffeb':'#ff9654')}})
 }
 c.restore()
}
