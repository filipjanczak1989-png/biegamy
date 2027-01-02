// Widok wyłącznie do ustawienia kadru. Żadnego połączenia z licznikiem.
export function szkielet(c,wideo,osoby,wiek) {
  const r=c.getContext('2d');
  r.clearRect(0,0,c.width,c.height);
  if(!Number.isFinite(wiek) || wiek<0 || wiek>250 ||
      osoby?.length!==1 || !wideo.videoWidth || !wideo.videoHeight) return false;
  const ocena=osoby[0]?.score;
  if(!Number.isFinite(ocena)||ocena<.35||ocena>1) return false;
  const punkty=osoby[0]?.keypoints;
  if(!Array.isArray(punkty) || punkty.length!==17) return false;
  const pewny=p=>p && Number.isFinite(p.score) && p.score>=.6 && p.score<=1 &&
    Number.isFinite(p.x) && p.x>=0 && p.x<=wideo.videoWidth &&
    Number.isFinite(p.y) && p.y>=0 && p.y<=wideo.videoHeight;
  if(![5,6,11,12,15,16].every(i=>pewny(punkty[i]))) return false;
  if(c.hidden) return true;
  if(c.width!==wideo.videoWidth) c.width=wideo.videoWidth;
  if(c.height!==wideo.videoHeight) c.height=wideo.videoHeight;
  r.lineWidth=c.width/230;
  r.lineCap='round';
  r.strokeStyle='#ff782d';
  r.fillStyle='#fff';
  for(const [a,b] of [[5,6],[5,7],[7,9],[6,8],[8,10],[5,11],[6,12],[11,12],[11,13],[13,15],[12,14],[14,16]]) {
    const x=punkty[a],y=punkty[b];
    if(!pewny(x)||!pewny(y)) continue;
    r.beginPath();
    r.moveTo(x.x,x.y);
    r.lineTo(y.x,y.y);
    r.stroke();
  }
  for(const p of punkty.slice(5)) if(pewny(p)) {
    r.beginPath();
    r.arc(p.x,p.y,c.width/145,0,Math.PI*2);
    r.fill();
  }
  return true;
}

export const rozdzialy=Object.freeze(['Poranek','Studio','Body','Vision','Lustro','Oddech',
  'Run','Replay','Race','Ultra','Coach','Rozmowa','Głos','Robot','Klub','Live','Diagnostyka']);

export function prezentacja(pokaz,koniec,zegar=globalThis) {
  let i=0,aktywny=true,termin;
  function stop() {
    aktywny=false;
    zegar.clearTimeout(termin);
  }
  function dalej() {
    if(!aktywny) return;
    zegar.clearTimeout(termin);
    if(i===rozdzialy.length) {
      stop();
      return koniec();
    }
    const nazwa=rozdzialy[i++];
    pokaz(nazwa,i);
    if(aktywny) termin=zegar.setTimeout(dalej,nazwa==='Robot'?9000:7000);
  }
  return {dalej,stop};
}

// Adapter ma dostęp wyłącznie do zdarzeń symulatora.
export function makieta(wejscie) {
  const lista=['tik','stop','awaria','rozlaczenie','machanie','wskazanie','gratulacje','przeszkoda','odbierz'];
  return (kod,t)=>{
    if(!lista.includes(kod) && !(Number.isInteger(kod)&&kod>=0&&kod<6)) throw RangeError('Nieznana czynność.');
    if(!Number.isFinite(t)||t<0) throw RangeError('Czas symulacji.');
    return wejscie(kod,t);
  };
}
