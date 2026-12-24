// Prawdziwa funkcja delete_my_account (zrzut z repo) razem z migracją 20261285 i migracjami Privacy Shield, w kilku kolejnościach.
//   node konto-i-migracje.cjs <drzewo, w którym scalono próbnie codex/biegamy-run-powtorki i codex/biegamy-privacy-shield>
const R=require('path').resolve(process.argv[2])+'/';process.chdir(R)
const P=require(R+'tests/_prywatnosc-baza.js'),W=require(R+'tests/_powtorki-baza.js'),assert=require('assert')
const S=W.schemat()
const s=P.start(),D="$"+"$"
const M=['20261290_usuwanie_konta_spolecznosc.sql','20261293_akcje_po_usunieciu_konta.sql','20261291_zgoda_trenera_zdrowie.sql','20261294_retencja_kontrolowana.sql'],MOJA='20261285_powtorki_treningow.sql'
function kolumny(tab){const m=S.match(new RegExp('create table public\\.'+tab+' \\(([\\s\\S]*?)\\);\\n'));let g=0,b='',o=[];for(const z of m[1]){if(z==='(')g++;if(z===')')g--;if(z===','&&!g){o.push(b.trim());b=''}else b+=z}o.push(b.trim());return o.filter(k=>!/^(constraint|primary|unique|foreign)/.test(k)).map(k=>k.replace(/\s+/g,' '))}
function baza(){
  const d=s.baza(),a=P.czytaj('tools/usuwanie-spolecznosc-atrapa.sql'),od=a.indexOf('create table public.wpisy ('),doo=a.indexOf('CREATE OR REPLACE FUNCTION public.delete_my_account()')
  d.ok('drop table public.wpisy_zdjecia_log;\n'+a.slice(od,doo))
  const jest=new Set(d.sql("select relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and relkind='r'").wyjscie.split('\n'))
  for(const t of ['athletes','training_logs','log_comments','log_reactions','trasy','trasy_mapa','spolecznosc_brawa','blokady','notifications','intervals_activities','akcja_bieg_uczestnicy','akcja_biegi','akcja_bieg_treningi_po_koncu']){
    if(!jest.has(t)){d.ok(S.match(new RegExp('create table public\\.'+t+' \\([\\s\\S]*?\\);\\n'))[0],t);continue}
    const sa=new Set(d.sql(`select attname from pg_attribute where attrelid='public.${t}'::regclass and attnum>0 and not attisdropped`).wyjscie.split('\n'))
    for(const k of kolumny(t)){const n=k.split(' ')[0];if(!sa.has(n))d.ok(`alter table public.${t} add column ${k.replace(/ (not null|primary key|references .*)$/,'').replace(/ not null/,'')};`,t+'.'+n)}
  }
  d.ok(`create unique index if not exists training_logs_external_uniq on public.training_logs (athlete_id, external_source, external_id) where external_source is not null and external_id is not null;`)
  // Klucz kaskadowy trening -> komentarz jak w teście 641; oba przypadki ma już blizna 644.
  d.ok(S.match(/create schema cron;[\s\S]*?end \$\$;/)[0],'cron')
  for(const f of ['trasy_mapa_tylko_ze_zgoda','trasy_mapa.trasy_mapa_tylko_ze_zgoda','athletes_trasy_mapa_kasuj','athletes.athletes_trasy_mapa_kasuj','spolecznosc_zablokowani','spolecznosc_imie','spolecznosc_zdarzenie','spolecznosc_brawa_powiadom','spolecznosc_brawo','is_run_type','forma_czas_s']){const r=d.sql(P.czytaj('supabase/schema/funkcje/'+f+'.sql').trim()+';');if(!r.ok&&!/already exists/.test(r.blad))console.log('  uwaga',f,r.blad.slice(0,200))}
  return d
}
const kto=d=>d.sql('select id, user_id from public.athletes where user_id is not null order by id limit 3').wyjscie.split('\n').map(w=>w.split('|'))
let zle=0
for(const [nazwa,kolej] of [['powtórki pierwsze',[MOJA,...M]],['powtórki ostatnie',[...M,MOJA]],['powtórki w środku',[M[0],MOJA,M[1],M[2],M[3]]]]){
  const d=baza();let ok=true
  for(const m of kolej){const r=d.migracja(m);if(!r.ok){ok=false;zle++;console.log(nazwa,'✖',m,r.blad.slice(0,400));break}}
  if(!ok)continue
  const [[ath,uid]]=kto(d),z='a0000000-0000-4000-8000-000000000001',w='a0000000-0000-4000-8000-000000000002'
  d.ok(`update public.powtorki_ustawienia set od=now()-interval '10 days';
    insert into public.training_logs (id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source,external_id,heart_rate) values
    ('${w}','${ath}','Spokojny',5,'30:00',now()-interval '1 day',now()-interval '20 hours','manual','app','${w}',null),
    ('${z}','${ath}','Spokojny',5,'30:00',now()-interval '1 day',now()-interval '19 hours','intervals','intervals','i1',151);`)
  const odp=d.wartosc(`select public.powtorka_odpowiedz('${z}','${w}');`,uid)
  const kopia=()=>d.wartosc("select count(*)||'/'||count(*) filter (where kopia::text like '%151%') from public.powtorki_decyzje")
  const przed=kopia(),del=d.sql(P.jako(uid,'select public.delete_my_account();')),po=kopia()
  const zostalo=d.wartosc(`select count(*) from public.training_logs where athlete_id='${ath}'`)
  const dobrze=odp==='polaczony'&&przed==='1/1'&&del.ok&&po==='0/0'&&zostalo==='0'
  if(!dobrze)zle++
  console.log(dobrze?'✔':'✖',nazwa.padEnd(20),'odpowiedź',odp,'| kopia z tętnem przed usunięciem konta',przed,'| usunięcie',del.ok?'przeszło':del.blad.slice(0,300),'| kopia po',po,'| treningi po',zostalo)
}
s.zamknij();process.exit(zle?1:0)
