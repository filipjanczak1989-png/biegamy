// Składa rozmowę w jeden plik gotowe/wiechu.mjs, bo serwer i bramka Wicedyrektora podają tylko stałą listę adresów.
// ONE=katalog One node zlacz.mjs [--sprawdz]. Walidator i pakiet Cloud II są wklejone bez zmian, bo serwer One ich nie podaje.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {dirname,join,posix} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
const TU=dirname(fileURLToPath(import.meta.url)),WKLEJ=['walidator-biegu','pakiet-biegu']
export const WYNIK=join(TU,'gotowe','wiechu.mjs'),CSS=join(TU,'gotowe','wiechu.css')
export function zlacz(one){
  const zewn=new Map,moduly=new Map,kolejnosc=[]
  // Nazwa modułu: '/sport-science/x.mjs', '/wiechu/x.mjs' albo ścieżka w wieslaw-lab.
  const gdzie=(od,s)=>(s.startsWith('/')?s:posix.join(posix.dirname(od),s)).replace(/^\/one\/czeslaw\//,'/wiechu/')
  const wklejany=n=>!n.startsWith('/wiechu/')&&(!n.startsWith('/sport-science/')||WKLEJ.some(x=>n==='/sport-science/'+x+'.mjs'))
  const czytaj=n=>readFileSync(n.startsWith('/sport-science/')?join(one,'one',n):join(TU,'..',n.slice(1)),'utf8').replace(/\r\n/g,'\n')
  const pola=l=>l.split(',').map(x=>x.trim()).filter(Boolean).map(x=>x.split(/\s+as\s+/)).map(([a,b=a])=>[a,b])
  function dodaj(n){
    if(moduly.has(n))return
    moduly.set(n,null);const wyj=[],wej=[]
    const kod=czytaj(n).replace(/^import\s*\{([^}]*)\}\s*from\s*'([^']+)'\s*;?[ \t]*$/gm,(_,l,s)=>{
      const m=gdzie(n,s),p=pola(l)
      if(wklejany(m)){dodaj(m);wej.push('const {'+p.map(([a,b])=>a===b?a:a+':'+b).join(',')+'}=M['+JSON.stringify(m)+']')}
      else{const z=zewn.get(m)??new Set;zewn.set(m,z);for(const [a] of p)z.add(a);wej.push('const {'+p.map(([a,b])=>a===b?a:a+':'+b).join(',')+'}=Z['+JSON.stringify(m)+']')}
      return ''
    }).replace(/^export\s*\{([^}]*)\}\s*;?[ \t]*$/gm,(_,l)=>{for(const [a,b] of pola(l))wyj.push(b+':'+a);return ''})
      .replace(/^export (async function|function|const|class) (\w+)/gm,(_,r,x)=>{wyj.push(x);return r+' '+x})
    if(/^\s*(?:import|export)\b/m.test(kod))throw Error('Nie umiem złożyć: '+n)
    moduly.set(n,{kod,wyj,wej});kolejnosc.push(n)
  }
  dodaj('/przy-biegu/okno.mjs')
  const z=[...zewn.keys()].sort(),adres=m=>m.startsWith('/wiechu/')?'./'+m.slice(8):m
  const tresc='// Złożone przez wieslaw-lab/przy-biegu/zlacz.mjs. Nie edytuj: zmień źródło i złóż ponownie.\n'+z.map((m,i)=>'import * as z'+i+" from '"+adres(m)+"'").join('\n')+'\nconst Z={'+z.map((m,i)=>JSON.stringify(m)+':z'+i).join(',')+'},M={}\n'
    +kolejnosc.map(n=>{const {kod,wyj,wej}=moduly.get(n);return '// ── '+n+'\nM['+JSON.stringify(n)+']=(()=>{\n'+wej.join('\n')+'\n'+kod.trim()+'\nreturn {'+wyj.join(',')+'}\n})()\n'}).join('')
    +'export const {rozmowa}=M["/przy-biegu/okno.mjs"]\n'
  return {tresc,zewnetrzne:z,potrzebne:Object.fromEntries([...zewn].map(([m,s])=>[m,[...s]])),css:readFileSync(join(TU,'wiechu.css'),'utf8')}
}
export const suma=t=>createHash('sha256').update(t).digest('hex')
if(process.argv[1]===fileURLToPath(import.meta.url)){
  if(!process.env.ONE){console.error('Podaj ONE=katalog One.');process.exit(2)}
  const w=zlacz(process.env.ONE)
  if(process.argv.includes('--sprawdz')){const ok=existsSync(WYNIK)&&readFileSync(WYNIK,'utf8')===w.tresc&&readFileSync(CSS,'utf8')===w.css;console.log(ok?'Zgodne ze źródłem.':'Różni się od źródła.');process.exit(ok?0:1)}
  mkdirSync(join(TU,'gotowe'),{recursive:true});writeFileSync(WYNIK,w.tresc);writeFileSync(CSS,w.css)
  console.log(JSON.stringify({bajtow:w.tresc.length,sha256:suma(w.tresc),zewnetrzne:w.zewnetrzne}))
}
