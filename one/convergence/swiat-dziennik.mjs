// Trzydzieści jeden dni treningów Ani w planie i dzienniku, bez okrążeń z zegarka. Wspólne dla prób rozmowy o treningu i rozmowy o osobie z zespołu.
import {swiat,utc} from './swiat-fit.mjs'

export const id=n=>String(n).padStart(32,'0'),DZIS='2026-12-26'
export const przed=n=>new Date(Date.parse(DZIS+'T12:00:00Z')-n*86400000).toISOString().slice(0,10)
export const odcinek=(rodzaj,metry,powtorzenia=1,tempo=null,tempoDo=null,przerwa=0)=>({rodzaj,metry,powtorzenia,tempo,...(tempoDo?{tempoDo}:{}),przerwa})
const RYTMY=[odcinek('Rozgrzewka',3000),odcinek('Interwał',100,10,240,null,100),odcinek('Schłodzenie',1500)]
const INTERWALY=[odcinek('Rozgrzewka',2000),odcinek('Interwał',1000,5,282,null,400),odcinek('Schłodzenie',1000)]
// Jednostka bez rozgrzewki w planie: jeden odcinek, ale powtarzany. Średnia z całości nadal nie jest tempem powtórzeń.
const SAME_POWTORZENIA=[odcinek('Interwał',1000,8,282,null,200)]
// [ile dni temu, typ, metry w planie, odcinki, metry zrobione, sekundy, odczucie, słowa]
const TYDZIEN=[[1,'Rytmy',6400,RYTMY,6500,2035,'bad','Ciężko od początku.'],[3,'Spokojny bieg',6500,[odcinek('Bieg',6500,1,335,350)],6570,2139,'mid',''],[4,'Interwały',9600,INTERWALY,9520,2849,'great','Równo.'],
  [6,'Długi bieg',14500,null,12930,4255,'mid',''],[8,'Rytmy',6400,RYTMY,6520,2052,null,''],[10,'Spokojny bieg',6500,null,6500,2210,null,''],[11,'Interwały',9400,SAME_POWTORZENIA,9600,2900,null,''],[13,'Długi bieg',14500,null,14600,4810,null,''],
  [15,'Rytmy',6400,RYTMY,6400,2040,null,''],[17,'Spokojny bieg',6500,null,6400,2180,null,''],[20,'Długi bieg',13000,null,13100,4320,null,''],[24,'Spokojny bieg',6500,null,6500,2300,null,''],[31,'Spokojny bieg',6500,null,6500,2340,null,''],[38,'Spokojny bieg',6500,null,6500,2360,null,''],[45,'Spokojny bieg',6500,null,6500,2380,null,'']]
export async function dziennik(t,{odczucia=true}={}){
  const x=await swiat(t,{teraz:Date.parse('2026-10-01T06:00:00Z'),srodowisko:{beta:'Zamknięta Beta'}}),{s}=x
  let wersja=0,planu=0
  for(const [n,typ,metry,odcinki,zrobione,czas,feel,comment] of [...TYDZIEN].reverse()){
    const dzien=przed(n)
    x.czas(Date.parse(dzien+'T06:00:00Z'))
    await s.ok('zlecBieg',{cel:'ania',data:dzien,typ,metry,...(odcinki?{odcinki}:{}),id:null,wersja:planu++},await x.wejdz('piotr','trener'))
    x.czas(Date.parse(dzien+'T10:00:00Z'))
    const ania=await x.wejdz('ania')
    await s.ok('zapiszReczny',{utc:utc(dzien+'T07:00:00Z'),metry:zrobione,czas,wersja:wersja++,potwierdzam:true},ania)
    if(odczucia&&feel){
      const w=(await s.ok('treningi',{},ania)).wpisy[0]
      await s.ok('ocenaTreningu',{dostawca:w.dostawca,id:w.id,feel,comment,wersja:0,dlaTrenera:false},ania)
    }
  }
  x.czas(Date.parse(DZIS+'T09:00:00Z'))
  await s.ok('zlecBieg',{cel:'ania',data:przed(-1),typ:'Długi bieg',metry:14500,opis:'Jedz i pij jak na zawodach.',id:null,wersja:planu++},await x.wejdz('piotr','trener'))
  const ania=await x.wejdz('ania')
  let n=0
  const pyta=async(tekst,sesja=ania,reszta={})=>{x.czas(Date.parse(DZIS+'T09:00:00Z')+ ++n*15000);return s.ok('czeslaw',{tekst,miejsce:'ogolne',...reszta},sesja)}
  return {x,s,ania,pyta,piotr:()=>x.wejdz('piotr','trener')}
}
