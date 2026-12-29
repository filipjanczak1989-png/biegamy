// Historia z BiegaMy.run na stronie „Moje konto”. Tylko do czytania i tylko dla tej osoby. Treść trafia do DOM wyłącznie jako tekst.
const km=m=>m?(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:2})+' km':''
const dwie=n=>String(n).padStart(2,'0'),zegar=t=>t?Math.floor(t/3600)+':'+dwie(Math.floor(t/60)%60)+':'+dwie(t%60):''
const slowami=x=>x?x[0].toUpperCase()+x.slice(1).replaceAll('_',' '):''
const POWODY={duplikat:'Powtórzenie innego wpisu, dlatego nie liczy się drugi raz.','juz-w-one':'Ten trening masz już w dzienniku One z innego źródła.','bez-czasu':'Bez czasu, dlatego nie ma go w dzienniku One.','czas-watpliwy':'Czas i dystans się nie zgadzają, dlatego nie ma go w dzienniku One.',
  pytanie:'Czeka na Twoją odpowiedź, czy to nie powtórzenie biegu, który masz już w One.',przyszlosc:'Data z przyszłości, dlatego nie ma go w dzienniku One.','ze-stravy':'Ze Stravy, dlatego jest tylko tutaj.'}
const POWODY_PLANU={'bez-miary':'Bez dystansu i czasu, dlatego nie ma go w kalendarzu One.','nieznana-nazwa':'Rodzaju, którego One nie zna, nie ma w kalendarzu One.','zajety-dzien':'Tego dnia w kalendarzu One stoi już co innego.'}
const AUTORZY={trener:'Plan od trenera','własny':'Twój plan',generator:'Plan z generatora'},DNI=['','Poniedziałek','Wtorek','Środa','Czwartek','Piątek','Sobota','Niedziela']
const dzienPlanu=d=>[d.data??DNI[d.dzien],d.tytul,d.typ,km(d.metry),d.minuty&&d.minuty+' min',d.tempo&&d.tempo+' min/km',d.opis].filter(Boolean).join(' · ')
const kto=od=>od==='ja'?'Ty':od==='trener'?'Trener':od
// Nagranie i zdjęcie zostały w BiegaMy.run. Mówimy, co tu było, zamiast pokazywać znaczniki strony albo pusty wpis.
const plik=w=>({'głosowa':'Wiadomość głosowa'+(w.sekundy?' · '+w.sekundy+' s':'')+'. Nagranie zostało w BiegaMy.run.','zdjęcie':(w.plikow>1?'Zdjęcia: '+w.plikow+'. Zostały':'Zdjęcie. Zostało')+' w BiegaMy.run.',GIF:'GIF z BiegaMy.run.','cofnięta':'Wiadomość cofnięta.'})[w.rodzaj]
const rozmowa=w=>[[w.kiedy,kto(w.od)+(w.z&&w.od==='ja'?' do '+w.z:'')],[w.tresc,plik(w)]]
// Każdy rodzaj to pierwsza linia i kolejne pod nią. Puste pola znikają. Notatki przy treningu ma tylko historia wczytana, zanim One pytał o zgodę.
const zdania={
  trening:w=>[[w.dzien,w.typ,km(w.metry),zegar(w.czas)||w.zapisanyCzas,w.urzadzenie],[w.komentarz&&'Twój komentarz: '+w.komentarz,w.trener&&'Trener: '+w.trener,w.brawa&&'Brawa: '+w.brawa,POWODY[w.powod]]],
  plan:w=>[[w.dzien,w.typ,km(w.metry),w.minuty&&w.minuty+' min',w.tempo&&w.tempo+' min/km',w.tetno&&'tętno '+w.tetno],[w.opis,w.rozpiska,w.notatki,AUTORZY[w.autor],POWODY_PLANU[w.powod]]],
  wynik:w=>[[w.dzien,w.nazwa,km(w.metry),zegar(w.oficjalny??w.czas)],[w.miejsce,w.oficjalny&&'Czas potwierdzony przez organizatora']],
  start:w=>[[w.dzien,w.nazwa,km(w.przebiegnieto??w.metry),zegar(w.czas)],[w.numer&&'Numer startowy '+w.numer]],
  zapis:w=>[[w.dzien,w.nazwa,km(w.metry)],[]],
  cel:w=>[[w.data??'Bez daty',w.nazwa,w.miejsce],[]],
  rekord:w=>[[w.dystans,w.wynik,w.rok],[]],
  akcja:w=>[[w.dzien,w.nazwa,km(w.metry)],[w.start&&'Biegłeś lub biegłaś w tej akcji',w.stawka&&'Deklaracja '+(w.stawka/100).toLocaleString('pl-PL',{minimumFractionDigits:2})+' zł za kilometr']],
  odznaka:w=>[[w.dzien,slowami(w.odznaka)],[]],
  wiadomosc:rozmowa,rozmowa,komentarz:rozmowa,
  pojedynek:w=>[[w.dzien,'Pojedynek z: '+w.z,w.do&&'do '+w.do],[]],
  cykl:w=>[[w.od,w.do&&'do '+w.do,w.rodzaj,w.cel,w.tygodni&&'tygodni: '+w.tygodni],(w.dni??[]).map(dzienPlanu)],
  szablon:w=>[[w.nazwa,w.typ,km(w.metry)],[w.opis,...(w.dni??[]).map(dzienPlanu)]]
}
export function zdanie(rodzaj,w,kiedy=String){
  const [glowne,reszta]=(zdania[rodzaj]??(x=>[[x.dzien],[]]))(w)
  return {glowne:glowne.filter(Boolean).map(x=>typeof x==='number'&&x>1e11?kiedy(x):String(x)).join(' · '),reszta:reszta.filter(Boolean).map(String)}
}
export function pytanie(s,{one,el,przycisk}){
  el(s,'h3','Jedno pytanie, zanim zobaczysz swoje treningi')
  el(s,'p','W BiegaMy.run masz trenera. Czy w One ma widzieć Twój plan i treningi, także te sprzed przejścia?')
  const a=el(s,'div','','akcje'),odpowiedz=trener=>one('dawne',{typ:'decyzja',trener})
  przycisk(a,'Tak, trener widzi',async()=>{await odpowiedz(true);return 'Gotowe. Trener widzi plan i treningi, a Twoje dawne biegi są w dzienniku.'})
  przycisk(a,'Nie, tylko ja',async()=>{await odpowiedz(false);return 'Gotowe. Dawne biegi są w Twoim dzienniku, trener ich nie widzi.'},'drugi')
  el(s,'p','Tętna, odczuć, żywienia i wizyt to nie dotyczy. Zdanie zmienisz w zakładce Zgody.','cichy')
}
// Zapisy, które mogą być jednym treningiem. Osoba zaznacza te, które są osobnymi treningami, a przycisk mówi, co z tego wyniknie.
const zapis=z=>[z.skad,z.ukryty&&'schowany w dzienniku',z.godzina?new Date(z.godzina).toLocaleTimeString('pl-PL',{hour:'2-digit',minute:'2-digit'}):'godziny nie znamy',km(z.metry),zegar(z.czas)].filter(Boolean).join(' · ')
const zdanieWyboru=(l,schowany)=>!l.length?schowany?'Zapisz: tego treningu nie liczę':'Zaznacz choć jeden trening':l.length===1?'Zapisz: jeden trening, '+km(l[0].metry):'Zapisz: osobne treningi: '+l.length+', razem '+km(l.reduce((a,z)=>a+z.metry,0))
export async function doSprawdzenia(s,{one,el,przycisk}){
  const w=await one('dawne',{typ:'pytania'}),odpowiedz=odpowiedzi=>one('dawne',{typ:'powtorzenia',odpowiedzi,wersja:w.wersja}),pewne=w.lista.filter(p=>p.podpowiedz)
  const pytanie=(miejsce,p,gotowe)=>{
    const f=el(miejsce,'fieldset')
    el(f,'legend',p.dzien)
    const wybrane=()=>p.zapisy.filter((z,i)=>pola[i].checked),pola=p.zapisy.map(z=>{
      const x=el(el(f,'label',zapis(z)),'input')
      x.type='checkbox'
      x.checked=gotowe?z.liczy:z.stoi?!z.ukryty:!!p.podpowiedz?.includes(z.klucz)
      x.disabled=!!z.stoi
      x.onchange=()=>odswiez()
      return x
    })
    if(p.zapisy.some(z=>z.stoi))el(f,'p','O biegu połączonym z planem decyduje jego przypisanie do planu.','cichy')
    const b=przycisk(f,'',async()=>{
      const l=wybrane()
      await odpowiedz([{nr:p.nr,licza:l.map(z=>z.klucz)}])
      return l.length>1?'Zapisano: to osobne treningi.':l.length?'Zapisano: to jeden trening.':'Zapisano: ten trening się nie liczy.'
    },gotowe?'drugi':undefined)
    const schowany=p.zapisy.some(z=>z.ukryty),bylo=gotowe&&wybrane().map(z=>z.klucz).join()
    const odswiez=()=>{const l=wybrane(),bezZmian=gotowe&&l.map(z=>z.klucz).join()===bylo;b.textContent=bezZmian?'Tak zostało zapisane':zdanieWyboru(l,schowany);b.disabled=bezZmian||!l.length&&!schowany}
    odswiez()
  }
  if(w.razem){
    el(s,'h3','Czy to ten sam trening? ('+w.razem+')')
    el(s,'p','Te zapisy mogą być jednym treningiem, a mogą być dwoma. Wiesz to tylko Ty. Zaznacz te, które są osobnymi treningami. Pozostałe przestaną się liczyć, a odpowiedź możesz potem zmienić.')
    if(pewne.length>1)przycisk(s,'Wszystkie wpisy ręczne, które wyglądają jak kopia zegarka, to powtórzenia ('+pewne.length+')',async()=>{
      await odpowiedz(pewne.map(p=>({nr:p.nr,licza:p.podpowiedz})))
      return 'Zapisano. Zostały treningi z zegarka.'
    },'drugi')
    for(const p of w.lista)pytanie(s,p,false)
    if(w.razem>w.lista.length)el(s,'p','Kolejne pokażemy, gdy odpowiesz na te.','cichy')
  }
  if(w.odpowiedzi.length){
    const d=el(s,'details')
    el(d,'summary','Twoje odpowiedzi o powtórzonych treningach ('+w.odpowiedzi.length+')')
    el(d,'p','Pomyłka? Zmień zaznaczenie i zapisz. Dziennik od razu się do niego dostosuje.','cichy')
    for(const p of w.odpowiedzi)pytanie(d,p,true)
  }
}
let rodzaj=null,stron=1
export async function historia(s,stan,{one,el,przycisk,wybor,kiedy}){
  el(s,'h2','Historia BiegaMy.run')
  el(s,'p','Wszystko, co przeszło z Twojego konta w BiegaMy.run. Widzisz to tylko Ty. Biegi z czasem są też w dzienniku One i liczą się dalej.')
  el(s,'p','Tętno, samopoczucie, notatki po treningach z odpowiedziami trenera i posiłki to dane o zdrowiu. Zostały w BiegaMy.run.','cichy')
  if(stan.czeka)pytanie(s,{one,el,przycisk})
  if(stan.pytan||stan.odpowiedzi)await doSprawdzenia(s,{one,el,przycisk})
  if(stan.zegarek)el(s,'p','W BiegaMy.run masz połączony zegarek. W One połącz go jeszcze raz w zakładce Zegarek. Treningi, które już tu są, nie powtórzą się.','cichy')
  if(!stan.rodzaje.length){el(s,'p','Nie masz tu żadnych wpisów.');return}
  if(!stan.rodzaje.some(r=>r.id===rodzaj)){rodzaj=stan.rodzaje[0].id;stron=1}
  const lista=wybor(s,'Pokaż',stan.rodzaje.map(r=>[r.id,r.nazwa+' ('+r.ile+')']))
  lista.value=rodzaj
  const miejsce=el(s,'div')
  async function pokaz(){
    const nr=rodzaj,ul=document.createElement('ul')
    let od=0
    for(let i=0;i<stron&&od!==null;i++){
      const w=await one('dawne',{typ:'lista',rodzaj:nr,od})
      for(const x of w.lista){
        const {glowne,reszta}=zdanie(nr,x,kiedy),li=el(ul,'li',glowne+' ')
        if(x.wDzienniku)el(li,'span','w dzienniku','znak tak')
        for(const t of reszta)el(li,'p',t,'cichy')
      }
      od=w.dalej
    }
    if(nr!==rodzaj)return
    miejsce.replaceChildren(ul)
    if(od!==null)przycisk(miejsce,'Pokaż starsze',async()=>{stron++},'drugi')
  }
  lista.onchange=()=>{rodzaj=lista.value;stron=1;pokaz().catch(e=>{miejsce.replaceChildren();el(miejsce,'p',e.message)})}
  await pokaz()
}
