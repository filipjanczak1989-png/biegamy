// Widok z boku. Pozycja naprzemienna, bez sugerowania oceny poprawności.
export function dodatkowy(id,ruch) {
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 320 230');
  svg.setAttribute('role','img');
  function czesc(tag,pola,p=svg) {
    const x=document.createElementNS(ns,tag);
    for(const [k,v] of Object.entries(pola)) x.setAttribute(k,v);
    p.append(x);
    return x;
  }
  function linia(a,b,kolor,odwroc=false) {
    const l=czesc('path',{d:odwroc?a:b,fill:'none',stroke:kolor,'stroke-width':10,
      'stroke-linecap':'round','stroke-linejoin':'round'});
    if (ruch) czesc('animate',{attributeName:'d',values:[a,b,a,a,a].join(';'),
      dur:id==='birdDog'?'6s':'3s',begin:odwroc?(id==='birdDog'?'-3s':'-1.5s'):'0s',
      repeatCount:'indefinite',calcMode:'spline',keySplines:Array(4).fill('.42 0 .58 1').join(';')},l);
  }
  const ptak=id==='birdDog';
  const bark=ptak?'M104 116':'M100 98';
  const biodro=ptak?'M198 116':'M190 135';
  svg.setAttribute('aria-label',ptak?'Bird dog':'Mountain climbers');
  czesc('path',{d:'M15 188H305',stroke:'#666878','stroke-width':2});
  czesc('path',{d:bark+(ptak?'L198 116':'L190 135'),stroke:'#fff','stroke-width':17});
  czesc('circle',{cx:79,cy:ptak?107:88,r:16,fill:'#fff'});
  for(const bok of [true,false]) {
    const barwa=bok?'#777b94':'#ff793d';
    if(ptak) linia(bark+'L105 151 105 182',bark+'L67 108 28 106',barwa,bok);
    else czesc('path',{d:bark+'L99 182',stroke:'#fff','stroke-width':11});
    linia(biodro+(ptak?'L198 181 255 181':'L236 157 281 181'),
      biodro+(ptak?'L251 114 300 113':'L141 151 196 175'),barwa,bok);
  }
  return svg;
}
