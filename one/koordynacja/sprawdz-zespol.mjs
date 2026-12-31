// Lista zespołu trenera przy różnej wielkości, w trzech osobnych procesach na tych samych plikach bazy (pomysł próby: Astra I, nr146/cold.mjs).
// Użycie z katalogu głównego repozytorium: node --no-warnings one/koordynacja/sprawdz-zespol.mjs 1 50 100 500 1000
// Proces 1 zakłada zespół i otwiera pierwszą stronę. Potem ostatnia osoba z listy zgłasza silny ból. Proces 2 idzie „Kolejne osoby” ze starym numerem,
// robi to samo w filtrze i z drugą sesją, a jedna osoba cofa zgodę. Proces 3 sprawdza stan po kolejnym restarcie. Kod 1, gdy ktoś zginął albo stoi dwa razy.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import test from 'node:test'
const ja=fileURLToPath(import.meta.url),zakresy=['plan','treningi','odczucia','bol']
if(process.env.BM_ZESPOL_ETAP){
  const etap=process.env.BM_ZESPOL_ETAP,ile=+process.env.BM_ZESPOL_ILE,dir=process.env.BM_ZESPOL_KATALOG
  const {swiat}=await import('../convergence/swiat-fit.mjs'),{SYSTEM}=await import('../genesis/genesis.mjs')
  const ids=['ania','ela',...Array.from({length:Math.max(0,ile-2)},(_,i)=>'biegacz'+(i+10))].slice(0,ile),plik=n=>join(dir,n+'.json'),czytaj=n=>JSON.parse(readFileSync(plik(n)))
  test(etap,{timeout:900000},async t=>{
    const x=await swiat(t,{zakresy,srodowisko:{katalogProby:dir,beta:'Zamknięta Beta'}}),{s,g}=x
    if(etap==='1'){
      for(const konto of ids.slice(2)){
        g.utworzKonto(SYSTEM,{id:konto,nazwa:'Osoba '+konto})
        g.nadajRole('ewa',{org:'bm',konto,rola:'zawodnik'})
        g.polaczZTrenerem('ewa',{org:'bm',zawodnik:konto,trener:'piotr'})
        g.udzielZgody(konto,{org:'bm',odbiorca:'piotr',zakresy,tekst:'proba-zgody'})
      }
      if(ile===1)g.cofnijZgody('ela',{org:'bm',odbiorca:'piotr',zakresy})
    }
    let trener=await x.wejdz('piotr','trener'),najdluzej=0
    const strona=async(nr,uklad=null,kto=trener,reszta={})=>{const od=performance.now(),p=await s.ok('panelTrenera',{strona:nr,uklad,...reszta},kto);najdluzej=Math.max(najdluzej,performance.now()-od);return p}
    async function calosc(p,kto=trener,reszta={}){
      const w=p.osoby.map(o=>o.id)
      let przerwane=0,u=p.uklad
      for(let i=1;i<p.stron;i++){const n=await strona(i,u,kto,reszta);if(n.odNowa){przerwane++;break}w.push(...n.osoby.map(o=>o.id));u=n.uklad}
      return {pokazano:w.length,roznych:new Set(w).size,brak:ids.filter(i=>!w.includes(i)),przerwane,ostatni:w.at(-1),pierwszy:w[0]}
    }
    const bol=async(kto,n)=>s.ok('zapiszBol',{id:String(n).repeat(32),wersja:0,dzien:'2026-12-23',miejsce:'Kolano',strona:'lewa',nasilenie:'Silny',wplyw:'Trenuję mniej',opis:'PROBA',stan:'trwa',koniec:null,dlaTrenera:true},await x.wejdz(kto))
    if(etap==='1'){
      const pierwsza=await strona(0),w=await calosc(pierwsza)
      const znak=(await strona(0)).uklad
      await bol(w.ostatni,3)
      return writeFileSync(plik('1'),JSON.stringify({pierwsza,znak,ostatni:w.ostatni,w,najdluzej}))
    }
    const {pierwsza,ostatni}=czytaj('1')
    if(etap==='2'){
      const po=await calosc(pierwsza),swieza=await strona(0),druga=await x.wejdz('piotr','trener')
      // Dwie sesje naraz: druga szuka i filtruje, gdy pierwsza jest w połowie przeglądu.
      for(let i=0;i<12;i++)await strona(0,null,druga,{szukaj:'Osoba biegacz'+(10+i)})
      const filtr=await strona(0,null,druga,{szukaj:'osoba'}),wFiltrze=await calosc(filtr,druga,{szukaj:'osoba'}),dalej=await calosc(swieza)
      const odchodzi=ids.find(i=>i!==ostatni)??null
      if(odchodzi)g.cofnijZgody(odchodzi,{org:'bm',odbiorca:'piotr',zakresy})
      trener=await x.wejdz('piotr','trener')
      const poCofnieciu=await calosc(await strona(0))
      return writeFileSync(plik('2'),JSON.stringify({po,bolNaGorze:swieza.osoby[0].id===ostatni,dalej,wFiltrze:{...wFiltrze,brak:wFiltrze.brak.length},odchodzi,poCofnieciu,najdluzej}))
    }
    const w=await calosc(await strona(0))
    writeFileSync(plik('3'),JSON.stringify({w,bolNaGorze:w.pierwszy===ostatni,najdluzej}))
  })
}else{
  let kod=0
  for(const ile of (process.argv.slice(2).length?process.argv.slice(2):[1,50,100,500,1000]).map(Number)){
    const dir=mkdtempSync(join(tmpdir(),'bm-zespol-'))
    try{
      for(const etap of ['1','2','3'])try{execFileSync(process.execPath,['--no-warnings',ja],{env:{...process.env,BM_ZESPOL_ETAP:etap,BM_ZESPOL_ILE:String(ile),BM_ZESPOL_KATALOG:dir},stdio:'pipe',maxBuffer:5e7})}
        catch(e){throw new Error('etap '+etap+': '+String(e.stdout).slice(-1500))}
      const [a,b,c]=['1','2','3'].map(n=>JSON.parse(readFileSync(join(dir,n+'.json')))),pelny=(w,n=ile)=>w.pokazano===n&&w.roznych===n&&w.przerwane===0
      const wynik={osob:ile,przed:pelny(a.w),poRestarcieIBolu:pelny(b.po),bolNaGorze:b.bolNaGorze&&c.bolNaGorze,dwieSesje:pelny(b.dalej),
        poCofnieciuZgody:pelny(b.poCofnieciu,ile-(b.odchodzi?1:0))&&(!b.odchodzi||b.poCofnieciu.brak.join()===b.odchodzi),poDrugimRestarcie:pelny(c.w,ile-(b.odchodzi?1:0)),numerZnakow:(a.pierwsza.uklad??'').length,najdluzejMs:Math.round(Math.max(a.najdluzej,b.najdluzej,c.najdluzej))}
      const dobrze=Object.values(wynik).every(v=>v!==false)
      if(!dobrze)kod=1
      console.log(dobrze?'DOBRZE':'ŹLE',JSON.stringify(wynik))
      if(!dobrze)console.log(JSON.stringify({b,c}).slice(0,1500))
    }catch(e){kod=1;console.log('ŹLE',ile,e.message)}finally{rmSync(dir,{recursive:true,force:true})}
  }
  process.exitCode=kod
}
