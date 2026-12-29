"""Lokalny Chromium, syntetyczne odcinki, bez prawdziwych kont i bez dostępu do sieci."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
files = {'/szkic.mjs': root/'alpha/mobile/szkic.mjs', '/bez-internetu.mjs': root/'convergence/bez-internetu.mjs', '/odcinki.mjs': root/'odcinki.mjs'}

def serve(route):
    path = route.request.url.removeprefix('http://127.0.0.1/')
    if path == '':
        return route.fulfill(content_type='text/html', body='<meta name="one-plan-alpha" content="tak">')
    if '/'+path in files:
        return route.fulfill(content_type='text/javascript', body=files['/'+path].read_text())
    route.abort()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
    context = browser.new_context()
    context.route('**/*', serve)
    def karta():
        page=context.new_page()
        page.goto('http://127.0.0.1/')
        page.evaluate("""async()=>{
          const m=await import('/szkic.mjs')
          const k={konto:'kasia',org:'lab',rola:'zawodnik',zdrowie:{odczucia:true}}
          const api=async typ=>typ==='kontekst'?k:{owner:m.kontekst(k),kod:'1234'.repeat(8)}
          api.kto=()=>k.konto
          document.body.innerHTML='<details open><div class="wiersz">'+('<input>'.repeat(10))+'</div></details>'
          window.pole=document.querySelector('details')
          window.dane={tempo:'',wiersze:[]}
          window.zamknij=m.szkic(pole,[...pole.querySelectorAll('input')],api,{
            odczytaj:()=>dane,przywroc:z=>{window.dane=z}
          })
        }""")
        return page
    a=karta()
    original=a.evaluate("""()=>{
      dane.tempo='5:30'
      dane.wiersze=[
        {rodzajOdcinka:'powtorzenie',ile:'4',metry:'400',czas:'1:40'},
        {rodzajOdcinka:'przerwa',ile:'3',metry:'0',czas:'0:45'},
        {rodzajOdcinka:'miedzyczas',ile:'1',metry:'1000',czas:'5:29'}]
      pole.dispatchEvent(new Event('one-zmiana-odcinkow'))
      return dane
    }""")
    a.get_by_text('Zachowane na tym',exact=False).first.wait_for(state='attached',timeout=8000)
    a.close()
    b=karta()
    b.get_by_text('Przywróć ten bieg').click(timeout=8000)
    b.wait_for_function("()=>dane.wiersze.length===3",timeout=6000)
    assert b.evaluate("dane")==original
    b.evaluate('zamknij()')
    assert b.evaluate("!Object.keys(localStorage).some(x=>x.startsWith('one-szkic-'))")
    print('OK adapter • odcinki, kolejność i tempo po zamknięciu karty, usunięcie po potwierdzeniu')
    browser.close()
