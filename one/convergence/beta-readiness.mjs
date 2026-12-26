// Po kandydat.mjs --logi <katalog>. Raport nie uruchamia serwera ani wdrożenia.
import {BRAMKI,MUTACJE,BLOKADY,ZRODLA,doWznowienia,wSkladzie} from './kandydat.mjs'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {join} from 'node:path'

const warianty=['ALPHA','CORE','UNIVERSE','PRODUCTION']
const wszystkie='0123',zewnetrzne='123',pelne='23'
export function karta(stan,commit,node,czytaj,czysto,zrodla){
  const lista=[...BRAMKI,...MUTACJE]
  const dane=stan?.commit===commit&&stan?.node===node&&Array.isArray(stan.bramki)?stan:null
  const potwierdzone=doWznowienia(dane,{commit,node},lista,czytaj)
  const wiersze=[
    ['Czysta kopia z historią',wszystkie,czysto?'PASS':'FAIL'],
    ['Dostawy i wykluczenia',wszystkie,zrodla?'PASS':'FAIL']
  ]
  for(const b of lista){
    const wpisy=dane?.bramki.filter(x=>x?.nazwa===b.nazwa)??[]
    const ok=potwierdzone.find(x=>x.nazwa===b.nazwa)
    const zakres=MUTACJE.includes(b)||b.nazwa==='instalator serwera'?zewnetrzne:wszystkie
    let stan='BLOCKED'
    if(wpisy.length>1)stan='FAIL'
    else if(wpisy.length===1){
      if(wpisy[0].ok===false)stan='FAIL'
      else if(ok)stan='PASS'
    }
    wiersze.push([b.nazwa,zakres,stan])
    if(b.nazwa==='pełna regresja'){
      const l=czytaj(b.nazwa)??''
      wiersze.push(['Brak pominięć lub niezależna kwalifikacja pominięć',wszystkie,
        !ok?'BLOCKED':/^ℹ skipped 0$/m.test(l)?'PASS':'MANUAL'])
    }
  }
  for(const b of BLOKADY)wiersze.push([b.id+' '+b.opis,b.id==='B9'?pelne:zewnetrzne,'MANUAL'])
  for(const [n,z=zewnetrzne] of [
    ['Akceptacja syntetycznego laboratorium na Windows',wszystkie],
    ['Zamknięte P0 i P1 w wybranym zakresie',wszystkie],
    ['23 kroki w jednej organizacji z restartem i usunięciem konta'],
    ['Odtworzenie poza hostem i obsługa incydentu'],
    ['Zgoda dyrektora i kwalifikacja wersji przez niezależną osobę'],
    ['Odbiór prawny i umowy'],
    ['Wyłączenia na serwerze i w nawigacji profilu Core','1'],
    ['World 90 min z powrotem i poprawnym końcem',pelne],
    ['Rzeczywisty telefon, głos i uprawnienia urządzenia',pelne],
    ['Studio i ekran publiczny na sprzęcie',pelne],
    ['Audyt zewnętrzny, monitoring i dyżury','3']
  ])wiersze.push([n,z,'MANUAL'])
  return warianty.map((wariant,i)=>{
    const oceny=wiersze.map(([n,z,s])=>[n,z.includes(String(i))?s:'NOT APPLICABLE'])
    const wymagane=oceny.filter(([,s])=>s!=='NOT APPLICABLE')
    const pass=wymagane.filter(([,s])=>s==='PASS').length
    return {wariant,commit,pass,wymagane:wymagane.length,procent:Math.floor(100*pass/wymagane.length),
      otwarte:wymagane.filter(([,s])=>s!=='PASS').map(([n])=>n),oceny}
  })
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  if(!process.argv[2])throw Error('Podaj katalog z wynikami kandydat.mjs')
  const git=(...args)=>spawnSync('git',args,{cwd:fileURLToPath(new URL('../../',import.meta.url)),encoding:'utf8'})
  const czytaj=n=>{try{return readFileSync(join(process.argv[2],n),'utf8')}catch(e){if(e.code!=='ENOENT')throw e}}
  const status=git('status','--porcelain'),sha=git('rev-parse','HEAD').stdout.trim()
  const pelna=git('rev-parse','--is-shallow-repository').stdout.trim()==='false'
  const zrodla=pelna&&ZRODLA.every(z=>wSkladzie(z,git('merge-base','--is-ancestor',z.sha,'HEAD').status,!pelna))
  const wynik=karta(JSON.parse(czytaj('stan.json')??'null'),sha,process.versions.node,
    n=>czytaj(n.replace(/[^\p{L}\d]+/gu,'-')+'.log'),status.status===0&&!status.stdout&&sha.length===40,zrodla)
  console.log(JSON.stringify(wynik,null,2))
  if(wynik.some(w=>w.otwarte.length))process.exitCode=1
}
