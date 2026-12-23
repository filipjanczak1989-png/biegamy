import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,readdirSync,statSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {TABELE,WYCHODZACE,WERSJA_MAPY_ZRODLA,rozbieznosci} from './mapa-zrodla.mjs'
import {MIGRACJA_DOZWOLONA} from './decyzje.mjs'

// Paczka przejścia: jedna migawka starej bazy, tylko do odczytu, wyłącznie kolumny z mapy. Jeden plik na tabelę, wiersz to JSON.
// Nie zastępuje kopii bezpieczeństwa starej bazy. Tę robi pg_dump przed dniem przejścia.
const FORMAT='biegamy-przejscie'
export const blad=(kod,tekst)=>Object.assign(Error(tekst),{kod})
const wymagaj=(ok,kod,tekst)=>{if(!ok)throw blad(kod,tekst)}
const nazwaSql=t=>t.includes('.')?t:'public.'+t
const plik=t=>join('dane',t+'.ndjson')
const skrot=x=>createHash('sha256').update(x).digest('hex')

// polaczenie: zmienne PG*. Hasło nigdy nie trafia do argumentów ani do treści błędu.
export function psql(polaczenie,sql,{cwd='/'}={}){
  const r=spawnSync('psql',['-X','-q','-v','ON_ERROR_STOP=1','-f','-'],{encoding:'utf8',cwd,input:sql,maxBuffer:1e9,env:{PATH:process.env.PATH,LC_ALL:'C.UTF-8',PGCONNECT_TIMEOUT:'15',...polaczenie}})
  wymagaj(!r.error,503,'Brak programu psql')
  if(r.status)throw blad(502,'Stara baza odmówiła: '+r.stderr.trim().split('\n').slice(0,3).join(' ').slice(0,400))
  return r.stdout
}
// row_security=off zamienia ciche ucięcie wierszy przez RLS w błąd.
const POCZATEK=`\\pset format unaligned
\\pset tuples_only on
\\set FETCH_COUNT 5000
set timezone='UTC'; set datestyle='ISO'; set statement_timeout='10min'; set row_security=off;
begin isolation level repeatable read read only;
`
const jeden=(polaczenie,zapytanie)=>JSON.parse(psql(polaczenie,POCZATEK+zapytanie+';\ncommit;\n').trim()||'null')

// Sam schemat i liczby, bez jednego wiersza danych. Od tego zaczynamy na prawdziwej bazie.
export function sprawdzZrodlo(polaczenie){
  // Katalog systemowy, nie information_schema: rola ograniczona widziałaby tam tylko swoje kolumny i nowe przeszłyby niezauważone.
  const kolumny=jeden(polaczenie,`select json_agg(json_build_object('tabela',case when n.nspname='auth' then 'auth.' else '' end||c.relname,'kolumna',a.attname) order by n.nspname,c.relname,a.attnum)
    from pg_catalog.pg_attribute a join pg_catalog.pg_class c on c.oid=a.attrelid join pg_catalog.pg_namespace n on n.oid=c.relnamespace
    where a.attnum>0 and not a.attisdropped and c.relkind in ('r','p','v','m','f') and (n.nspname='public' or n.nspname='auth' and c.relname='users')`)??[]
  const roznice=rozbieznosci(kolumny),sa=new Set(kolumny.map(k=>k.tabela)),tabele=WYCHODZACE.filter(t=>sa.has(t))
  const liczby=tabele.length?jeden(polaczenie,'select json_build_object('+tabele.map(t=>`'${t}',(select count(*) from ${nazwaSql(t)})`).join()+')'):{}
  return {roznice,liczby,syntetyczna:jeden(polaczenie,"select to_json(exists(select from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='one_proba' and c.relname='syntetyczna'))"),wersja:jeden(polaczenie,"select to_json(current_setting('server_version'))")}
}

// Sumy, które stara aplikacja pokazuje ludziom, liczone jej własnymi funkcjami w tej samej migawce co dane.
const WYLICZENIA=`select json_build_object(
  'biegi',(select coalesce(json_agg(json_build_object('zawodnik',a.id,'km',s.suma,'ile',s.ile,'sekundy',s.sekundy) order by a.id),'[]') from public.athletes a, lateral public.suma_biegowa(a.id,'-infinity','infinity') s where s.ile>0),
  'akcje',(select coalesce(json_agg(json_build_object('akcja',k.id,'km',public.akcja_km_okna(k.id,k.start,(now() at time zone 'Europe/Warsaw')::date)) order by k.id),'[]') from public.akcje k where k.wystartowala_at is not null),
  'wklady',(select coalesce(json_agg(json_build_object('akcja',k.id,'zawodnik',a.id,'km',w.km) order by k.id,a.id),'[]') from public.akcje k cross join public.athletes a,
    lateral (select public.akcja_km_okna(k.id,k.start,(now() at time zone 'Europe/Warsaw')::date,array[a.id]) km) w where k.wystartowala_at is not null and w.km>0))`

export function eksport({polaczenie,katalog,zegar=Date.now}){
  wymagaj(!existsSync(katalog)||!readdirSync(katalog).length,409,'Katalog paczki musi być pusty')
  const s=sprawdzZrodlo(polaczenie)
  wymagaj(s.syntetyczna===true||MIGRACJA_DOZWOLONA,403,'Prawdziwe dane czekają na zgodę dyrektora. Zamek jest w one/migracja/decyzje.mjs.')
  wymagaj(!s.roznice.length,409,'Mapa nie zna całej bazy: '+s.roznice.slice(0,8).map(r=>r.tabela+(r.kolumna?'.'+r.kolumna:'')+' ('+r.problem+')').join(', '))
  mkdirSync(join(katalog,'dane'),{recursive:true,mode:0o700})
  psql(polaczenie,POCZATEK+WYCHODZACE.map(t=>`\\o ${plik(t)}
select row_to_json(w) from (select ${TABELE[t].kolumny.map(k=>'"'+k+'"').join()} from ${nazwaSql(t)} order by ${TABELE[t].klucz.map(k=>'"'+k+'"').join()}) w;
\\o
`).join('')+`\\o wyliczenia.json\n${WYLICZENIA};\n\\o\ncommit;\n`,{cwd:katalog})
  const opis=sciezka=>{const b=readFileSync(join(katalog,sciezka));return {bajty:b.length,sha256:skrot(b),wiersze:b.length?b.toString('latin1').split('\n').length-1:0}}
  const m={format:FORMAT,wersja:1,mapa:WERSJA_MAPY_ZRODLA,wykonano:new Date(zegar()).toISOString(),syntetyczna:s.syntetyczna===true,serwer:s.wersja,
    tabele:Object.fromEntries(WYCHODZACE.map(t=>[t,opis(plik(t))])),wyliczenia:(({wiersze,...x})=>x)(opis('wyliczenia.json'))}
  for(const t of WYCHODZACE)wymagaj(m.tabele[t].wiersze===Number(s.liczby[t])||s.liczby[t]===undefined,409,'Tabela '+t+' zmieniła się między liczeniem a eksportem. Powtórz eksport.')
  writeFileSync(join(katalog,'manifest.json'),JSON.stringify(m,null,1),{mode:0o600})
  return {...m,suma:suma(m)}
}
export const suma=m=>skrot(JSON.stringify([m.wykonano,Object.entries(m.tabele).map(([t,o])=>[t,o.wiersze,o.sha256]),m.wyliczenia.sha256]))

export function sprawdzPaczke(katalog){
  const nie=powod=>({ok:false,powod})
  let m
  try{m=JSON.parse(readFileSync(join(katalog,'manifest.json'),'utf8'))}catch{return nie('brak manifestu')}
  if(m?.format!==FORMAT||m.wersja!==1)return nie('nieznany format paczki')
  if(m.mapa!==WERSJA_MAPY_ZRODLA)return nie('paczka powstała z inną wersją mapy')
  if(Object.keys(m.tabele).sort().join()!==[...WYCHODZACE].sort().join())return nie('paczka nie zawiera wszystkich tabel z mapy')
  for(const [t,o] of [...Object.entries(m.tabele).map(([t,o])=>[plik(t),o]),['wyliczenia.json',m.wyliczenia]]){
    const p=join(katalog,t)
    if(!existsSync(p))return nie('brak pliku '+t)
    if(statSync(p).size!==o.bajty||skrot(readFileSync(p))!==o.sha256)return nie('zmieniony plik '+t)
  }
  return {ok:true,manifest:m,suma:suma(m)}
}
export function czytajPaczke(katalog){
  const w=sprawdzPaczke(katalog)
  wymagaj(w.ok,409,'Paczka nie przeszła sprawdzenia: '+w.powod)
  const dane=Object.fromEntries(WYCHODZACE.map(t=>[t,readFileSync(join(katalog,plik(t)),'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l))]))
  return {manifest:w.manifest,suma:w.suma,dane,wyliczenia:JSON.parse(readFileSync(join(katalog,'wyliczenia.json'),'utf8'))}
}

// Próba odtworzenia: paczka wczytana do pustej bazy o tym samym schemacie. Dowodem jest ponowny eksport, identyczny co do bajta.
export function odtworz({katalog,polaczenie}){
  const w=sprawdzPaczke(katalog)
  wymagaj(w.ok,409,'Paczka nie przeszła sprawdzenia: '+w.powod)
  const s=sprawdzZrodlo(polaczenie)
  wymagaj(Object.values(s.liczby).every(n=>Number(n)===0),409,'Odtwarzać wolno tylko do pustej bazy')
  psql(polaczenie,"set timezone='UTC'; begin; create temp table wiersz(j json);\n"+WYCHODZACE.map(t=>{
    const k=TABELE[t].kolumny.map(x=>'"'+x+'"').join()
    return `truncate wiersz;\n\\copy wiersz from '${plik(t)}' with (format csv, quote E'\\x01', delimiter E'\\x02')\ninsert into ${nazwaSql(t)}(${k}) overriding system value select ${TABELE[t].kolumny.map(x=>'r."'+x+'"').join()} from wiersz, json_populate_record(null::${nazwaSql(t)},j) r;\n`
  }).join('')+`select setval(s,n+1,false) from (select pg_get_serial_sequence('public.spolecznosc_brawa','id') s,(select coalesce(max(id),0) from public.spolecznosc_brawa) n) x where s is not null;\ncommit;\n`,{cwd:katalog})
}
export function porownajPaczki(a,b){
  const [x,y]=[a,b].map(k=>{const w=sprawdzPaczke(k);wymagaj(w.ok,409,w.powod);return w.manifest.tabele})
  return Object.keys(x).filter(t=>x[t].sha256!==y[t]?.sha256).map(t=>({tabela:t,wierszy:[x[t].wiersze,y[t]?.wiersze??0]}))
}

// Rola do eksportu: czyta wyłącznie kolumny z mapy, więc reszty nie da się wynieść nawet przez pomyłkę. Hasło ustawia dyrektor.
export function rolaEksportu(){
  return `-- Rola do jednego eksportu. Uruchamia ją dyrektor w starej bazie po zgodzie na przejście, a po eksporcie wykonuje ostatnią sekcję.
-- Hasło: zastąp słowo HASLO długim losowym ciągiem, poza repozytorium. Nic tu nie zmienia danych.
begin;
create role one_eksport login bypassrls connection limit 2 valid until 'infinity' password 'HASLO';
alter role one_eksport set default_transaction_read_only = on;
grant usage on schema public, auth to one_eksport;
${WYCHODZACE.map(t=>`grant select (${TABELE[t].kolumny.join(', ')}) on ${nazwaSql(t)} to one_eksport;`).join('\n')}
grant execute on function public.suma_biegowa(uuid, timestamptz, timestamptz), public.akcja_km_okna(uuid, date, date, uuid[]) to one_eksport;
commit;

-- Po eksporcie:
-- drop owned by one_eksport; drop role one_eksport;
`
}
