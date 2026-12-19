// Ta strona nie ma dostępu do kamery. Każdy wariant działa w nowym dokumencie.
const tryb=new URL(location.href).searchParams.get('silnik');
const obraz=document.querySelector('canvas');
const p=obraz.getContext('2d',{willReadFrequently:true});
const czas=()=>performance.now();

function klatka(i) {
  p.fillStyle='#07070a';
  p.fillRect(0,0,640,480);
  if(i%5===0) return;
  sylwetka(i);
}
function sylwetka(i) {
  const h=35*Math.sin(i/5);
  p.strokeStyle='#e8561e';
  p.lineCap='round';
  for(const [x,y,a,b,w] of [[320,60+h,320,63+h,64],[320,140+h,320,220+h,100],
    [270,125+h,220,210+h,36],[370,125+h,420,210+h,36],[300,250+h,260,430,45],[340,250+h,380,430,45]]) {
    p.beginPath();
    p.moveTo(x,y);
    p.lineTo(a,b);
    p.lineWidth=w;
    p.stroke();
  }
}

async function movenet(backend) {
  const worker=new Worker('/szybki.js');
  const wymiana=(d,lista=[])=>new Promise((ok,blad)=>{
    const limit=setTimeout(()=>{worker.terminate();blad(Error('limit'));},30000);
    worker.onerror=()=>{clearTimeout(limit);blad(Error('worker'));};
    worker.onmessage=({data})=>{
      if(data.backend) return;
      clearTimeout(limit);
      if(data.blad) blad(Error(data.etap));
      else ok(data);
    };
    worker.postMessage(d,lista);
  });
  const pakiety=['core','converter','backend-cpu','backend-'+backend];
  const skrypty=[...pakiety.map(k=>'/tf-'+k+'.min.js'),'/pose-detection.min.js'];
  await wymiana({backend,profil:{test:true,single:false,szer:160,watki:1},
    skrypty,wasm:location.origin+'/',modelUrl:location.origin+'/model.json'});
  return {
    async mierz() {
      const o=await createImageBitmap(obraz);
      const d=await wymiana({klatka:o,wyslano:performance.timeOrigin+czas()},[o]);
      return d.wynik.length;
    },
    koniec:()=>worker.terminate()
  };
}
async function media(delegate) {
  const {FilesetResolver,PoseLandmarker}=await import('./vision_bundle.mjs');
  const pliki=await FilesetResolver.forVisionTasks(location.origin);
  const model=await PoseLandmarker.createFromOptions(pliki,{
    baseOptions:{modelAssetPath:'/lite.task',delegate},runningMode:'VIDEO',numPoses:2,
    outputSegmentationMasks:false
  });
  return {mierz:i=>model.detectForVideo(obraz,i*67).landmarks.length,koniec:()=>model.close()};
}
async function onnx(ep) {
  await new Promise((ok,blad)=>{
    const tag=document.createElement('script');
    tag.src='/ort.all.min.js';
    tag.onload=ok;
    tag.onerror=()=>blad(Error('runtime'));
    document.head.append(tag);
  });
  ort.env.wasm.numThreads=1;
  ort.env.wasm.wasmPaths=location.origin+'/';
  if(ep==='webgpu' && !await navigator.gpu?.requestAdapter()) throw Error('brak adaptera WebGPU');
  const model=await ort.InferenceSession.create('/poza.onnx',{executionProviders:[ep]});
  const buf=new Float32Array(256*256*3);
  const wejscie=new ort.Tensor('float32',buf,[1,256,256,3]);
  const c=new OffscreenCanvas(256,256).getContext('2d',{willReadFrequently:true});
  // Sam koszt głowy modelu. Rzeczywisty system wymaga dodatkowego detektora osób.
  return {
    async mierz() {
      c.drawImage(obraz,80,0,480,480,0,0,256,256);
      const dane=c.getImageData(0,0,256,256).data;
      for(let j=0,k=0;j<dane.length;j+=4) {
        buf[k++]=dane[j]/255;
        buf[k++]=dane[j+1]/255;
        buf[k++]=dane[j+2]/255;
      }
      const wynik=await model.run({[model.inputNames[0]]:wejscie});
      for(const t of Object.values(wynik)) t.dispose();
      return null;
    },
    koniec:()=>model.release()
  };
}
// Wzorzec obciążenia. Same rysunki nie kwalifikują detektora ludzi.
async function seria(model,minuty) {
  const szerokosci=[320,640,1280];
  const sceny=['jedna','dwie','zaslonieta','pusto'];
  const od=czas();
  const koniec=od+minuty*60000;
  let nr=0;
  let rundy=0;
  const wyniki=[];
  const pomiary=new Map();
  do {
    const szer=szerokosci[rundy%3];
    obraz.width=szer;
    obraz.height=szer*3/4;
    const t=czas();
    const proby=[];
    const trafienia=[0,0,0,0];
    const rozklad=sceny.map(()=>[0,0,0]);
    for(let i=0;i<60;i++) {
      const scena=Math.floor(i/15);
      p.setTransform(szer/640,0,0,szer/640,0,0);
      p.fillStyle='#07070a';
      p.fillRect(0,0,640,480);
      if(scena!==3) {
        for(const x of (scena===1?[-144,144]:[0])) {
          p.save();
          p.translate(x,0);
          sylwetka(nr);
          p.restore();
        }
      }
      if(scena===2) p.fillRect(0,260,640,220);
      const poczatek=czas();
      const n=await model.mierz(++nr);
      const ms=czas()-poczatek;
      if(ms>3000) throw Error('przeciążenie');
      proby.push(ms);
      rozklad[scena][Math.min(2,n)]++;
      if(n===[1,2,1,0][scena]) trafienia[scena]++;
      if(i%5===4) await new Promise(ok=>setTimeout(ok,0));
    }
    const okres=czas()-t;
    if(!pomiary.has(szer)) pomiary.set(szer,{szer,n:0,ms:0,koszyki:new Uint32Array(3001),spoznione:0,detekcje:sceny.map(()=>[0,0,0])});
    const m=pomiary.get(szer);
    for(const ms of proby) {
      m.koszyki[Math.ceil(ms)]++;
      if(ms>=150) m.spoznione++;
    }
    m.n+=proby.length;
    m.ms+=okres;
    rozklad.forEach((r,i)=>r.forEach((x,j)=>m.detekcje[i][j]+=x));
    if(rundy<3) wyniki.push({szer,trafienia});
    rundy++;
  } while(rundy<3 || czas()<koniec);
  const rozdzielczosci=[...pomiary.values()].map(({koszyki,...m})=>{
    const kwantyl=q=>{
      let n=0;
      return koszyki.findIndex(v=>(n+=v)>=m.n*q);
    };
    return {...m,fps:1000*m.n/m.ms,p50:kwantyl(.5),p95:kwantyl(.95)};
  });
  return {tryb,minuty,rundy,sekundy:(czas()-od)/1000,sceny,rozdzielczosci,wyniki};
}
async function pomiar() {
  const poczatek=czas();
  const [typ,ep]=tryb.split('/');
  const model=await ({media,onnx,movenet})[typ](ep);
  const start=czas()-poczatek;
  try {
    const minuty=Number(new URL(location.href).searchParams.get('minuty'));
    if(typ==='media' && [1,10,60].includes(minuty)) return await seria(model,minuty);
    let od,zimny,detekcje=0,puste=0;
    const probki=[];
    for(let i=0;i<=30;i++) {
      klatka(i);
      if(i===1) od=czas();
      const t=czas();
      const n=await model.mierz(i);
      const ms=czas()-t;
      if(!i) zimny=ms;
      else {
        probki.push(ms);
        if(n>0) detekcje++;
        if(n>0 && i%5===0) puste++;
      }
      if(ms>3000) throw Error('ponad 3 s na klatkę');
    }
    const okres=czas()-od;
    probki.sort((a,b)=>a-b);
    return {tryb,start,zimny,fps:30000/okres,p50:probki[14],p95:probki[28],max:probki[29],
      ponad150:probki.filter(t=>t>=150).length,detekcje:typ==='onnx'?null:detekcje,
      puste:typ==='onnx'?null:puste};
  } finally {await model.koniec();}
}
pomiar().then(w=>{globalThis.wynik=w;}).catch(e=>{
  globalThis.wynik={tryb,blad:String(e.message||e).slice(0,190)};
});
