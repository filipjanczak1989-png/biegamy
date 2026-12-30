// Galeria odbiorcza stylów mapy: każda scena w czterech wariantach (prywatna, Night, Day, Minimal), na komputerze i na telefonie.
//   node one/mapy/odbior/galeria-stylow.mjs <katalog>
// Wymaga sieci do dostawcy kafli i biblioteki (npm ci w one/mapy). Gdy kafle są niedostępne, plansza mówi to wprost zamiast udawać mapę.
import {createRequire} from 'node:module'
import {mkdirSync} from 'node:fs'
import {serwer} from '../demo/serwer.mjs'

const wymagaj=createRequire(import.meta.url)
let chromium
for(const skad of ['playwright','/opt/node22/lib/node_modules/playwright'])try{({chromium}=wymagaj(skad));break}catch{}
if(!chromium){console.log('Brak Playwrighta.');process.exit(2)}
const katalog=process.argv[2]
if(!katalog){console.log('Podaj katalog na plansze.');process.exit(2)}
mkdirSync(katalog,{recursive:true})
export const SCENY=[['miasto','spokojny-10km','miasto','tempo','Miasto: bieg 10 km, kolor według tempa'],['las','nawroty-petle','las','tempo','Las: nawroty i pętle z telefonu'],['stadion','stadion-400','stadion','jednolita','Stadion: dziesięć okrążeń po 400 m'],
  ['gory','gorska','gory','wysokosc','Góry: podbieg i zbieg, kolor według wysokości'],['jezioro','spokojny-10km','jezioro','tetno','Nad jeziorem: kolor według tętna'],['interwaly','6x800','stadion','odcinki','Interwały 6 × 800 m: praca i przerwy'],
  ['maraton','maraton','stolica','tempo','Maraton: 42 km na jednym ekranie'],['luki-gps','utrata-gps','miasto','tempo','Luki GPS: droga nieznana zostaje przerywana']]
const s=serwer()
await new Promise(r=>s.listen(0,'127.0.0.1',r))
const baza='http://127.0.0.1:'+s.address().port,posrednik=process.env.HTTPS_PROXY||process.env.https_proxy
const b=await chromium.launch({...(posrednik?{proxy:{server:posrednik,bypass:'127.0.0.1'}}:{}),args:['--enable-unsafe-swiftshader']})
let bezKafli=0
for(const [id,scen,miejsce,barwa,podpis] of SCENY)for(const [urzadzenie,szer,wys] of [['komputer',1100,900],['telefon',390,844]]){
  const telefon=szer<600,k=await b.newContext({viewport:{width:szer,height:wys},deviceScaleFactor:telefon?2:1,hasTouch:telefon,isMobile:telefon}),st=await k.newPage(),obrazy=[]
  await st.goto(baza+'/mapy/demo/index.html?s='+scen+'&miejsce='+miejsce+'&barwa='+barwa)
  await st.waitForFunction(()=>globalThis.demoMapy?.mapa.stan().skala>1)
  await st.locator('.mapa-rama').evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-8))
  for(const [nazwa,motyw] of [['Prywatna',false],['Night',false],['Day',true],['Minimal',true]]){
    if(await st.locator('#ds-jasny').isChecked()!==motyw)await st.locator('label.ds-motyw').click()
    await st.getByRole('button',{name:nazwa,exact:true}).click()
    let stan='bez podkładu, bez połączeń'
    if(nazwa!=='Prywatna'){
      const zgoda=st.getByRole('button',{name:'Zgadzam się, pokaż podkład'})
      // Okno zgody pada tylko przy pierwszym włączeniu na danej stronie.
      if(await st.locator('dialog.mapa-zgoda[open]').waitFor({timeout:2500}).then(()=>true,()=>false))await zgoda.click()
      await st.waitForFunction(()=>/^Podkład:|Zostaje mapa prywatna|Nie udało|nie ma/.test(document.querySelector('.mapa-stan').textContent),null,{timeout:25000}).catch(()=>{})
      const tekst=await st.locator('.mapa-stan').textContent()
      if(tekst.startsWith('Podkład:')){await st.waitForTimeout(3500);stan='kafle OpenFreeMap, pobrane w chwili zrzutu'}
      else{bezKafli++;stan='KAFLE NIEDOSTĘPNE W TYM ŚRODOWISKU: widać tryb prywatny'}
    }
    await st.waitForTimeout(350)
    obrazy.push({nazwa:nazwa==='Prywatna'?'Prywatna (bez podkładu)':'BiegaMy '+nazwa,stan,dane:(await st.locator('.mapa-rama').screenshot()).toString('base64')})
  }
  await k.close()
  // Plansza: cztery warianty obok siebie, z podpisem sceny i źródłem tła.
  const pl=await b.newPage({viewport:{width:telefon?1640:2240,height:800},deviceScaleFactor:1})
  await pl.setContent('<body style="margin:0;background:#0d0d10;color:#f3f1ea;font:16px Arial,sans-serif"><div id="p" style="padding:20px 24px 24px"><h1 style="font-size:22px;margin:0 0 4px">'+podpis+' · '+urzadzenie+'</h1><p style="margin:0 0 14px;color:#a9aab3;font-size:14px">Trasa zmyślona, nie idzie po prawdziwych drogach. Okolica publiczna, wybrana do pokazu stylu.</p><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px">'+
    obrazy.map(o=>'<figure style="margin:0"><img style="width:100%;display:block;border-radius:12px" src="data:image/png;base64,'+o.dane+'"><figcaption style="padding-top:8px"><b>'+o.nazwa+'</b><br><span style="color:#a9aab3;font-size:13px">'+o.stan+'</span></figcaption></figure>').join('')+'</div></div></body>')
  await pl.locator('#p').screenshot({path:katalog+'/'+id+'-'+urzadzenie+'.png'})
  await pl.close()
  console.log('  ✔ '+id+' '+urzadzenie)
}
await b.close();s.close()
console.log(bezKafli?'Uwaga: '+bezKafli+' wariantów bez prawdziwych kafli (dostawca nieosiągalny).':'Wszystkie warianty z podkładem mają prawdziwe kafle.')
