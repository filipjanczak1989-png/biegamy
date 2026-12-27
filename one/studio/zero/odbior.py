"""Lokalny test z atrapami Web Bluetooth, bez radia i uprawnień."""
import json, os, subprocess, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

mock = """
window.testy=[]
Object.defineProperty(navigator,'bluetooth',{value:{
 getAvailability:async()=>true,
 async requestDevice({filters}){
  if(filters.length!==5)throw Error()
  const d=new EventTarget(),c=new EventTarget()
  const i=testy.length
  d.id='tajny'+i;d.name='fikcyjny'+i
  d.gatt={
   disconnect(){d.off=true},
   connect:async()=>({getPrimaryService:async id=>{
    if(id!==[0x1826,0x180d,0x1818][i])throw Error()
    return {getCharacteristic:async nr=>{
     if(nr!==[0x2ad2,0x2a37,0x2a63][i])throw Error()
     return c
    }}
   }})
  }
  c.properties={notify:true}
  c.startNotifications=async()=>{}
  testy.push({c,d})
  return d
 }
}})
window.daj=()=>{
 const ramki=[[84,0,8,7,164,0,1,0,0,185,0],[6,127],[0,0,213,0]]
 testy.forEach(({c},i)=>{
  c.value=new DataView(Uint8Array.from(ramki[i]).buffer)
  c.dispatchEvent(new Event('characteristicvaluechanged'))
 })
}
"""
with tempfile.TemporaryDirectory() as katalog, sync_playwright() as pw:
    env=dict(os.environ,TEST_ZERO=katalog)
    proc=subprocess.Popen(['node','--input-type=module','-e',"""
      import {centrum} from './one/delivery/centrum.mjs'
      const profil=process.env.TEST_ZERO
      const c=await centrum({profil,root:profil,start:()=>{},refs:async()=>[]})
      console.log(c.adres)
    """],env=env,cwd=os.environ['BM_CENTRUM'],stdout=subprocess.PIPE,text=True)
    try:
        url=proc.stdout.readline().strip()
        b=pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'),args=['--enable-unsafe-swiftshader'])
        p=b.new_page(viewport=dict(width=800,height=700))
        p.set_default_timeout(12000)
        err=[]
        p.on('pageerror',lambda e:err.append(str(e)))
        p.add_init_script(mock)
        p.goto(url)
        p.locator('#panel summary').click()
        def el(n):return p.locator('#panel #'+n)
        def klik(n):el(n).click()
        def wyb(n,v):el(n).select_option(v)
        def txt(n):return el(n).inner_text()
        wyb('sport','rower')
        wyb('typ','adapter')
        assert p.evaluate('testy.length')==0
        for i in range(3):
            klik('dodaj')
            expect(el('status')).to_contain_text('fikcyjny'+str(i)+' · połączono')
        expect(el('pochodzenie')).to_contain_text('SPRZĘT')
        expect(el('gotowosc')).to_contain_text('Brak bieżących')
        p.evaluate('daj()');p.wait_for_timeout(240)
        for s in ['18,0 km/h','82,0 rpm','185 W','127 bpm']:assert s in txt('dane'),txt('dane')
        p.get_by_label('Moc · źródło',exact=True).select_option('3')
        assert '213 W' in txt('dane')
        with p.expect_download() as e:klik('raport')
        f=Path(katalog)/'anon.json'
        e.value.save_as(f)
        assert not any(x in f.read_text() for x in ['tajny','fikcyjny','213','127'])
        assert json.loads(f.read_text())['zrodla'][2]['wybrane']==['wat']
        p.evaluate("""()=>{testy[0].d.dispatchEvent(new Event('gattserverdisconnected'))
         navigator.bluetooth.requestDevice=async()=>testy[0].d}""")
        expect(el('status')).to_contain_text('rozłączono')
        klik('dodaj')
        expect(el('status')).to_contain_text('ponownie')
        klik('stop')
        assert p.evaluate('testy.every(x=>x.d.off)')
        print('FTMS + HR + CPS, wybór i eksport OK')
        for hz in ['0.5','1','2','4','5','8','10','15','20']:
            klik('czysc')
            wyb('typ','demo')
            expect(el('pochodzenie')).to_contain_text('SYMULACJA')
            wyb('hz',hz)
            klik('dodaj');klik('start')
            p.wait_for_timeout(1200)
            wyb('tempo','18')
            def start():
                for _ in range(6):
                    if el('start').is_enabled():klik('start')
                    p.wait_for_timeout(250)
                    if el('pauza').is_enabled():return
                raise AssertionError(txt('komunikat'))
            start()
            expect(el('licznik')).not_to_contain_text('World 0.0 m')
            assert 'World ' in txt('licznik')
            print(hz,txt('licznik'),flush=True)
            if hz=='1':
                p.evaluate('()=>{const t=performance.now();while(performance.now()-t<650){}}')
                expect(el('start')).to_have_text('Wznów')
                x=txt('licznik')
                p.wait_for_timeout(1400)
                assert x==txt('licznik')
                print('650 ms',txt('komunikat'))
                start()
                p.wait_for_timeout(1300)
                # Headless utrzymuje wszystkie karty na pierwszym planie.
                p.evaluate("""()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true})
                 document.dispatchEvent(new Event('visibilitychange'))}""")
                expect(el('status')).to_contain_text('Rozłączono')
                p.evaluate("()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))}")
                sesja=p.context.new_cdp_session(p)
                sesja.send('Page.setWebLifecycleState',{'state':'frozen'})
                p.wait_for_timeout(900)
                sesja.send('Page.setWebLifecycleState',{'state':'active'})
                expect(el('status')).to_contain_text('Rozłączono')
                assert not el('pauza').is_enabled()
                print('Symulowane ukrycie karty i powrót',txt('komunikat'))
            else:
                klik('przerwa')
                expect(el('start')).to_have_text('Wznów')
                x=txt('licznik')
                klik('przerwa');p.wait_for_timeout(2500)
                assert x==txt('licznik')
            klik('koniec')
        assert not err,err
        b.close()
    finally:proc.terminate()
