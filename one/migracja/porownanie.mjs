// Konto przed przejściem i po nim, jedna osoba na jedną kartkę: co się zgadza, co zniknęło z sum i dlaczego.
//   node one/migracja/porownanie.mjs <paczka> <katalog One>        tylko syntetyczne dane, dopóki zamek w decyzje.mjs jest zamknięty
// Niczego nie zapisuje i nie używa przekładu. Rozliczenie (rozliczenie.mjs) pilnuje, że każdy rekord ma swój los. To narzędzie odpowiada na
// pytanie człowieka: ile kilometrów, który rekord, jaka forma i które notatki będą inne następnego dnia rano.
import {createHash} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {pathToFileURL} from 'node:url'
import {isRunType} from '../../supabase/functions/_shared/reguly-treningow.mjs'
import {plikiW} from '../hosting/kopie.mjs'
import {forma,zDziennika} from '../forma.mjs'
import {GRUPY,AKTYWNOSCI,zDawnego,zZegarka} from '../rodzaje.mjs'
import {czytajPaczke,psql} from './paczka.mjs'
import {MIGRACJA_DOZWOLONA} from './decyzje.mjs'

// Pola treningu, których przejście nie zabiera. Decyzja przy każdym: czyje to dane i co z nimi zrobić.
export const POMIJANE=Object.freeze({
  comment:{nazwa:'notatka po treningu',grupa:'zdrowie i samopoczucie',odzysk:'nie'},feel:{nazwa:'samopoczucie',grupa:'zdrowie i samopoczucie',odzysk:'nie'},
  coach_comment:{nazwa:'odpowiedź trenera',grupa:'zdrowie i samopoczucie',odzysk:'nie'},casual_effort:{nazwa:'odczuwany wysiłek',grupa:'zdrowie i samopoczucie',odzysk:'nie'},
  heart_rate:{nazwa:'tętno',grupa:'zdrowie i samopoczucie',odzysk:'z zegarka'},calories:{nazwa:'kalorie',grupa:'zdrowie i samopoczucie',odzysk:'z zegarka'},
  attachment_url:{nazwa:'załącznik',grupa:'plik osoby',odzysk:'nie'},splits:{nazwa:'międzyczasy',grupa:'przebieg treningu',odzysk:'z zegarka'},details:{nazwa:'szczegóły',grupa:'przebieg treningu',odzysk:'z zegarka'},
  cadence:{nazwa:'kadencja',grupa:'przebieg treningu',odzysk:'z zegarka'},strava_link:{nazwa:'link do Stravy',grupa:'link osoby',odzysk:'nie'}})
export const zrodloWpisu=l=>/strava/i.test((l.source??'')+' '+(l.external_source??''))?'Strava':l.source==='intervals'||l.external_source==='intervals'?'zegarek':'wpis ręczny'
// Same liczby, bez treści. Zapytanie idzie do starej bazy osobno i nie zostawia śladu ani w paczce, ani w One: już to, że ktoś notuje
// samopoczucie, jest informacją o nim.
export function policzPomijane(polaczenie){
  const zrodlo="case when coalesce(source,'')||' '||coalesce(external_source,'') ~* 'strava' then 'Strava' when source='intervals' or external_source='intervals' then 'zegarek' else 'wpis ręczny' end"
  const pelne=p=>'count(*) filter (where nullif(trim(both \' \' from '+p+"::text),'') is not null and "+p+"::text not in ('[]','{}','null'))"
  const w=JSON.parse(psql(polaczenie,`\\pset format unaligned\n\\pset tuples_only on\nset row_security=off;\nbegin transaction read only;\nselect coalesce(json_agg(w),'[]') from (select athlete_id,${zrodlo} zrodlo,count(*) ile,${Object.keys(POMIJANE).map(p=>pelne(p)+' '+p).join()}
    from public.training_logs where training_type not like '\\_\\_badge\\_\\_%' group by 1,2) w;\ncommit;\n`).trim()||'[]')
  const m=new Map()
  for(const {athlete_id,zrodlo:z,ile,...pola} of w)m.set(athlete_id,{...(m.get(athlete_id)??{}),[z]:{ile,...pola}})
  return m
}
const sekundy=t=>{const c=/^(?:(\d+):)?(\d+):(\d\d)$/.exec(String(t??'').trim());return c?Number(c[1]??0)*3600+Number(c[2])*60+Number(c[3]):null}
const dzienW=x=>new Date(x).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'}),suma=(l,f)=>l.reduce((a,x)=>a+f(x),0)
const POWODY=Object.freeze({'ze-stravy':'dane ze Stravy zostają w historii, widzi je tylko osoba','bez-dystansu':'bieg bez dystansu','bez-czasu':'bieg bez czasu','czas-watpliwy':'czas nie pasuje do dystansu',przyszlosc:'data z przyszłości',
  duplikat:'ta sama aktywność zapisana drugi raz','juz-w-one':'jest w One z innego źródła',pytanie:'czeka na odpowiedź osoby',czeka:'czeka na decyzję o trenerze','nie-bieg':'nazwa, której dziennik nie zna'})
function skrotDziennika(wpisy,dzis){
  const biegi=wpisy.filter(w=>w.grupa==='bieg'&&w.metry>0),lata={}
  for(const w of biegi)lata[w.dzien.slice(0,4)]=(lata[w.dzien.slice(0,4)]??0)+w.metry
  const f=forma(wpisy,[],dzis)
  return {treningi:wpisy.length,biegi:biegi.length,metry:suma(biegi,w=>w.metry),sekundy:suma(biegi,w=>w.czas??0),dni:new Set(wpisy.map(w=>w.dzien)).size,najdluzszy:Math.max(0,...biegi.map(w=>w.metry)),lata,
    bezRodzaju:biegi.filter(w=>!w.rodzaj).length,rekordy:Object.fromEntries(Object.entries(zDziennika(wpisy)).map(([k,v])=>[k,v.czas])),forma:f.stan==='policzona'?{stan:f.stan,ctl:f.dzis?.ctl??null,atl:f.dzis?.atl??null,tsb:f.dzis?.tsb??null}:{stan:f.stan}}
}
export function porownaj({paczka,katalog,org='biegamy',pomijane=new Map()}){
  if(paczka.manifest.syntetyczna!==true&&!MIGRACJA_DOZWOLONA)throw Object.assign(Error('Prawdziwe dane czekają na zgodę dyrektora. Zamek jest w one/migracja/decyzje.mjs.'),{kod:403})
  const d=paczka.dane,teraz=Date.parse(paczka.manifest.wykonano),dzis=dzienW(teraz),pliki=plikiW(katalog),db=n=>new DatabaseSync(pliki[n],{readOnly:true,timeout:5000}),klub=db('klub'),her=db('heritage')
  try{
    const kartki=[]
    for(const {konto,zrodlo:ath} of klub.prepare('SELECT konto,zrodlo FROM dawne_osoby WHERE org=? ORDER BY zrodlo').all(org)){
      const logi=d.training_logs.filter(l=>l.athlete_id===ath&&!String(l.training_type??'').startsWith('__badge__'))
      // Przed: tak, jak liczyła stara aplikacja, z każdego źródła.
      const przed=logi.map(l=>{
        const bieg=isRunType(l.training_type),typ=String(l.training_type??'').trim(),inny=bieg?null:[...Object.keys(AKTYWNOSCI),'Siłownia','Joga','Zastępczy'].find(n=>n.toLowerCase()===typ.toLowerCase())??(typ.toLowerCase()==='wzmacniający'?'Siłownia':null),rodzaj=bieg?zDawnego(typ):inny&&zZegarka(inny)
        return {nr:l.id,zrodlo:zrodloWpisu(l),dostawca:'dawny',id:l.id,dzien:dzienW(l.logged_at),grupa:bieg?'bieg':AKTYWNOSCI[rodzaj]?.grupa??'inne',rodzaj,metry:l.distance_km==null?null:Math.round(Number(l.distance_km)*1000),czas:sekundy(l.duration),ruch:null,przyszlosc:Date.parse(l.logged_at)>teraz}
      })
      // Po: dziennik One, każdy wpis w najnowszej wersji.
      const wersje=new Map()
      for(const r of klub.prepare('SELECT dostawca,id,zapis FROM przyjete_importy WHERE org=? AND konto=? ORDER BY wersja').all(org,konto))wersje.set(r.dostawca+'/'+r.id,JSON.parse(r.zapis))
      const rodzaje=new Map(klub.prepare('SELECT dostawca,wpis,rodzaj FROM rodzaje_biegow WHERE org=? AND konto=?').all(org,konto).map(r=>[r.dostawca+'/'+r.wpis,r.rodzaj]))
      const po=[...[...wersje].filter(([,w])=>w.aktywny).map(([k,w])=>({nr:k,dostawca:w.dostawca,id:w.id,dzien:w.dzien,grupa:'bieg',rodzaj:rodzaje.get(k)??w.typTreningu??null,metry:w.metry,czas:w.czas,ruch:w.ruch})),
        ...new Map(klub.prepare('SELECT * FROM aktywnosci WHERE org=? AND konto=? ORDER BY wersja').all(org,konto).map(w=>[w.id,w])).values().filter(w=>w.aktywna===1).map(w=>({nr:'aktywnosc/'+w.id,dostawca:'aktywnosc',id:w.id,dzien:w.dzien,grupa:AKTYWNOSCI[w.rodzaj].grupa,rodzaj:w.rodzaj,metry:w.metry,czas:w.czas,ruch:null}))]
      const los=new Map(klub.prepare("SELECT id,stan,json_extract(dane,'$.powod') powod FROM dawne WHERE org=? AND konto=? AND rodzaj='trening'").all(org,konto).map(r=>[r.id,r]))
      const poza={},bez=(powod,l)=>{const x=poza[powod]??={powod,opis:POWODY[powod]??powod,treningi:0,metry:0,zrodla:{}};x.treningi++;if(l.grupa==='bieg')x.metry+=l.metry??0;x.zrodla[l.zrodlo]=(x.zrodla[l.zrodlo]??0)+1}
      for(const l of przed){
        const r=los.get(l.nr)
        if(!r)bez('brak-w-one',l)
        else if(!['dziennik','aktywnosc'].includes(r.stan))bez(r.stan==='historia'?r.powod??'historia':r.stan==='aktywnosc-podobna'?'juz-w-one':r.stan.replace('aktywnosc-',''),l)
      }
      const a=skrotDziennika(przed,dzis),b=skrotDziennika(po,dzis),wyjasnione=suma(Object.values(poza),x=>x.metry)
      const przeniesione=new Set([...los].filter(([,r])=>r.stan==='dziennik').map(([id])=>id)),noweWOne=b.metry-suma(przed.filter(l=>l.grupa==='bieg'&&przeniesione.has(l.nr)),l=>l.metry??0)
      const rekordy=Object.keys({...a.rekordy,...b.rekordy}).filter(k=>a.rekordy[k]!==b.rekordy[k]).map(k=>({dystans:k,przed:a.rekordy[k]??null,po:b.rekordy[k]??null}))
      const odznaki={przed:new Set(d.achievements.filter(x=>x.athlete_id===ath).map(x=>x.badge_id)).size,poZDawnaData:her.prepare('SELECT count(*) n FROM heritage_medale WHERE org=? AND konto=? AND nr<0').get(org,konto).n}
      kartki.push({osoba:createHash('sha256').update(ath).digest('hex').slice(0,8),przed:a,po:b,poza:Object.values(poza).sort((x,y)=>y.metry-x.metry),noweWOne,niewyjasnione:a.metry-b.metry-wyjasnione+noweWOne,rekordy,odznaki,pomijane:pomijane.get(ath)??null})
    }
    return {wykonano:paczka.manifest.wykonano,osob:kartki.length,niewyjasnione:kartki.filter(k=>k.niewyjasnione).length,kartki}
  }finally{klub.close();her.close()}
}
const km=m=>(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:2})+' km',czas=s=>s===null?'brak':(s>=3600?Math.floor(s/3600)+':'+String(Math.floor(s/60)%60).padStart(2,'0'):Math.floor(s/60))+':'+String(s%60).padStart(2,'0')
const FORMA=f=>f.stan==='policzona'?'CTL '+f.ctl+', ATL '+f.atl+', TSB '+f.tsb:'nie do policzenia ('+f.stan+')'
export function kartka(k){
  const w=['# Osoba '+k.osoba,'','| | Przed | Po | Różnica |','|---|---|---|---|',
    '| Kilometry biegu | '+km(k.przed.metry)+' | '+km(k.po.metry)+' | '+km(k.po.metry-k.przed.metry)+' |','| Biegi | '+k.przed.biegi+' | '+k.po.biegi+' | '+(k.po.biegi-k.przed.biegi)+' |','| Wszystkie treningi | '+k.przed.treningi+' | '+k.po.treningi+' | '+(k.po.treningi-k.przed.treningi)+' |',
    '| Dni z treningiem | '+k.przed.dni+' | '+k.po.dni+' | '+(k.po.dni-k.przed.dni)+' |','| Najdłuższy bieg | '+km(k.przed.najdluzszy)+' | '+km(k.po.najdluzszy)+' | '+km(k.po.najdluzszy-k.przed.najdluzszy)+' |','| Biegi bez rodzaju | '+k.przed.bezRodzaju+' | '+k.po.bezRodzaju+' | |',
    '| Forma | '+FORMA(k.przed.forma)+' | '+FORMA(k.po.forma)+' | |','| Odznaki | '+k.odznaki.przed+' | '+k.odznaki.poZDawnaData+' z dawną datą | |','']
  if(k.poza.length)w.push('Poza dziennikiem:',...k.poza.map(x=>'- '+x.treningi+' × '+x.opis+', '+km(x.metry)+' ('+Object.entries(x.zrodla).map(([z,n])=>z+' '+n).join(', ')+')'),'')
  if(k.rekordy.length)w.push('Inny najlepszy cały bieg:',...k.rekordy.map(r=>'- '+r.dystans+': przed '+czas(r.przed)+', po '+czas(r.po)),'')
  if(k.pomijane)w.push('Nie przechodzi razem z treningiem:',...Object.entries(POMIJANE).flatMap(([p,o])=>{const z=Object.entries(k.pomijane).filter(([,x])=>Number(x[p])>0);return z.length?['- '+o.nazwa+': '+z.map(([n,x])=>n+' '+x[p]).join(', ')+(o.odzysk==='nie'||z.some(([n])=>n==='wpis ręczny')?'. **Nie da się pobrać ponownie.**':'. Zegarek poda to jeszcze raz.')]:[]}),'')
  w.push(k.niewyjasnione?'**NIEWYJAŚNIONE: '+km(k.niewyjasnione)+'**':'Każdy kilometr ma wyjaśnienie.')
  return w.join('\n')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [,,p,katalog]=process.argv
  if(!p||!katalog){console.error('Użycie: porownanie.mjs <paczka> <katalog One>');process.exit(2)}
  const r=porownaj({paczka:czytajPaczke(p),katalog})
  console.log(r.kartki.map(kartka).join('\n\n'))
  console.log('\nPORÓWNANIE: osób '+r.osob+', z niewyjaśnioną różnicą '+r.niewyjasnione)
  process.exitCode=r.niewyjasnione?1:0
}
