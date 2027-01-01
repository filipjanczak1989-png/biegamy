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
      if(process.argv.includes('--kalendarz')){
        await s.ok('zlecBieg',zlecenie('ania','2026-12-23'),wl)
        await otworz(await x.wejdz('ania'))
        await klik('Kalendarz')
        await czekaj("document.querySelector('main iframe')?.dataset.gotowy==='tak'")
        const frame=(await cdp('Target.getTargets')).targetInfos.find(t=>t.type==='iframe'&&t.url.includes('tydzien.html'))
        const {sessionId}=await cdp('Target.attachToTarget',{targetId:frame.targetId,flatten:true})
        const {result}=await cdp('Runtime.evaluate',{expression:'document.body.innerText',returnByValue:true},sessionId)
        await foto('kalendarz')
        assert.match(result.value,/3:25.*3:30/)
        return
      }
      const plik=async (konto,format,bajty)=>{
        await s.ok('zlecBieg',zlecenie(konto,'2026-03-03'),wl)
        const id=await x.wejdz(konto)
        await otworz(id)
        await klik('Historia')
        if(!process.argv.includes('--rc2')){
          await klik('Wybierz dzień w miesiącu')
          await js("var m=document.querySelector('main input[type=month]');m.value='2026-02';m.dispatchEvent(new Event('input'))")
          await klik('Następny miesiąc')
          await js("[...document.querySelectorAll('[data-dzien]')].find(e=>e.dataset.dzien==='2026-03-03').click()")
          await czekaj("!!document.querySelector('[data-dzien][aria-pressed=true]')")
          await foto('kalendarz')
        }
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
      if(process.argv.includes('--gpx')){
        const id=await x.wejdz('ania')
        await otworz(id)
        await klik('Historia')
        await klik('Wczytaj plik treningu')
        const wybierz=async()=>{
          await js(`(()=>{
            const p=document.querySelector('.samodzielny-gpx input[type=file]'),d=new DataTransfer()
            d.items.add(new File([new Uint8Array(${JSON.stringify([...probaGpx()])})],'proba.gpx'))
            p.files=d.files
            p.dispatchEvent(new Event('change'))
          })()`)
          await czekaj("[...document.querySelectorAll('.samodzielny-gpx button')].some(b=>b.textContent==='Zapisz trening')")
        }
        await wybierz()
        await klik('Nie zapisuj, zamknij podgląd')
        assert.deepEqual((await x.dziennik(id)).wpisy,[])
        await wybierz()
        await foto('gpx-bez-planu')
        await klik('Zapisz trening')
        await czekaj("document.body.innerText.includes('Bieg GPX zapisany')")
        await wybierz()
        await klik('Zapisz trening')
        await czekaj("document.body.innerText.includes('Ten bieg jest już')")
        await cdp('Page.navigate',{url:'about:blank'})
        await x.restart()
        const m=await x.dziennik(await x.wejdz('ania'))
        assert.deepEqual(m.wpisy.map(w=>[w.dostawca,w.metry,w.czas,w.ruch]),[['gpx',1001,210,null]])
        return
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
      if(!process.argv.includes('--rc2'))await czekaj("document.body.innerText.includes('Segmenty GPX · 1')")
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
        if(['Kalendarz','Wiesław Next','World'].includes(nazwa)){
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
      for(const n of [null,'Mój dzień','Historia','Jedzenie','Odznaki','Miasto Dobra','Społeczność','Profil','Cele','Wyzwania','Pojedynki','Starty','Moje wizyty','Wiadomości','Kalendarz','Wiesław Next','World'])await ekran('ania','zawodnik',n)
      for(const n of [null,'Raport sezonu','Analiza serii','Wiadomości'])await ekran('piotr','trener',n)
      for(const n of [null,'Podcast Studio','Oprowadź gościa'])await ekran('ewa','wlasciciel',n)
      console.log('Próby stron',wyniki.length,bledy)
    }
    const trener=await x.wejdz('piotr','trener')
    const id=await x.wejdz('ania')
    const zawiera=t=>czekaj("document.querySelector('main').innerText.includes("+JSON.stringify(t)+")")
    if(process.argv.includes('--generator')){
      await otworz(id)
      await klik('Generator planu')
      await js("(()=>{const r=document.querySelector('main .wiersz');[...r.querySelectorAll('select,input:not([aria-hidden])')].forEach((p,i)=>p.value=['10k','4','2027-03-21','5:00','30','','0'][i])})()")
      await klik('Ułóż plan')
      await zawiera('Tydzień 12')
      assert.ok(await js("JSON.parse(decodeURIComponent(document.querySelector('main a[download]').href.split(',')[1])).treningi.length>=70"))
      await foto('generator')
      await klik('Wróć do tygodnia')
      await klik('Jedzenie')
      await js("document.querySelector('main input[type=number]').value=350")
      await klik('Dodaj posiłek')
      await js("document.querySelector('main input[type=date]').value='2026-12-23'")
      await klik('Pokaż posiłki')
      await js("Array.from(document.querySelectorAll('main button')).find(b=>b.textContent.startsWith('Wstaw na dziś')).click()")
      await czekaj("document.querySelector('main input[type=number]').value==='350'")
      await klik('Dodaj posiłek')
      await zawiera('700 kcal')
      await foto('ponowienie')
      const data='2026-12-23'
      await s.ok('kuchnia',{title:'Płatki',wersja:0,data,kcal:300,bialko:10,tluszcz:5,wegle:55},id)
      await s.ok('kuchnia',{title:'Owsianka',instrukcja:'Wymieszaj.',wersja:1,data,ingredients:[{id:1,gramy:50}]},id)
      await klik('Produkty, przepisy i cel')
      await js("document.querySelector('.katalog details').open=true")
      await klik('Dodaj do ulubionych')
      await zawiera('Tylko ulubione przepisy (1)')
      await js("document.querySelector('.kuchnia input[type=checkbox]:not([hidden])')&&Array.from(document.querySelectorAll('.kuchnia label')).find(l=>l.textContent.includes('Tylko ulubione')).querySelector('input').click()")
      assert.equal(await js("document.querySelectorAll('.katalog details').length"),1)
      await js("document.querySelector('.katalog details').open=true")
      await klik('Usuń z ulubionych')
      await zawiera('Tylko ulubione przepisy (0)')
      return
    }
    if(process.argv.includes('--tekst')){
      async function rozmowa(konto,tekst,oczekiwany){
        await otworz(konto)
        await klik('Wiadomości')
        if(oczekiwany)await zawiera(oczekiwany)
        if(!tekst)return
        await js("(()=>{const p=document.querySelector('main textarea');p.value="+JSON.stringify(tekst)+";p.dispatchEvent(new Event('input'))})()")
        await klik('Wyślij tekst')
        await zawiera(tekst)
      }
      const a='Czy jutro mogę zrobić dłuższą rozgrzewkę?',b='Tak, zacznij spokojnie.'
      await rozmowa(id,a)
      await rozmowa(trener,b,a)
      await cdp('Page.navigate',{url:'about:blank'})
      await x.restart()
      await rozmowa(await x.wejdz('ania'),null,b)
      await zawiera(a)
      await foto('tekst')
      return
    }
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
    if(process.argv.includes('--obieg'))await js("[...document.querySelectorAll('main label')].find(l=>l.textContent.includes('Widoczność')).querySelector('select').value='publiczny'")
    await klik('Zapisz profil')
    if(process.argv.includes('--obieg')){
      const nowa=id
      await otworz(id)
      await klik('Społeczność')
      await zawiera('Publikowanie jest niedostępne')
      const druga=await x.wejdz('ela')
      const {zatwierdzenie}=await import('./fit-probny.mjs')
      for(const [konto,token] of [['ania',id],['ela',druga]]){
        const wpis=await x.bieg(konto,token,Date.parse('2026-12-22T09:00Z'))
        await s.her(token,zatwierdzenie(wpis,'f'.repeat(32)))
        assert.equal((await s.her(token,{typ:'stan'})).mozePisac,true)
      }
      await otworz(nowa)
      await klik('Odznaki')
      await klik('Następne odznaki')
      await klik('Poprzednie odznaki')
      await js("var filtr=[...document.querySelectorAll('main label')].find(l=>l.textContent.includes('Szukaj odznaki')).querySelector('input');filtr.value='xyz987654';filtr.dispatchEvent(new Event('input',{bubbles:true}))")
      await zawiera('Brak odznak dla tych filtrów')
      await otworz(nowa)
      await klik('Wyzwania')
      await zawiera('Ten miesiąc')
      assert.ok(await js("document.querySelectorAll('main progress').length>0"))
      await zawiera('Dla Fabianka')
      await foto('wyzwania')
      await otworz(nowa)
      await klik('Społeczność')
      await js("document.querySelector('main article input[maxlength=\"280\"]').value='Trening próbny II'")
      await klik('Dodaj wpis')
      await zawiera('Widoczne tylko dla Ciebie')
      await otworz(nowa)
      await klik('Społeczność')
      await zawiera('Trening próbny II')
      await klik('Edytuj wpis')
      await js("[...document.querySelectorAll('main label')].find(l=>l.textContent.includes('Odbiorcy po zmianie')).querySelector('select').value='publiczny'")
      await klik('Zapisz zmianę')
      await otworz(druga)
      await klik('Profil')
      await js("[...document.querySelectorAll('label')].find(l=>l.textContent.includes('Moja nazwa')).querySelector('input').value='Ela Testowa'")
      await js("[...document.querySelectorAll('main label')].find(l=>l.textContent.includes('Widoczność')).querySelector('select').value='publiczny'")
      await klik('Zapisz profil')
      await otworz(druga)
      await klik('Społeczność')
      await zawiera('Trening próbny II')
      await klik('Brawo')
      await zawiera('Brawa · 1')
      await js("[...document.querySelectorAll('main label')].find(l=>l.textContent==='Komentarz').querySelector('input').value='Gratulacje II'")
      await klik('Dodaj komentarz')
      await otworz(nowa)
      await klik('Społeczność')
      await zawiera('Gratulacje II')
      await foto('obieg')
      await klik('Cofnij publikację')
      await otworz(druga)
      await klik('Społeczność')
      assert.equal(await js("document.body.innerText.includes('Trening próbny II')"),false)
      await otworz(nowa)
      await klik('Społeczność')
      await klik('Usuń wpis')
      assert.equal(await js("document.body.innerText.includes('Trening próbny II')"),false)
      return
    }
    await otworz(id)
    await klik('Wiadomości')
    const wiadomosc=await js("[...document.querySelectorAll('main label')].find(l=>l.textContent.includes('Wiadomość')).querySelector('select').selectedOptions[0].textContent")
    await klik('Wyślij')
    await otworz(trener)
    await klik('Wiadomości')
    await zawiera(wiadomosc)
    await klik('Oznacz jako przeczytaną')
    await js("document.querySelector('main label select') && ([...document.querySelectorAll('main label')].find(l=>l.textContent.includes('Wiadomość')).querySelector('select').selectedIndex=3)")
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
    // Zegar strony grafiku zgodny z datą syntetycznego serwera.
    await cdp('Page.addScriptToEvaluateOnNewDocument',{source:"window.Date=class extends Date{constructor(...a){super(...(a.length?a:['2026-12-23T17:00:00Z']))}}"})
    await otworz(wl)
    await js("document.querySelector('.nowe-zajecia').open=true")
    await js("document.querySelector('.nowe-zajecia input[type=text]').value='Lekcja testowa';document.querySelector('.nowe-zajecia input[type=time]').value='16:00';document.querySelector('.nowe-zajecia button').click()")
    await zawiera('Lekcja testowa')
    if(!process.argv.includes('--rc2')){
      assert.equal(await js("document.querySelector('.cykl-grafiku').open"),true)
      assert.match(await js("document.querySelector('.cykl-grafiku select').selectedOptions[0].textContent"),/Lekcja testowa/)
    }else await js("document.querySelector('.cykl-grafiku').open=true")
    // Terminy liczone od najwcześniejszej daty w formularzu: wpisana na sztywno data po tygodniu była już przeszła.
    const dzis=Date.parse(await js("document.querySelector('.cykl-grafiku input[type=date]').min")),terminy=[7,14,21].map(d=>new Date(dzis+d*864e5).toISOString().slice(0,10))
    await js(`(()=>{
      const r=document.querySelector('.cykl-grafiku')
      if(!r.querySelector('select').selectedOptions[0].textContent.includes('Lekcja testowa'))return
      r.querySelector('input[type=date]').value='${terminy[0]}'
      r.querySelector('input[type=number]').value=3
    })()`)
    await klik('Pokaż terminy')
    assert.equal(await js("document.querySelectorAll('.termin-cyklu input').length"),3)
    await js("document.querySelectorAll('.termin-cyklu input')[1].click()")
    await klik('Zapisz wybrane terminy')
    const cykl=(await s.ok('studio',{},wl)).zajecia.filter(w=>w.nazwa==='Lekcja testowa'&&w.data)
    assert.deepEqual(cykl.map(w=>w.data).sort(),[terminy[0],terminy[2]])
    await foto('grafik')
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
    await zawiera('Dzięki za wiadomość.')
    if(!process.argv.includes('--rc2'))await zawiera('TY · OZNACZONA JAKO PRZECZYTANA')
    await foto('skrzynka')
    assert.deepEqual(bledy,[])
  }finally{await s.stop()}
})
