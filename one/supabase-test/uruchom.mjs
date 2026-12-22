// Jedno polecenie dla pustego projektu testowego One:
//   node one/supabase-test/uruchom.mjs <numer projektu> [--tylko-odbior] [--strona https://test.one.biegamy.run]
// Pyta o żeton dostępu bez pokazywania go na ekranie. Żetonu, klucza tajnego ani haseł nigdzie nie zapisuje.
import '../przygotuj.mjs'
import {writeFileSync} from 'node:fs'
import {createInterface} from 'node:readline'

async function tajne(pytanie){
  if(process.env.SUPABASE_ACCESS_TOKEN)return process.env.SUPABASE_ACCESS_TOKEN.trim()
  if(!process.stdin.isTTY)throw Error('Uruchom w zwykłym oknie terminala albo ustaw SUPABASE_ACCESS_TOKEN')
  process.stdout.write(pytanie)
  const okno=createInterface({input:process.stdin,output:process.stdout,terminal:true})
  okno._writeToOutput=()=>{}
  const w=await new Promise(ok=>okno.question('',ok))
  okno.close()
  process.stdout.write('\n')
  return w.trim()
}
if(!process.exitCode)try{
  const [projekt,...reszta]=process.argv.slice(2),i=reszta.indexOf('--strona'),strona=i>=0?reszta[i+1]:'https://test.one.biegamy.run'
  const {klient}=await import('./klient.mjs'),{przygotuj}=await import('./ustawienia.mjs'),{odbior}=await import('./odbior.mjs')
  // Numer sprawdzamy przed pytaniem o żeton: projekt produkcyjny odpada, zanim ktoś wpisze cokolwiek tajnego.
  klient({zeton:'x'.repeat(40),projekt})
  const k=klient({zeton:await tajne('Żeton dostępu Supabase (nie będzie widoczny): '),projekt}),pisz=x=>console.log(x)
  if(!reszta.includes('--tylko-odbior')){
    writeFileSync('logowanie-test.json',JSON.stringify(await przygotuj(k,{strona,pisz}),null,1))
    pisz('Ustawienia dla serwera One: logowanie-test.json (nie zawiera tajemnic)')
  }
  const w=await odbior(k,{strona,pisz})
  writeFileSync('odbior-supabase.json',JSON.stringify(w,null,1))
  console.log('\n'+(w.ok?'ODBIÓR ZALICZONY':'ODBIÓR NIEZALICZONY')+': '+w.zaliczone+' z '+w.wszystkie+'. Raport: odbior-supabase.json')
  console.log('Usuń teraz żeton dostępu w panelu Supabase (Account, Access Tokens).')
  process.exitCode=w.ok?0:1
}catch(e){console.error('Przerwane: '+e.message);process.exitCode=1}
