// Dane do niezależnego wzorca: surowe próbki sprzed zapisu do FIT oraz liczby policzone przez silnik z pliku FIT. Uruchomienie: node egzamin/biegi-dane.mjs <ile> <plik.json>
import {writeFileSync} from 'node:fs'
import {doFit,los} from '../../swiat-przebieg.mjs'
import {czytajPrzebieg,przebieg} from '../../przebieg.mjs'
import {PRZYKLADY,zbuduj,dziennikProbny} from '../przyklady-biegu.mjs'
import {calaAnaliza} from '../calosc-biegu.mjs'
const DNI=['2026-10-03','2027-01-01','2026-12-31','2028-02-29','2027-02-28','2027-03-28','2026-10-25','2027-03-31','2026-07-31','2027-05-01']
export function przypadek(nr,x=null){
  const r=los(1000+nr),wyb=(...l)=>l[Math.floor(r()*l.length)],dzien=x?'2026-10-03':wyb(...DNI),g=x?7:wyb(0,5,7,12,18,22,23)
  let kroki=x?.kroki,opcje={...(x?.opcje??{})}
  const utc=Date.parse(dzien+'T'+String(g).padStart(2,'0')+':'+String(x?0:Math.floor(r()*60)).padStart(2,'0')+':00Z')
  if(!x){
    const rodzaj=wyb('ciagly','ciagly','postoje','seria','zmienny'),b=290+Math.round(r()*130)
    kroki=rodzaj==='ciagly'?[{m:1600+Math.round(r()*16000),tempo:b,tempoDo:b+Math.round((r()-.5)*60)}]:rodzaj==='postoje'?Array.from({length:3+Math.floor(r()*4)},(_,i)=>[{m:600+Math.round(r()*3000),tempo:b},wyb({postoj:5+Math.round(r()*90)},{stop:15+Math.round(r()*200),lap:false})]).flat():rodzaj==='zmienny'?Array.from({length:3+Math.floor(r()*6)},()=>({m:500+Math.round(r()*2500),tempo:b+Math.round((r()-.5)*90)})):
      [{m:1500+Math.round(r()*1500),tempo:b+40,praca:false},...Array.from({length:3+Math.floor(r()*8)},(_,i,l)=>[{m:wyb(400,600,1000),tempo:b-40+Math.round(r()*12),praca:true},{s:60+Math.round(r()*90),tempo:b+90,praca:false}]).flat(),{m:1000,tempo:b+40,praca:false}]
    // Od numeru 5000: treningi z częścią główną i biegi z jednym słabszym miejscem. Wcześniejsze numery zostają takie, jakie były.
    if(nr>=5000)kroki=nr%2?[{m:1500+Math.round(r()*2000),tempo:b+50+Math.round(r()*40)},{m:2500+Math.round(r()*6000),tempo:b-20,tempoDo:b-20+Math.round((r()-.5)*16)},{m:1300+Math.round(r()*2000),tempo:b+55+Math.round(r()*40)}]:[{m:3000+Math.round(r()*4000),tempo:b},{m:700+Math.round(r()*1800),tempo:b+20+Math.round(r()*60)},...(r()<.5?[{postoj:12+Math.round(r()*120)}]:[]),{m:3000+Math.round(r()*4000),tempo:b+Math.round((r()-.5)*6)}]
    opcje={ziarno:nr,tetno:r()>.15,kadencja:r()>.15,wysokosc:r()>.15,gps:r()>.1,profil:(a=>d=>200+a*Math.sin(d/700))(r()*30)}
  }
  const s=zbuduj(kroki,{...opcje,utc})
  // Zegarek nie zapisuje co sekundę, a czujnik miewa dziury.
  if(!x){const co=wyb(1,1,1,2,4);if(co>1)s.probki=s.probki.filter((q,i)=>i===0||i===s.probki.length-1||s.stopy.flat().includes(q.t)||i%co===0||r()<.1);if(r()<.2){const a=Math.floor(r()*s.probki.length*.6);for(const q of s.probki.slice(a,a+Math.floor(s.probki.length*.1)))delete q.tetno}}
  const p=przebieg(czytajPrzebieg(doFit(s),'w.fit'),0),wpis={dostawca:'fit',id:'w'+nr,wersja:1,utc,dzien,grupa:'bieg',metry:Math.round(p.metry),czas:Math.round(p.czas),ruch:Math.round(p.czas-p.przerwy.reduce((n,y)=>n+y.do-y.od,0)),rodzaj:x?.rodzaj??null}
  const dz=new Date(Date.parse(dzien)-864e5).toISOString().slice(0,10),dziennik=[...dziennikProbny({ziarno:nr+3,do:dz}),wpis],a=calaAnaliza({wpis,przebieg:p,dziennik})
  return {nr:x?.id??nr,wejscie:{rodzajTla:(c=>c.rodzaj&&c.pewnosc!=='niepewne'?c.rodzaj:null)(a.raport.charakter),utc,dzien,probki:s.probki,lapy:s.lapy,stopy:s.stopy,wpis,dziennik:dziennik.map(({dostawca,id,utc,dzien,grupa,metry,czas,ruch,rodzaj})=>({dostawca,id,utc,dzien,grupa,metry,czas,ruch,rodzaj}))},
    silnik:Object.fromEntries([...a.raport.fakty,...a.historia.fakty].map(f=>[f.id,f.wartosc])),zapisy:Object.fromEntries([...a.raport.fakty,...a.historia.fakty].map(f=>[f.id,[f.zapis,f.jednostka]]))}
}
if(process.argv[1]?.endsWith('biegi-dane.mjs')){const n=+process.argv[2],l=[...PRZYKLADY.filter(x=>!x.usterka&&x.id!=='24-zla-kadencja').map((x,i)=>przypadek(i,x)),...Array.from({length:n},(_,i)=>przypadek(i)),...Array.from({length:Math.ceil(n/2)},(_,i)=>przypadek(5000+i))];writeFileSync(process.argv[3],l.map(x=>JSON.stringify(x)).join('\n'))}
