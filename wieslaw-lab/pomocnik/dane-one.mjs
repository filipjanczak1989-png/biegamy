// Zbiera w One paczkę danych dla pomocnika. Czyta wyłącznie poleceniami One i sesją pytającego (wykonaj), więc obowiązują te same bramki co na ekranie.
// Niczego nie liczy i niczego nie zapisuje. Dane zdrowotne, posiłki, tętno, oceny, notatki, trasy i wiadomości nie trafiają do paczki.
import {createHash} from 'node:crypto'
export const ZAKRES=Object.freeze({tygodniWstecz:5,tygodniNaprzod:2,treningow:1500,swiezoscMs:600000})
const przesun=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*864e5).toISOString().slice(0,10)
const poniedzialek=d=>przesun(d,-((new Date(d+'T12:00:00Z').getUTCDay()+6)%7))
const METRY={'5 km':5000,'10 km':10000,'półmaraton':21097,'maraton':42195}
const trening=({id,dostawca,dzien,utc,metry,czas,ruch,grupa,rodzaj,rewizja})=>({id,dostawca,dzien,utc,metry,czas,ruch,grupa,rodzaj,rewizja})
// Powtórzenia z planu trenera jako tekst, bez liczenia: „5 × 1000 m”.
const odcinki=j=>(j.odcinki??[]).filter(o=>o.rodzaj==='Interwał'&&o.metry>0).map(o=>(o.powtorzenia??1)+' × '+o.metry+' m').join(', ')
const jednostka=j=>({id:j.id,data:j.data,typ:j.typ,metry:j.metry??j.cel?.metry??null,minuty:j.minuty??null,sekundy:j.cel?.sekundy??null,opis:[odcinki(j),j.opis].filter(Boolean).join('. ')||null,stan:j.stan,autor:j.autor??null,wykonanie:j.wykonanie?{metry:j.wykonanie.metry,sekundy:j.wykonanie.sekundy}:null})
export function zbieraczDanych({wykonaj,zegar=Date.now,zakres=ZAKRES}){
  const dawne=new Map()
  const wez=async(u,typ,q)=>{const r=await wykonaj(u,typ,q);if(r?.s!==200)throw Error('One nie wydało: '+typ);return r.j}
  // Najnowsza strona dziennika i bieżące tygodnie planu są czytane przy każdej turze. Starsze wpisy najwyżej co 10 minut albo gdy zmieni się pierwsza strona.
  async function zbierz(u,klucz){
    const [t1,biezacy]=await Promise.all([wez(u,'treningi',{}),wez(u,'tydzienPlanu',{})]),pon=poniedzialek(biezacy.dzis)
    const tygodnie=await Promise.all([-1,...Array.from({length:zakres.tygodniNaprzod},(_,i)=>i+1)].map(n=>wez(u,'tydzienPlanu',{od:przesun(pon,n*7)})))
    const znak=JSON.stringify([biezacy.dzis,t1.ile,t1.wpisy.map(w=>[w.id,w.rewizja,w.metry,w.czas,w.rodzaj])]),s=dawne.get(klucz)
    let d=s&&s.znak===znak&&zegar()-s.kiedy<zakres.swiezoscMs&&zegar()>=s.kiedy?s:null
    if(!d){
      const wpisy=[...t1.wpisy];let dalej=t1.dalej
      while(Number.isInteger(dalej)&&wpisy.length<zakres.treningow){const x=await wez(u,'treningi',{od:dalej});if(!x.wpisy.length)break;wpisy.push(...x.wpisy);dalej=x.dalej}
      const stare=await Promise.all(Array.from({length:zakres.tygodniWstecz-1},(_,i)=>wez(u,'tydzienPlanu',{od:przesun(pon,-7*(i+2))})))
      const [starty,analiza]=await Promise.all([wykonaj(u,'mojeStarty',{}),wykonaj(u,'analiza',{})])
      d={znak,kiedy:zegar(),wpisy:wpisy.map(trening),wszystkie:!Number.isInteger(dalej),plan:stare.flatMap(x=>x.jednostki.map(jednostka)),
        starty:starty?.s===200?(starty.j.starty??[]).map(x=>({nazwa:x.nazwa,data:x.dzien,metry:x.metry,czas:Number.isFinite(x.wynik)?x.wynik:x.wynik?.czas??null})):[],
        rekordy:analiza?.s===200?(analiza.j.rekordy??[]).flatMap(r=>{const w=[...(r.wyniki??[])].filter(x=>x.czas>0).sort((a,b)=>a.czas-b.czas)[0];return w?[{dystans:r.dystans,metry:METRY[r.dystans]??null,czas:w.czas,data:w.dzien}]:[]}):[]}
      dawne.set(klucz,d);while(dawne.size>200)dawne.delete(dawne.keys().next().value)
    }
    const plan=[...new Map([...d.plan,...[biezacy,...tygodnie].flatMap(x=>x.jednostki.map(jednostka))].map(j=>[j.id,j])).values()]
    const tresc={dzis:biezacy.dzis,treningi:d.wpisy,plan,starty:d.starty,rekordy:d.rekordy}
    return {...tresc,wszystkie:d.wszystkie,dziennikOd:d.wpisy.reduce((a,w)=>w.dzien<a?w.dzien:a,'9999-12-31'),pobrano:zegar(),odcisk:createHash('sha256').update(JSON.stringify(tresc)).digest('hex')}
  }
  return {zbierz,zapomnij:k=>dawne.delete(k)}
}
