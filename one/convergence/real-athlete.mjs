import test from 'node:test'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {przegladarka} from './chrome-astra.mjs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const one=new URL(process.argv.includes('--rc2')?'../../../rc2-a6ebcaa7/one/':'../',import.meta.url)
if(process.argv.includes('--rc2')){
  const git=(...args)=>execFileSync('git',args,{cwd:fileURLToPath(one),encoding:'utf8'}).trim()
  assert.equal(git('rev-parse','HEAD'),'a6ebcaa7bc4d451ff2f3b6e4f1a1883d41b1f4da')
  assert.equal(git('status','--porcelain'),'')
}
const {swiat}=await import(new URL('convergence/swiat-fit.mjs',one))
const {dane}=await import(new URL('dane.mjs',one))

test(process.argv.includes('--pliki')?'FIT i GPX • odczyt, decyzja i restart':'Real Athlete • strony, przyciski, zmiana planu i trwałość celu',{timeout:240000},async t=>{
  const x=await swiat(t,{srodowisko:{wzorzec:dane}})
  const {s}=x
  try{
    const {js,cdp,czekaj,otworz,foto,dir}=await przegladarka(t,s)
    await cdp('Emulation.setDeviceMetricsOverride',{width:1280,height:850,mobile:false,deviceScaleFactor:1})
    const wyniki=[],bledy=[]
    const odczyt=()=>js(`({tytul:document.querySelector("main h1")?.textContent,
      stan:document.querySelector('[role=status]').innerText,
      tekst:document.querySelector('main').innerText.slice(0,160),
      przyciski:[...document.querySelectorAll("main button,main summary")].filter(x=>x.offsetWidth).map(b=>b.textContent)})`)
    async function klik(nazwa){
      const ok=await js(`(()=>{
        const b=[...document.querySelectorAll('main button,main summary')].find(x=>x.textContent===${JSON.stringify(nazwa)}&&x.offsetWidth&&!x.disabled)
        if(!b)return false
        b.click();return true
      })()`)
      assert.ok(ok,'Brak aktywnego przycisku '+nazwa)
      await wait(90)
      await czekaj("document.querySelector('main').ariaBusy==='false'")
    }
    if(process.argv.includes('--pliki')){
      const {probaFit,probaGpx}=await import(new URL('syntetyczny-fit.mjs',one))
      const {zlecenie}=await import(new URL('convergence/fit-probny.mjs',one))
      const wl=await x.wejdz('piotr','trener')
      const plik=async (konto,format,bajty)=>{
        await s.ok('zlecBieg',zlecenie(konto,'2026-03-03'),wl)
        const id=await x.wejdz(konto)
        await otworz(id)
        await klik('Historia')
        await klik('Odcinki z biegu nr 1')
        await js(`(()=>{
          document.querySelector('.fit-lapy summary').click()
          const p=document.querySelector('.fit-lapy input[type=file]'),d=new DataTransfer()
          d.items.add(new File([new Uint8Array(${JSON.stringify([...bajty])})],'syntetyczny.${format}'))
          p.files=d.files
          p.dispatchEvent(new Event('change'))
        })()`)
        await czekaj("document.querySelector('.fit-lapy select')!==null")
        assert.equal((await x.dziennik(id)).wpisy.length,0)
        if(format==='gpx'){
          assert.equal(await js("document.querySelector('.fit-lapy select').value"),'0')
          await js("document.querySelector('.fit-lapy select').value='2'")
        }else assert.match(await js('document.body.innerText'),/13 okrążeń/)
        await klik('Zatwierdź przypisania')
        await czekaj("document.body.innerText.includes('Etapy z pomiarem · "+(format==='fit'?8:1)+" z 8')")
        await klik('Moje wpisy FIT i GPX')
        if(format==='fit'){
          await klik('Sprawdź zapis FIT w dzienniku')
          await klik('Anuluj dodawanie')
          assert.equal((await x.dziennik(id)).wpisy.length,0)
          await klik('Sprawdź zapis FIT w dzienniku')
          await klik('Potwierdzam dodanie FIT do dziennika')
          await czekaj("document.body.innerText.includes('Zatwierdzono w dzienniku One')")
        }else await czekaj("document.body.innerText.includes('GPX · szacunek')")
        await foto(format)
      }
      await plik('ania','fit',probaFit())
      await plik('ela','gpx',probaGpx())
      await cdp('Page.navigate',{url:'about:blank'})
      await x.restart()
      const fit=await x.dziennik(await x.wejdz('ania'))
      assert.deepEqual(fit.wpisy.map(w=>w.metry),[12000])
      const ela=await x.wejdz('ela')
      assert.equal((await x.dziennik(ela)).wpisy.length,0)
      await otworz(ela)
      await klik('Historia')
      await klik('Moje wpisy FIT i GPX')
      await czekaj("document.body.innerText.includes('GPX · szacunek')")
      return
    }
    async function ekran(konto,rola,nazwa){
      await otworz(await x.wejdz(konto,rola))
      const przed=await odczyt()
      try{
        if(nazwa)await klik(nazwa)
        const po=await odczyt()
        wyniki.push({rola,nazwa,...po})
        if(nazwa)assert.notEqual(po.tekst,przed.tekst)
        if(['Kalendarz','Czesław Next','World'].includes(nazwa)){
          assert.equal(await js("document.querySelector('main iframe')?.title"),nazwa)
          assert.doesNotMatch(po.tekst,/Brak zgodnej wersji/)
        }
        assert.doesNotMatch(po.stan,/nie udało|błąd|niedostępn|nie można|odmowa|nie masz|spróbuj/i)
        assert.ok(po.tekst.length>10)
        if(['Jedzenie','Mój dzień','Społeczność','Raport sezonu','Podcast Studio'].includes(nazwa))await foto(nazwa)
      }catch(e){
        bledy.push([rola,nazwa,e.message.slice(0,100)])
      }finally{
        writeFileSync(join(dir,'wyniki.json'),JSON.stringify({wyniki,bledy},null,2))
      }
    }
    if(!process.argv.includes('--zapis')){
      for(const n of [null,'Mój dzień','Historia','Jedzenie','Odznaki','Miasto Dobra','Społeczność','Profil','Cele','Wyzwania','Pojedynki','Starty','Moje wizyty','Wiadomości','Kalendarz','Czesław Next','World'])await ekran('ania','zawodnik',n)
      for(const n of [null,'Raport sezonu','Analiza serii','Wiadomości'])await ekran('piotr','trener',n)
      for(const n of [null,'Podcast Studio','Oprowadź gościa'])await ekran('ewa','wlasciciel',n)
      console.log('Próby stron',wyniki.length,bledy)
    }
    const trener=await x.wejdz('piotr','trener')
    const id=await x.wejdz('ania')
    await otworz(trener)
    const przed=await s.ok('wlasne',{},id)
    await klik('Zamień dni')
    assert.match((await odczyt()).stan,/różnymi treningami/)
    await klik('Przygotuj szkic')
    await klik('Zatwierdź zmianę')
    await klik('Zamień dni')
    await klik('Zatwierdź zmianę')
    const po=await s.ok('wlasne',{},id)
    assert.notDeepEqual(po.plan,przed.plan)
    await otworz(id)
    await js("document.querySelector('.cel-tygodnia summary').click();document.querySelector('.cel-tygodnia input').value='42.2'")
    await klik('Zapisz cel')
    assert.equal((await s.ok('celTygodnia',{},id)).metry,42200)
    const zawiera=t=>czekaj("document.querySelector('main').innerText.includes("+JSON.stringify(t)+")")
    await otworz(id)
    await klik('Jedzenie')
    await js("document.querySelector('main input[type=number]').value=350")
    await klik('Dodaj posiłek')
    await zawiera('350 kcal')
    await klik('Podsumuj tydzień')
    await foto('tydzien')
    await otworz(id)
    await klik('Profil')
    await js("[...document.querySelectorAll('label')].find(l=>l.textContent.includes('Moja nazwa')).querySelector('input').value='Anna Testowa'")
    await klik('Zapisz profil')
    await otworz(id)
    await klik('Wiadomości')
    const wiadomosc=await js("[...document.querySelectorAll('main label')].find(l=>l.textContent.includes('Wiadomość')).querySelector('select').selectedOptions[0].textContent")
    await klik('Wyślij')
    await otworz(trener)
    await klik('Wiadomości')
    await zawiera(wiadomosc)
    await klik('Wyślij')
    console.log('Jedzenie, profil, komunikacja')
    await otworz(id)
    const ruch=(await odczyt()).przyciski.find(n=>n.startsWith('Ćwicz ·'))
    assert.ok(ruch)
    await klik(ruch)
    await klik('Pauza')
    await klik('Wznów')
    for(let i=0;i<16;i++){
      if(i===8)console.log('Pierwsza seria 8/16. Przerwa 10 s i pokaz 5 s.')
      await czekaj("!!document.querySelector('.prowadzenie .glowny:enabled')",160)
      await klik('Potwierdź powtórzenie')
    }
    await zawiera('Mobilność ukończona')
    await foto('mobilnosc')
    console.log('Mobilność 16/16')
    const wl=await x.wejdz('ewa','wlasciciel')
    await otworz(wl)
    await js("document.querySelector('.nowe-zajecia').open=true")
    await js("document.querySelector('.nowe-zajecia input[type=text]').value='Lekcja testowa';document.querySelector('.nowe-zajecia input[type=time]').value='16:00';document.querySelector('.nowe-zajecia button').click()")
    await zawiera('Lekcja testowa')
    await klik('Zarezerwuj')
    await klik('Potwierdź wejście')
    await klik('Rozpocznij sesję')
    await klik('Zakończ sesję')
    await zawiera('Raport wizyty')
    const stanStudia=await s.ok('studio',{},wl)
    assert.equal(stanStudia.klienci[0].wejscia,3)
    await foto('studio')
    console.log('Wizyta 4 → 3')
    await cdp('Page.navigate',{url:'about:blank'})
    await x.restart()
    const nowa=await x.wejdz('ania')
    await otworz(nowa)
    assert.deepEqual((await s.ok('wlasne',{},nowa)).plan,po.plan)
    assert.equal((await s.ok('celTygodnia',{},nowa)).metry,42200)
    assert.ok((await s.ok('seria',{},nowa)).serie.includes(16))
    assert.deepEqual(await s.ok('studio',{},await x.wejdz('ewa','wlasciciel')),stanStudia)
    await klik('Jedzenie')
    await zawiera('350 kcal')
    await otworz(nowa)
    await klik('Profil')
    assert.equal(await js("[...document.querySelectorAll('label')].find(l=>l.textContent.includes('Moja nazwa')).querySelector('input').value"),'Anna Testowa')
    await otworz(nowa)
    await klik('Wiadomości')
    await zawiera(wiadomosc)
    assert.deepEqual(bledy,[])
  }finally{await s.stop()}
})
