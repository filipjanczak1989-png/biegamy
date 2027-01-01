// Jedna droga dla osoby, która chce po prostu otworzyć BiegaMy: co jest zainstalowane, co nominowane, czy działa, gdzie są dane i jaka jest ostatnia kopia.
// Kopie dotyczą wyłącznie danych przykładowych kandydata, leżą obok nich na tym komputerze i nigdzie nie wychodzą.
import {cpSync,existsSync,mkdirSync,readdirSync,readFileSync,renameSync,rmSync,statSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {join} from 'node:path'

const NAZWA=/^\d{8}-\d{6}$/,ILE=10
const pliki=dir=>readdirSync(dir,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>join(f.parentPath,f.name).slice(dir.length+1)).sort()
const suma=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
const wymagaj=(ok,powod)=>{if(!ok)throw Object.assign(Error(powod),{code:'KOPIA'})}
const starsza=(a,b)=>{const [x,y]=[a,b].map(v=>v.split('.').map(Number));for(let i=0;i<3;i++)if((x[i]??0)!==(y[i]??0))return (x[i]??0)<(y[i]??0);return false}

// dom: katalog danych jednego wydania. Kopia liczy się dopiero z plikiem kopia.json, który powstaje na końcu, po sprawdzeniu baz.
export function daneWydania(dom,{teraz=Date.now}={}){
  const studio=join(dom,'studio'),katalog=join(dom,'kopie')
  const ostatnia=()=>!existsSync(katalog)?null:readdirSync(katalog).filter(n=>NAZWA.test(n)&&existsSync(join(katalog,n,'kopia.json'))).sort().at(-1)??null
  const opis=n=>n&&JSON.parse(readFileSync(join(katalog,n,'kopia.json'),'utf8'))
  const zmiana=()=>existsSync(studio)?Math.max(...pliki(studio).map(f=>statSync(join(studio,f)).mtimeMs)):null
  function sprawdz(n){
    const o=opis(n),dir=join(katalog,n,'studio')
    wymagaj(JSON.stringify(pliki(dir))===JSON.stringify(Object.keys(o.pliki).sort())&&Object.entries(o.pliki).every(([f,s])=>suma(join(dir,f))===s),'Kopia nie zgadza się z zapisem sprzed jej zamknięcia.')
    return o
  }
  function kopia(){
    wymagaj(existsSync(join(studio,'stan.json')),'Nie ma jeszcze danych do skopiowania.')
    const n=new Date(teraz()).toISOString().replace(/[-:]/g,'').replace('T','-').slice(0,15),cel=join(katalog,n),dir=join(cel,'studio')
    wymagaj(!existsSync(cel),'Kopia z tej chwili już jest.')
    mkdirSync(cel,{recursive:true})
    cpSync(studio,dir,{recursive:true,errorOnExist:true,force:false})
    for(const f of pliki(dir).filter(f=>f.endsWith('.sqlite'))){
      const db=new DatabaseSync(join(dir,f))
      try{wymagaj(Object.values(db.prepare('PRAGMA integrity_check').get())[0]==='ok','Baza w kopii jest uszkodzona.')}finally{db.close()}
    }
    writeFileSync(join(cel,'kopia.json'),JSON.stringify({czas:teraz(),pliki:Object.fromEntries(pliki(dir).map(f=>[f,suma(join(dir,f))]))}),{flag:'wx'})
    for(const s of readdirSync(katalog).filter(x=>NAZWA.test(x)).sort().slice(0,-ILE))rmSync(join(katalog,s),{recursive:true})
    return n
  }
  // Obecne dane nie znikają: zostają obok pod nazwą z datą.
  function przywroc(){
    const n=ostatnia();wymagaj(n,'Nie ma jeszcze żadnej kopii.');sprawdz(n)
    const nowe=join(dom,'studio-z-kopii'),stare=join(dom,'studio-przed-'+new Date(teraz()).toISOString().replace(/[-:.]/g,'').replace('T','-').slice(0,18))
    if(existsSync(nowe))rmSync(nowe,{recursive:true})
    cpSync(join(katalog,n,'studio'),nowe,{recursive:true})
    renameSync(studio,stare);renameSync(nowe,studio)
    return n
  }
  // Przed startem: kopia, jeśli od ostatniej coś się zmieniło.
  const gdyTrzeba=()=>{const o=opis(ostatnia());return existsSync(join(studio,'stan.json'))&&(!o||zmiana()>o.czas)?kopia():null}
  return {kopia,przywroc,gdyTrzeba,stan:()=>({zmiana:zmiana(),kopia:opis(ostatnia())?.czas??null})}
}

// Wszystko, co widać na karcie, bez adresów, ścieżek i nazw modułów.
export function stanProsty({info,gotowy,dziala,wersjaDziala,dane}){
  const po=sha=>info?.lista.find(w=>w.sha===sha),kand=po(info?.kandydat)??null,biez=po(info?.sha)??null,dopuszczone=info?.lista.find(w=>w.stan==='dopuszczone')??null
  return {nominowana:kand?.wersja??null,zainstalowana:kand&&gotowy?kand.wersja:null,dopuszczona:dopuszczone?.wersja??null,dziala:!!dziala,wersjaDziala:dziala?po(wersjaDziala)?.wersja??null:null,laboratorium:true,dane,
    // Do 1.4.6 włącznie Wiesław był włączony od razu. Kto wraca do starszej wersji, ma o tym wiedzieć przed kliknięciem.
    wczesniej:biez&&biez.sha!==kand?.sha?{wersja:biez.wersja,stan:biez.stan,wieslaw:starsza(biez.wersja,'1.4.7')}:null}
}
