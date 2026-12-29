// Port integratora. Zachowaj pomiar przed projekcją do pełnych metrów i sekund.
// Nie zastępuje źródła oficjalnego, dystansu nominalnego ani ręcznej korekty.
import {przebieg,miary} from '../przebieg.mjs'
import {dowod} from './sport.mjs'

function jednostki(n,skala){
  const x=n*skala
  // Odejmowanie znaczników czasu Unix daje mały błąd binarny.
  if(!Number.isFinite(x)||Math.abs(x-Math.round(x))>0.0001)
    throw new RangeError('Pomiar wymaga dokładniejszej jednostki.')
  return Math.round(x)
}

export function pomiarPliku(plik,nr,{zakres,idSesji,id,dzien,potwierdzono=false}){
  const p=przebieg(plik,nr),c=plik.surowe.czesci[nr],m=miary(p)
  if(!['FIT','GPX','TCX'].includes(p.format)||p.dyscyplina!=='bieg')throw new RangeError('Wybierz część biegową.')
  const slady=p.dystans==='ślad GPS'
  const metry=c.metry??m.metry
  const w={zakres,idSesji,id,dzien,potwierdzono,zrodlo:p.format.toLowerCase(),fragment:'calosc',
    calkowiteCs:jednostki(c.do-c.od,100),precyzja:{calkowiteCs:1}}
  if(p.utc!=null)w.utc=jednostki(p.utc,1)
  if(metry!=null){
    if(c.metry==null&&slady){
      w.metoda='gps'
      w.zmierzoneMm=Math.round(metry)*1000
      w.precyzja.zmierzoneMm=1000
    }else{
      w.zmierzoneMm=jednostki(metry,1000)
      w.precyzja.zmierzoneMm=p.format==='FIT'?10:1
    }
  }
  // Czas stopera i czas ruchu wyliczony z próbek mają różne znaczenie.
  if(m.ruch!=null){
    w.ruchCs=jednostki(m.ruch,100)
    w.precyzja.ruchCs=p.format==='FIT'?100:1
  }
  return dowod(w)
}
