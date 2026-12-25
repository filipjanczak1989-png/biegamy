import {randomBytes} from 'node:crypto'
const warunek=x=>{if(!x)throw Object.assign(Error('Arena'),{kod:403})}
// Jednorazowe pokoje hosta. Brak zapisu identyfikatorów i wyników do dziennika.
export function arena(kontekst,zegar=Date.now){
  const pokoje=new Map()
  return (s,q)=>{
    const k=kontekst(s.id),teraz=zegar()
    warunek(k.org&&k.konto&&k.rewizja===s.rewizja&&['trener','wlasciciel','pracownik','zawodnik'].includes(k.rola))
    const instruktor=['trener','wlasciciel'].includes(k.rola)
    for(const [kod,p] of pokoje)if(p.do<=teraz)pokoje.delete(kod)
    let kod=q.kod
    if(q.op==='otworz'){
      warunek(instruktor&&pokoje.size<100&&![...pokoje.values()].some(p=>p.host===k.org))
      const format=q.format??'bieg'
      warunek(['bieg','rower','sztafeta','klub'].includes(format))
      kod=randomBytes(10).toString('hex')
      pokoje.set(kod,{format,host:k.org,org:[k.org],do:teraz+3*3600000,osoby:new Map(),start:null,nr:0})
    }
    const p=pokoje.get(kod)
    warunek(p)
    if(q.op==='studio'&&!p.org.includes(k.org)){
      warunek(instruktor&&!p.start&&p.org.length<2)
      p.org.push(k.org)
    }
    warunek(p.org.includes(k.org))
    if(q.op==='rozgrzewka'){
      warunek(instruktor&&k.org===p.host&&!p.start)
      p.rozgrzewka=true
    }
    if(q.op==='zamknij'||q.op==='start'){
      warunek(instruktor&&k.org===p.host)
      if(q.op==='zamknij'){pokoje.delete(kod);return {zamkniete:true}}
      warunek(!p.start)
      p.start=teraz+5000
    }
    for(const [id,u] of p.osoby){
      try{
        const v=kontekst(id)
        if(v.org!==u.org||v.rewizja!==u.rewizja||v.rola!=='zawodnik'||v.konto!==u.konto)throw Error()
      }catch{p.osoby.delete(id)}
    }
    if(q.op==='awaria'){
      warunek(instruktor&&k.org===p.host)
      const wpis=[...p.osoby].find(([,x])=>x.nr===q.nr&&!x.czas)
      warunek(wpis)
      p.osoby.delete(wpis[0])
    }
    if(q.op==='startuje'){
      warunek(k.rola==='zawodnik'&&q.zgoda===true&&p.osoby.size<60&&!p.start)
      for(const [id,u] of p.osoby)if(u.org===k.org&&u.konto===k.konto)p.osoby.delete(id)
      const sensor=q.sensor===true
      p.osoby.set(s.id,{sensor,org:k.org,konto:k.konto,rewizja:k.rewizja,nr:++p.nr,m:0})
    }
    if(q.op==='wyjdz'){p.osoby.delete(s.id);return {}}
    const u=p.osoby.get(s.id)
    if(q.op==='doping'){
      warunek(u&&(!u.kiedy||teraz-u.kiedy>=5000))
      u.kiedy=teraz
    }
    const kolej=x=>p.format!=='sztafeta'||![...p.osoby.values()].some(y=>y.org===x.org&&y.nr<x.nr&&y.m<800)
    if(q.op==='ruch'){
      warunek(u&&kolej(u))
      const od=u.od??p.start
      warunek(q.m<=(teraz-od)*.018+1)

      warunek(u&&p.start&&teraz>=p.start&&Number.isInteger(q.m)&&q.m>=u.m&&q.m<=800&&q.m<=(teraz-p.start)*.018+1)
      u.m=q.m
      u.ostatni=teraz
      if(u.m===800&&u.czas===undefined){
        u.czas=teraz-p.start
        if(p.format==='sztafeta'){
          const nastepny=[...p.osoby.values()].find(x=>x.org===u.org&&x.nr>u.nr)
          if(nastepny)nastepny.od=teraz
        }
      }
    }
    const tor=[...p.osoby.values()].map(({org,nr,m,czas,kiedy,ostatni,sensor})=>({sensor,doping:!!kiedy&&teraz-kiedy<5000,brak:!!p.start&&!czas&&teraz-(ostatni??p.start)>20000,studio:p.org.indexOf(org)+1,nr,m,czas})).sort((a,b)=>b.m-a.m||a.czas-b.czas||a.nr-b.nr)
    return {kod,format:p.format,rozgrzewka:!!p.rozgrzewka&&!p.start,czeka:u&&!kolej(u),metry:u?.m,sensor:u?.sensor,host:instruktor&&k.org===p.host,moj:u?.nr,za:p.start===null?null:Math.max(0,p.start-teraz),tor,
      studia:p.org.map((_,i)=>tor.filter(r=>r.studio===i+1).reduce((a,r)=>a+r.m,0))}
  }
}
