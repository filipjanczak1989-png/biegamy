// Stan urządzenia służy wyłącznie do lokalnego doboru interfejsu.
// Nie gromadzimy nazw kart, identyfikatorów ani ciągu przeglądarki.
export function mozliwosci(w) {
  const n=w.navigator;
  const zrodlo=w.location.protocol==='file:'?'Plik lokalny':'Serwer';
  let gl=false;
  try {
    const c=w.document.createElement('canvas');
    const g=c.getContext('webgl2')||c.getContext('webgl');
    gl=!!g;
    g?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {gl=false;}
  return {
    zrodlo,
    system:/CrOS/.test(n.userAgent)?'ChromeOS':/Windows/.test(n.userAgent)?'Windows':
      /Android/.test(n.userAgent)?'Android':/Linux/.test(n.userAgent)?'Linux':'Inny',
    gl, gpu:!!n.gpu, wasm:typeof w.WebAssembly?.instantiate==='function',
    watek:!!(w.OffscreenCanvas && w.Worker && w.createImageBitmap),
    dotyk:n.maxTouchPoints>0
  };
}

// Widoczność w serii kolejnych klatek, bez oceny poprawności ruchu.
// 900 ms daje czas na ustawienie się. Luka większa od limitu 636 rozpoczyna próbę od nowa.
export function kadr() {
  let poczatek=null;
  let ostatni=null;
  function reset() {
    poczatek=ostatni=null;
    return 'brak';
  }
  function probka(osoby,szer,wys,t,wiek) {
    if(osoby?.length!==1 || ![szer,wys,t,wiek].every(Number.isFinite) ||
       szer<=0||wys<=0||wiek<0||wiek>250||t<0) return reset();
    const osoba=osoby[0];
    const p=osoba?.keypoints;
    if(!Array.isArray(p)||p.length!==17||!Number.isFinite(osoba.score)||osoba.score<.35||osoba.score>1) return reset();
    for(const i of [0,5,6,11,12,13,14,15,16]) {
      const punkt=p[i];
      if(!punkt||![punkt.x,punkt.y,punkt.score].every(Number.isFinite)||
        punkt.score<.6||punkt.score>1||punkt.x<szer*.04||punkt.y<wys*.04||
        punkt.x>szer*.96||punkt.y>wys*.96) return reset();
    }
    // Odrzuć zlepione punkty. Test dwóch osi obejmuje też pozycje leżące.
    const dlugosc=Math.max(...[15,16].map(i=>Math.hypot(p[i].x-p[0].x,p[i].y-p[0].y)));
    if(dlugosc<.25*Math.min(szer,wys)) return reset();
    if(ostatni!==null && t<=ostatni) return reset();
    if(ostatni===null || t-ostatni>250) poczatek=t;
    ostatni=t;
    return t-poczatek>=900?'widoczna':'ustawianie';
  }
  return {probka,reset,aktualny:t=>ostatni!==null && t>=ostatni && t-ostatni<=250};
}

// Web Speech zwykle podaje granice słów. To przybliżony rytm, bez rekonstrukcji fonemów.
export function akcent(scena,zdarzenie,tempo) {
  if(zdarzenie.name!=='word'||scena.dataset.stan!=='mowi'||
     scena.classList.contains('oszczedny')||matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const usta=scena.querySelector('.cz-usta');
  const dlugosc=zdarzenie.charLength||4;
  return usta?.animate?.([{scale:'1 .2'},{scale:'.96 1'},{scale:'1 .35'}],{
    duration:Math.min(450,Math.max(120,50*dlugosc/tempo)),easing:'ease-in-out'
  });
}
