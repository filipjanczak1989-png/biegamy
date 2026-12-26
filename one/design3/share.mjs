// Jedynie dane jawnie wybrane przez osobę. Żadnego zrzutu DOM ani obrazu z urządzenia.
export const formaty=[['Instagram Stories',1080,1920],['Instagram Post',1080,1350],['Facebook',1200,630],['Kwadrat',1080,1080]]
const obrazy={tor:'tor',dzien:'day',gory:'world',bieg:'ruch'}
function element(p,t,tekst='',klasa=''){
  const e=document.createElement(t)
  e.textContent=tekst
  if(klasa)e.className=klasa
  p.append(e)
  return e
}
function obraz(url){
  const img=new Image()
  img.src=url
  return img.decode().then(()=>img).catch(()=>null)
}
function kreski(c,x,y){
  c.save()
  c.translate(x,y)
  c.transform(1,0,-.32,1,0,0)
  c.fillStyle='#ff7138'
  for(let i=0;i<3;i++)c.fillRect(i*24,0,14,54)
  c.restore()
}
export function daneKarty(pola,wybrane){
  return pola.filter(([n,w],i)=>wybrane[i]&&typeof n==='string'&&typeof w==='string'&&w.trim()).slice(0,3)
}
function rysuj(canvas,format,kategoria,pola,foto,logo){
  const [,w,h]=format
  canvas.width=w
  canvas.height=h
  const c=canvas.getContext('2d'),bok=w*.064,poziom=w>h
  c.fillStyle='#09090b'
  c.fillRect(0,0,w,h)
  if(foto){
    const s=Math.max(w/foto.width,h/foto.height)
    c.drawImage(foto,(w-foto.width*s)*.76,(h-foto.height*s)*.4,foto.width*s,foto.height*s)
  }
  const mgla=c.createLinearGradient(0,0,0,h)
  mgla.addColorStop(0,'#08080aa8')
  mgla.addColorStop(.24,'#08080a33')
  mgla.addColorStop(.66,'#08080abd')
  mgla.addColorStop(1,'#08080afc')
  c.fillStyle=mgla
  c.fillRect(0,0,w,h)
  const gora=poziom?44:h>1500?224:74,dol=h-(h>1500?245:60)
  c.fillStyle='#fff'
  if(logo)c.drawImage(logo,bok,gora,237,70)
  else{c.font='bold 54px Arial';c.fillText('BiegaMy',bok,gora+50)}
  kreski(c,w-bok-58,gora+6)
  const [pierwsze,...inne]=pola
  const tytul=pierwsze?.[1]??kategoria
  const max=w-2*bok
  let rozmiar=poziom?126:190,linie
  do{
    c.font=rozmiar+'px Stride, sans-serif'
    linie=['']
    for(const t of tytul.toLocaleUpperCase('pl').split(/\s+/)){
      const i=linie.length-1,calosc=(linie[i]+' '+t).trim()
      if(linie[i]&&c.measureText(calosc).width>max)linie.push(t)
      else linie[i]=calosc
    }
    if(linie.length*rozmiar<(poziom?222:h*.35)&&linie.every(t=>c.measureText(t).width<=max))break
    rozmiar-=4
  }while(rozmiar>28)
  const y=dol-103
  c.fillStyle='#fff9f0'
  linie.forEach((l,i)=>c.fillText(l,bok,y-(linie.length-1-i)*rozmiar,max))
  c.fillStyle='#ff9363'
  c.font='bold 29px Arial'
  c.fillText([kategoria,pierwsze?.[0]].filter(Boolean).join('   /   ').toLocaleUpperCase('pl'),bok,y-linie.length*rozmiar-6,max)
  c.fillStyle='#ff7138'
  c.fillRect(bok,dol-65,max,4)
  c.fillStyle='#fff9f0'
  c.font='bold 32px Arial'
  c.fillText(inne.map(([n,w])=>n+'   '+w).join('     /     ')||'BIEGAMY   /   ONE',bok,dol-3,max)
}
export function share(p,kategoria,pola,scena='tor'){
  const motyw={'Cel osiągnięty':1,'Rekord życiowy':2,'World · wynik wirtualny':7}[kategoria]
  if(motyw&&globalThis.document?.documentElement?.hasAttribute('data-heritage'))
    void import('../miasto/pracownia.mjs').then(({plakat})=>plakat(p,motyw,pola)).catch(()=>{})
  const start=element(p,'button','Utwórz grafikę','s4-share')
  start.type='button'
  start.setAttribute('aria-haspopup','dialog')
  start.addEventListener('click',()=>{
    const d=element(p,'dialog','','s4-dialog')
    d.setAttribute('aria-label','BiegaMy Share')
    const box=element(d,'div','','s4-editor')
    const lewa=element(box,'div'),canvas=element(lewa,'canvas')
    canvas.setAttribute('role','img')
    const panel=element(box,'div')
    const zamknij=element(panel,'button','Zamknij','s4-close')
    zamknij.type='button'
    zamknij.onclick=()=>d.close()
    d.onclose=()=>{d.remove();start.focus()}
    element(panel,'small','BIEGAMY   /   SHARE')
    element(panel,'h2',kategoria)
    const wybor=(n,opcje)=>{
      const s=element(element(panel,'label',n),'select')
      for(const nazwa of opcje)element(s,'option',nazwa)
      return s
    }
    const format=wybor('Format',formaty.map(([n,w,h])=>n+' · '+w+' × '+h))
    const tlo=wybor('Fotografia',['Bieżnia','Poranek','Góry','Zmierzch'])
    tlo.selectedIndex=Object.keys(obrazy).indexOf(scena)
    const dane=element(panel,'fieldset')
    element(dane,'legend','Co pokazać na grafice?')
    const polaWyboru=pola.map(([n,w])=>{
      const l=element(dane,'label')
      const a=element(l,'input')
      a.type='checkbox'
      l.append(n+' · '+w)
      return a
    })
    element(panel,'p','Bez mapy, lokalizacji, nazwiska i danych zdrowotnych. Plik powstaje na tym urządzeniu.','sub')
    const status=element(panel,'output')
    const pobierz=element(panel,'button','Pobierz PNG','glowny')
    pobierz.type='button'
    d.showModal()
    let wersja=0
    const logo=obraz('/media/logo.webp')
    async function odswiez(){
      const nr=++wersja
      pobierz.disabled=true
      canvas.hidden=true
      status.textContent='Przygotowuję podgląd…'
      const [foto,znak]=await Promise.all([obraz('/design3/media/'+Object.values(obrazy)[tlo.selectedIndex]+'.webp'),logo,document.fonts.load('90px Stride').catch(()=>{})])
      if(nr!==wersja||!d.isConnected)return
      const wybrane=daneKarty(pola,polaWyboru.map(e=>e.checked))
      rysuj(canvas,formaty[format.selectedIndex],kategoria,wybrane,foto,znak)
      canvas.setAttribute('aria-label',[kategoria,...wybrane.flat()].join(' · '))
      canvas.hidden=false
      status.textContent=wybrane.length?'Podgląd z zaznaczonymi danymi':'Podgląd bez wyników'
      pobierz.disabled=false
    }
    d.addEventListener('change',odswiez)
    pobierz.onclick=()=>{
      const nr=wersja
      canvas.toBlob(blob=>{
        if(!d.isConnected||nr!==wersja)return
        if(!blob){status.textContent='Nie udało się utworzyć pliku.';return}
        const a=document.createElement('a')
        a.href=URL.createObjectURL(blob)
        a.download='BiegaMy-One-'+canvas.width+'x'+canvas.height+'.png'
        a.click()
        setTimeout(()=>URL.revokeObjectURL(a.href),30000)
      })
    }
    odswiez()
  })
  return start
}
