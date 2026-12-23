// Wyłącznie lokalny odczyt kodu. Nie serializujemy treści, wartości ani próbek danych.
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const katalog=fileURLToPath(new URL('../',import.meta.url))
const git=(...args)=>execFileSync('git',args,{cwd:katalog,encoding:'utf8',maxBuffer:12e6})
const baza='08ee2340aea33b1aa0718655a1f67aa6466e0786'
const pliki=git('ls-tree','-r','--name-only','-z',baza).split('\0').filter(Boolean)
const czytaj=f=>readFileSync(katalog+f,'utf8')
const szukaj=r=>pliki.filter(f=>r.test(f))
const kod=szukaj(/^[^/]+\.(?:html|js)$|^js\/.*\.m?js$|^supabase\/functions\/.*\.(?:ts|m?js)$/)
const testy=szukaj(/^tests\/.*\.test\.js$/).map(f=>[f,czytaj(f)])
const dane=(s,r)=>[...new Set(Array.from(s.matchAll(r),m=>m[1]))].sort()
const skr=(x)=>x.length?x.join(', '):'brak wskazania'
const raport=[]
const wpis=(...x)=>raport.push(x.join(' | '))
wpis('# Indeks techniczny')
wpis('')
wpis('Punkt odniesienia '+baza.slice(0,8)+'. Wszystkie '+pliki.length+' śledzone pliki objęto spisem ścieżek. Analiza tekstu dotyczy kodu z tabeli, testów i definicji SQL. Dane z migawek wydarzeń i wartości kluczy pozostają poza raportem. Źródła odtwarzać na czystym worktree.')
wpis('')
wpis('Wykryte nazwy są tropami z literałów. Nie potwierdzają wywołania, uprawnień, działania wdrożenia ani pełnej listy połączeń dynamicznych. Numery testów wskazują blizny zawierające nazwę pliku lub ścieżkę funkcji. Dla każdej pozycji obowiązuje zasada zachowania dotychczasowego API, kontroli dostępu po stronie serwera i testu zachowania przed przełączeniem. Szczegóły domen w FEATURE_INVENTORY.md.')
wpis('')
for(const [tytul,r] of [['Ekrany i kod klienta',/^(?!supabase)/],['Funkcje serwera',/^supabase/]]){
  wpis('## '+tytul)
  wpis('')
  wpis('Plik','Załączane skrypty i importy','Dane lub zasobniki','RPC','Funkcje Edge','Testy z odwołaniem')
  wpis('---','---','---','---','---','---')
  for(const f of kod.filter(x=>r.test(x))){
    const s=czytaj(f)
    const klucz=f.endsWith('/index.ts')?f.split('/').at(-2):f.split('/').pop()
    const traf=testy.filter(([,t])=>t.includes(klucz)).map(([n])=>n.match(/blizna-(\d+)/)?.[1]??n.slice(6,-8))
    wpis(f,skr(dane(s,/(?:src\s*=|\bfrom\s+|\bimport\s*\(?)\s*['"](?:[./\w-]*\/)?([\w-]+\.m?[jt]s)\b/g)),
      skr(dane(s,/\.from\(\s*['"]([\w-]+)['"]/g)),skr(dane(s,/\.rpc\(\s*['"]([\w-]+)['"]/g)),
      skr(dane(s,/(?:\.invoke\(\s*['"]|functions\/v1\/)([\w-]+)/g)),skr([...new Set(traf)]))
  }
  wpis('')
}
wpis('## Kontrola dostępu i historia')
wpis('')
const migracje=szukaj(/^supabase\/migrations\/.*\.sql$/)
const sql=szukaj(/^supabase\/schema\/funkcje\/.*\.sql$/)
const rls=szukaj(/^supabase\/schema\/rls\/.*\.txt$/)
wpis('Migracje SQL '+migracje.length+', pliki funkcji i wyzwalaczy '+sql.length+', migawki dostępu '+rls.length+', pliki testowe '+testy.length+'. Liczby plików nie odpowiadają liczbie aktywnych reguł.')
wpis('')
const teksty=[...migracje,...sql].map(f=>[f,czytaj(f)])
wpis('Migawka w supabase/schema/rls','Liczba plików SQL z nazwą','Pliki z deklaracją polityki i nazwą','RLS w migawce','Anonim','Po zalogowaniu','Liczba polityk')
wpis('---','---','---','---','---','---','---')
for(const f of rls){
  const plik=f.split('/').pop()
  const nazwa=plik.slice(0,-4)
  const powiazane=teksty.filter(([,s])=>s.includes(nazwa))
  const stan=czytaj(f)
  const grant=rola=>{
    const w=stan.split(/\r?\n/).find(x=>x.trimStart().split(/\s+/)[0]===rola)
    return w?.match(/INSERT|SELECT|UPDATE|DELETE|TRUNCATE|REFERENCES|TRIGGER/g)?.join(', ')??(w?.includes('brak')?'brak':'sprawdź')
  }
  wpis(plik,powiazane.length,powiazane.filter(([,s])=>/create\s+policy/i.test(s)).length,
    stan.match(/^RLS +: +(\S+)/m)?.[1]??'sprawdź',grant('anon'),grant('authenticated'),stan.match(/POLITYKI \((\d+)\)/)?.[1]??'sprawdź')
}
wpis('')
wpis('## Zasoby i testy zachowania')
wpis('')
for(const kat of [...new Set(szukaj(/^assets\//).map(f=>f.split('/')[1]))].sort()){
  const ile=pliki.filter(f=>f.startsWith('assets/'+kat+'/')).length
  if(ile) wpis('- assets/'+kat+' • '+ile+' plików')
}
wpis('')
wpis('Stan katalogów chronionych wraz z identyfikatorami, grafiką i historią SQL pozostaje pod kontrolą testu migawki Git w one/inwentaryzacja.test.mjs. Test nie odczytuje rekordów produkcji.')
const wynik=raport.join('\n')+'\n'
if(process.argv.includes('--zapisz')) writeFileSync(katalog+'one/INDEKS.md',wynik)
else if(wynik!==czytaj('one/INDEKS.md')) throw Error('Indeks wymaga ponownego przeglądu.')
console.log({pliki:pliki.length,kod:kod.length,testy:testy.length,sql:sql.length,rls:rls.length,migracje:migracje.length})
