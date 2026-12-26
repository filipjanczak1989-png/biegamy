// Oryginalne efekty akustyczne. Jedno źródło szumu i krótkie impulsy.
// Żadnych nagrań, mikrofonu, muzyki ani osobnego zegara treningowego.
export function dzwieki($){
  let ac,master,szum,tlo,filtr,krok=-1,ptak=-1
  const glosnosc=id=>Number($(id).value)/100
  function ciszej(){
    if(!ac)return
    master.gain.cancelScheduledValues(ac.currentTime)
    master.gain.setTargetAtTime(0,ac.currentTime,.009)
  }
  $('audio').onchange=async()=>{
    if(!$('audio').checked)return ciszej()
    try{
      if(!ac){
        ac=new AudioContext()
        master=ac.createGain()
        master.gain.value=0
        master.connect(ac.destination)
        szum=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate)
        const dane=szum.getChannelData(0)
        for(let i=0;i<dane.length;i++)dane[i]=Math.random()*2-1
        const src=ac.createBufferSource()
        src.buffer=szum;src.loop=true
        tlo=ac.createGain();tlo.gain.value=0
        filtr=ac.createBiquadFilter();filtr.type='lowpass'
        src.connect(filtr).connect(tlo).connect(master);src.start()
      }
      await ac.resume()
    }catch{$('audio').checked=false;ciszej()}
  }
  function impuls(hz,czas,poziom,ton=false){
    if(!ac||!$('audio').checked||$('ciszaAt').checked||!poziom)return
    const t=ac.currentTime,src=ton?ac.createOscillator():ac.createBufferSource()
    const f=ac.createBiquadFilter(),v=ac.createGain()
    if(ton){
      src.frequency.value=hz
      src.frequency.exponentialRampToValueAtTime(hz*1.35,t+czas)
    }else src.buffer=szum
    f.type='bandpass';f.frequency.value=hz;f.Q.value=1.2
    v.gain.setValueAtTime(.0001,t)
    v.gain.linearRampToValueAtTime(poziom,t+.007)
    v.gain.exponentialRampToValueAtTime(.0001,t+czas)
    src.connect(f).connect(v).connect(master);src.start();src.stop(t+czas+.01)
  }
  window.addEventListener('czeslaw:world',({detail})=>{
    if(['etap','meta','cel'].includes(detail.typ))impuls(detail.typ==='etap'?780:1050,.24,.14*glosnosc('sygnaly'),true)
  })
  window.addEventListener('blur',ciszej)
  window.addEventListener('pagehide',()=>{ciszej();ac?.suspend()})
  function aktualizuj(s,id){
    if(!ac||!$('audio').checked||$('ciszaAt').checked)return
    if(s.stan!=='gra'||document.hidden)return ciszej()
    const t=ac.currentTime
    master.gain.setTargetAtTime(window.speechSynthesis?.speaking?.06:.6,t,.02)
    const deszcz=document.body.dataset.meteo==='deszcz',arena=id==='stadion',fale=id==='morze'
    filtr.frequency.setTargetAtTime(deszcz?3800:arena?1260:fale?740:410,t,.12)
    tlo.gain.setTargetAtTime(glosnosc('tlo')*(.1+(arena&&$('doping').checked?.1:fale?.09:.04)*(1+Math.sin(s.t*(arena?2:1.15)))),t,.12)
    const rower=s.tryb==='rower',n=Math.floor(s.ruch/Math.PI*(rower?3:1))
    if(n!==krok&&s.v>0&&!s.skok){
      krok=n
      impuls(rower?3200:id==='iten'?490:id==='polska'?780:1290,rower?.04:.13,glosnosc('ruchAudio')*(rower?.17:.78))
    }
    const p=Math.floor(s.t/7)
    if(ptak!==p&&['morze','polska','iten'].includes(id)&&!deszcz){
      ptak=p
      impuls(fale?1140:2100+400*Math.sin(p),.16,.045*glosnosc('tlo'),true)
    }
  }
  function stadion(typ){
    const hz={odlicz:620,start:1160,pomiar:790,dzwon:1510,odcinek:960,koniec:1250}[typ]
    impuls(hz,typ==='dzwon'?.85:.19,.26*glosnosc('sygnaly'),true)
    if(typ==='dzwon')impuls(hz*1.6,.6,.11*glosnosc('sygnaly'),true)
    if($('doping').checked&&['start','koniec'].includes(typ))impuls(1350,1.8,.52*glosnosc('tlo'))
  }
  return {aktualizuj,ciszej,stadion}
}
