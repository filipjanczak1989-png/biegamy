// Tylko repozytoria z publicznym kodem. Nie otwiera baz, nie ładuje stron ani funkcji sieciowych.
import {execFileSync} from 'node:child_process'
import {strict as assert} from 'node:assert'
const [old,one]=process.argv.slice(2)
const git=(cwd,...args)=>execFileSync('git',args,{cwd,encoding:'utf8',maxBuffer:32*1024*1024})
const a='51cdcf41e515ffefafd384bf5efecb4c2ace77b0',b=process.argv[4]??'2e62810f67c4f9eda99bddf24d446ed650d0fc73'
for(const [dir,sha] of [[old,a],[one,b]]){assert(dir);assert.equal(git(dir,'rev-parse','HEAD').trim(),sha)}
const read=(dir,file)=>git(dir,'show','HEAD:'+file)
const {TABELE,WERSJA_MAPY_ZRODLA}=await import('data:text/javascript;base64,'+Buffer.from(read(one,'one/migracja/mapa-zrodla.mjs')).toString('base64'))
const refs=new Map()
for(const path of git(old,'ls-tree','-r','--name-only','HEAD').split('\n').filter(x=>/^(?:[^/]+\.html|js\/.*\.m?js|supabase\/functions\/.*\.ts)$/.test(x))){
  read(old,path).split('\n').forEach((line,i)=>{
    for(const [,table] of line.matchAll(/\.from\(\s*['"]([a-z0-9_]+)['"]/gi)){
      if(!refs.has(table))refs.set(table,new Set())
      refs.get(table).add(path+':'+(i+1))
    }
  })
}
const keys=Object.keys(TABELE).sort(),sum=k=>keys.reduce((s,n)=>s+Object.keys(TABELE[n][k]??{}).length,0)
console.log('# Reality Check 02 • decyzje na poziomie pól\n\n'+a+' → '+b)
console.log('\nŹródło decyzji [mapa v'+WERSJA_MAPY_ZRODLA+'](https://github.com/filipjanczak1989-png/biegamy/blob/'+b+'/one/migracja/mapa-zrodla.mjs). '+keys.length+' tabel, '+sum('kolumny')+' kolumn dopuszczonych w paczce, '+sum('pomijane')+' jawnych wyłączeń w tych tabelach. Sama paczka nie gwarantuje odczytu w UI. Liczby bez wierszy danych.')
console.log('\nPoza mapą w statycznych wywołaniach .from w HTML, js i funkcjach Edge starej wersji (mogą być zasobniki lub widoki, wymaga klasyfikacji, nie obejmuje SQL, RPC ani nazw dynamicznych)\n')
for(const [n,r] of refs)if(!TABELE[n])console.log('- '+n+' • '+[...r][0])
for(const l of ['one','historia','zostaje','technika','sekret']){
  const rows=keys.filter(k=>TABELE[k].los===l)
  console.log('\n## '+l+' • '+rows.length+'\n\nTabela | Pierwsza referencja 51cdcf41 | Do paczki | Wyłączone lub powód\n---|---|---|---')
  for(const n of rows){
    const t=TABELE[n],groups=new Map()
    for(const [k,v] of Object.entries(t.pomijane??{})){
      assert(!t.kolumny.includes(k))
      groups.set(v,[...groups.get(v)??[],k])
    }
    console.log([n,[...refs.get(n)??[]][0]??'—',t.kolumny?.join(', ')||'—',t.powod||[...groups].map(([v,k])=>v+' → '+k.join(', ')).join('<br>')||'—'].join(' | '))
  }
}
