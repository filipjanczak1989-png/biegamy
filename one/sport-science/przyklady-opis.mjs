// Zestawienie tego, co włożono do zmyślonego biegu, z tym, co policzył silnik. Używa go demonstrator i PRZYKLADY-ANALIZ.md.
import {zapisz,zegar} from './fakty-biegu.mjs'
export function porownajZPrawda(x,a){
  const q=x.prawda,w=[],v=i=>[...a.raport.fakty,...(a.plan?.fakty??[])].find(f=>f.id===i)?.wartosc??null,z=(y,j)=>y===null||y===undefined?'brak':zapisz(y,j)
  const L=(co,o,p,tol,j)=>w.push({co,oczekiwane:z(o,j),policzone:z(p,j),zgodne:p!==null&&Math.abs(p-o)<=tol}),T=(co,o,p)=>w.push({co,oczekiwane:String(o),policzone:String(p),zgodne:o===p})
  if(q.metry)L('dystans',q.metry,v('dystans'),q.metry*.004,'m')
  if(q.postoje){const s=q.postoje.reduce((n,y)=>n+y,0);w.push({co:'postoje',oczekiwane:zegar(s),policzone:zegar(v('postoje')??0),zgodne:Math.abs((v('postoje')??0)-s)<=4*Math.max(1,q.postoje.length)})}
  if(q.charakter!==undefined)T('rodzaj biegu',q.charakter??'nieokreślony',a.raport.charakter.rodzaj??'nieokreślony')
  if(q.polowy)T('połowy',q.polowy,a.raport.tempo.polowy?.rodzaj??'brak')
  if(q.roznica)L('druga połowa wobec pierwszej',q.roznica,v('roznica-polowy'),3,'s/km')
  if(q.zwolnienie)T('zwolnienie od kilometra',q.zwolnienie,v('zwolnienie-nr'))
  if(q.powtorzen)T('powtórzenia',q.powtorzen,v('powtorzenia-ile'))
  if(q.tempo)L('tempo powtórzeń',q.tempo,v('powt-tempo'),2,'s/km')
  if(q.przerwa)L('przerwa',q.przerwa,v('przerwa'),3,'s')
  if(q.seria===false)T('seria powtórzeń','nie ma',a.raport.powtorzenia?'jest':'nie ma')
  if(q.brakuje)T('zabrakło powtórzeń',q.brakuje,v('plan-brakuje'))
  if(q.wTempie)T('powtórzenia w zadanym tempie',q.wTempie,v('plan-w-tempie'))
  if(q.dlugaPo)T('dłuższa przerwa po powtórzeniu',q.dlugaPo,a.raport.powtorzenia?.przedluzonaPrzerwa?.po??'brak')
  if(q.porownywalne===false)T('porównanie tempa powtórzeń','odmowa, różne długości',a.raport.powtorzenia?.porownywalne===false?'odmowa, różne długości':'porównano')
  if(q.najwolniejszy)T('najwolniejszy kilometr',q.najwolniejszy,a.raport.tempo.najwolniejszy?.nr??'brak')
  if(q.tetno===false)T('tętno','brak pomiaru',v('tetno-srednie')===null?'brak pomiaru':'policzone')
  if(q.kadencja===false)T('kadencja','brak wiarygodnego pomiaru',v('kadencja')===null?'brak wiarygodnego pomiaru':'policzona')
  if(q.slad===false)T('odnośniki do mapy','brak',a.raport.momenty.some(m=>m.dzialania.mapa)?'są':'brak')
  if(q.sporny)T('dystans','do wyjaśnienia',a.raport.jakosc.dystans)
  if(q.powrot)L('powrót wobec drogi tam',q.powrot,v('roznica-nawrot')??v('roznica-powrot'),3,'s/km')
  return w
}
