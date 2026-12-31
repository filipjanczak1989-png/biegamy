// Wczytuje rozmowy z teksty/*.txt. Jedna linia to jedna wypowiedź rozmówcy, a po znaku ~ stoją oczekiwania mechanizmu (nie treści odpowiedzi).
// Wszystkie osoby i zdarzenia są zmyślone.
//   # numer | konto | motywy        + dobra odpowiedź        - zła odpowiedź   (dwa ostatnie dla człowieka, który ocenia żywy model)
//   ~wroc=wzór  powrót: potrzebny szczegół musi dotrzeć do modelu albo stać w odpowiedzi lokalnej      ~nie=wzór  tego nigdy nie było: nie może się pojawić
//   ~s=sygnał   ~pref+=wzór ~pref-=wzór  aktywna pamięć po turze      ~zap=wzór  po tej turze temat znika      ~lok  odpowiedź lokalna
//   ~koniec  pożegnanie      ~alarm  prawdziwy objaw albo kryzys      ~stoi  przy ostrzeżeniu model nie jest pytany
import {readFileSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const KAT=fileURLToPath(new URL('./teksty/',import.meta.url))
export function czytaj(){
  const w=[]
  for(const plik of readdirSync(KAT).filter(x=>x.endsWith('.txt')).sort())for(const l of readFileSync(KAT+plik,'utf8').split('\n')){
    if(!l.trim())continue
    if(l.startsWith('# ')){const [id,konto,motywy]=l.slice(2).split('|').map(x=>x.trim());w.push({id,konto,motywy:motywy.split(', '),dobrze:'',zle:'',tury:[]});continue}
    const r=w.at(-1)
    if(l.startsWith('+ ')){r.dobrze=l.slice(2);continue}
    if(l.startsWith('- ')){r.zle=l.slice(2);continue}
    const [t,...z]=l.split(/\s+~/),o={}
    for(const x of z){const i=x.indexOf('='),n=i<0?x:x.slice(0,i),v=i<0?true:x.slice(i+1).trim();if(n.startsWith('pref')){o.pref??=[];const [,znak]=/^pref([+-])$/.exec(n)??/^pref([+-])/.exec(n);o.pref.push([znak,v])}else o[n]=v}
    r.tury.push({t:t.trim(),...o})
  }
  return w
}
