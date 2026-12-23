// Zdjęcie z telefonu ma zwykle kilka megabajtów i zapisane miejsce wykonania. Zmniejsza je sama przeglądarka, więc oryginał nie opuszcza
// urządzenia, a serwer dostaje zwykły JPEG w swoim dotychczasowym limicie 1 MiB. Limity serwera i osobny dekoder zostają bez zmian.
export const granice={plik:40*1048576,piksele:65e6,bok:1920,wynik:700000}
const powod=t=>Object.assign(Error(t),{powod:t})
async function wczytaj(plik){
  const adres=await new Promise((ok,blad)=>{
    const r=new FileReader()
    r.onload=()=>ok(r.result)
    r.onerror=blad
    r.readAsDataURL(plik)
  })
  const obraz=new Image()
  await new Promise((ok,blad)=>{
    obraz.onload=ok
    obraz.onerror=blad
    obraz.src=adres
  })
  return obraz
}
export async function zmniejsz(plik,otworz=wczytaj,plotno=()=>document.createElement('canvas')){
  if(plik.size>granice.plik)throw powod('Plik ma ponad 40 MB. Wybierz mniejsze zdjęcie.')
  let obraz=null
  try{if(plik.size&&/^image\/(?!svg)/.test(plik.type))obraz=await otworz(plik)}catch{}
  const w=obraz?.naturalWidth,h=obraz?.naturalHeight
  if(!w||!h)throw powod('Tego pliku nie da się tu otworzyć jako zdjęcia. Wybierz plik JPEG do 1 MiB.')
  if(w*h>granice.piksele)throw powod('Zdjęcie ma ponad 65 mln pikseli. Wybierz zrobione w zwykłej rozdzielczości aparatu.')
  const c=plotno(),rys=c.getContext('2d')
  // Serwer zapisuje obraz jeszcze raz w jakości 84. Dlatego przy nadmiarze maleje bok zdjęcia, nie jakość.
  for(let bok=granice.bok;bok>300;bok=Math.round(bok*.8)){
    const skala=Math.min(1,bok/Math.max(w,h))
    c.width=Math.max(1,Math.round(w*skala))
    c.height=Math.max(1,Math.round(h*skala))
    rys.fillStyle='#fff'
    rys.fillRect(0,0,c.width,c.height)
    rys.imageSmoothingQuality='high'
    rys.drawImage(obraz,0,0,c.width,c.height)
    const jpeg=c.toDataURL('image/jpeg',.8)
    if(jpeg.startsWith('data:image/jpeg;base64,')&&jpeg.length*.75<=granice.wynik)return {jpeg,szerokosc:c.width,wysokosc:c.height}
  }
  throw powod('Nie udało się zmniejszyć zdjęcia. Wybierz plik JPEG do 1 MiB.')
}
