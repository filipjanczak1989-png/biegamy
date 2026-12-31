import '../bramka-mutacji.mjs'
// Uruchom z katalogu repozytorium. Zmiany tylko w pamięci procesu testowego.
import {registerHooks} from 'node:module'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {samWzorce} from '../wzorce-usterek.mjs'
const mutacje=[
  ['most','beta',"&&!WSTRZYMANE.includes(b.id)",''],
  ['most','beta',"!b.hidden&&!b.bez_reguly","!b.hidden"],
  ['one','fable','poprzednie.every(w=>znane.has(w.para))','true'],
  ['spolecznosc','fable',".filter(d=>d.stan==='oczekuje').length<oczekujace",".filter(d=>d.stan==='oczekuje').length<=oczekujace"],
  ['spolecznosc','fable','===dzien).length<dziennie','===dzien).length<=dziennie'],
  ['strony','fable','w.komentarze.slice(0,12)','w.komentarze'],
  ['most','fable',"!Object.hasOwn(q,'metry')","true"],
  ['spolecznosc','fable','&&profil(r.od)&&profil(r.do)',''],
  ['pojedynek','ekosystem','w.org!==p.org','false'],
  ['starty','ekosystem',"['F6','organizator'].includes(r.zrodlo)",'true'],
  ['zdjecia','ekosystem','JSON.stringify(zgoda())===JSON.stringify(przed)','true'],
  ['przekazanie','ekosystem','w.length===1','true'],
  ['reguly','medale',"['gps','sprzet','recznie'].includes(z.zrodlo)","true"],
  ['reguly','medale',"licznik('wygrane')>=10","licznik('wygrane')>=9"],
  ['postep','postep','z.utc>=aktywne.mS','z.utc>=aktywne.wS'],
  ['postep','postep','metry+=wynik.metry','metry=wynik.metry'],
  ['spolecznosc','spolecznosc','cel.zgloszenia.length>=3','cel.zgloszenia.length>=2'],
  ['spolecznosc','spolecznosc',"w==='znajomi'&&znajomy(id)","w==='znajomi'"],
  ['serwer','http','t-x<5000','t-x<=5000'],
  ['aktywnosci','kontrakt','z.zatwierdzona===true','true'],
  ['aktywnosci','kontrakt','z.konto===k.konto','true'],
  ['aktywnosci','kontrakt','m.kompletna===true','true'],
  ['serwer','http','cofnij(q.kto)','void 0'],
  ['aktywnosci','most',"z.jednostka==='m'",'true'],
  ['one','most','pomiar===stary.pomiar','true'],
  ['spolecznosc','most','q.zgoda===true&&q.wersja','true&&q.wersja'],
  ['akcje','akcje','!osoby.has(m.konto)','true']
]
samWzorce(mutacje.map(([plik,,z])=>[new URL('./'+plik+'.mjs',import.meta.url),z]))
if(process.env.HERITAGE_MUTACJA!==undefined){
  const [plik,,przed,po]=mutacje[Number(process.env.HERITAGE_MUTACJA)]
  registerHooks({load(url,ctx,next){
    const wynik=next(url,ctx)
    if(url===new URL('./'+plik+'.mjs',import.meta.url).href){
      const kod=wynik.source.toString()
      if(kod.split(przed).length!==2)throw Error('Nieaktualna mutacja')
      return {...wynik,source:kod.replace(przed,po)}
    }
    return wynik
  }})
}else{
  for(const [i,[plik,test,przed]] of mutacje.entries()){
    const r=spawnSync(process.execPath,['--import',fileURLToPath(import.meta.url),'--test','--test-reporter=spec',
      'one/heritage-'+test+'.test.mjs'],{encoding:'utf8',env:{...process.env,HERITAGE_MUTACJA:String(i)}})
    const wykryta=r.status===1&&r.stdout.includes('AssertionError')&&/fail [1-9]/.test(r.stdout)
    console.log(wykryta?'wykryta':'sprawdź',plik,przed)
    if(!wykryta){console.error(r.stdout.slice(-600),r.stderr.slice(-300));process.exitCode=1}
  }
}
