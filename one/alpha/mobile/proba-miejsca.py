"""Osobny klient kontraktu, syntetyczny klucz testowy. BM_CHROMIUM + Playwright."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from pathlib import Path
from tempfile import TemporaryDirectory
import os
from playwright.sync_api import sync_playwright
here=Path(__file__).resolve().parent
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
    def do_GET(self):
        paths={'/miejsce.mjs':here/'miejsce.mjs','/bez-internetu.mjs':here.parents[1]/'convergence/bez-internetu.mjs'}
        if self.path=='/':data=b'<meta name="one-plan-alpha" content="tak">';mime='text/html'
        elif self.path in paths:data=paths[self.path].read_bytes();mime='text/javascript'
        else:return self.send_error(404)
        self.send_response(200);self.send_header('Content-Type',mime);self.end_headers();self.wfile.write(data)
def server(port):
    s=ThreadingHTTPServer(('127.0.0.1',port),Handler)
    Thread(target=s.serve_forever,daemon=True).start()
    return s
init="""async()=>{
 const {pamiec}=await import('/miejsce.mjs')
 window.tx=(await import('/bez-internetu.mjs')).transakcjaKopii
 window.port=(owner='Kasia',typ='miejsce')=>pamiec({owner,kod:'1'.repeat(32),typ,aktualna:()=>true,zgodaFormularza:()=>true})
 window.m=await port()
 window.f=await port('Kasia','formularz')
 return [await m.odczytaj(),await f.odczytaj()]
}"""
stan=dict(ekran='analiza',trening='trening-syntetyczny-7',tydzien='2026-12-21',data='2026-12-23',
          filtry={'rodzaj':['bieznia','zawody']},analiza=9,porownanie=[7,9],znajomy='kolega',wpis=8,zawodnik=44,przewiniecie=378.25)
def form(rodzaj):
    return dict(rodzaj=rodzaj,pola=dict(km='7,31',czas='43:00',ruch='40:00',tempo='5:53',odczucie='dobrze'),
                nagrody=False,notatka='syntetyczna poprawka',poprawione=['km'],operacja='uuid-test',wynik='nieznany',
                odcinki=[dict(typ='powtorzenie',ile=4,m=1000,czas='5:00'),dict(typ='przerwa',czas='1:00')])
with TemporaryDirectory() as d,sync_playwright() as pw:
    s=server(0);port=s.server_port
    def start():
        global b,p
        b=pw.chromium.launch_persistent_context(d,executable_path=os.getenv('BM_CHROMIUM'))
        p=b.pages[0];p.goto(f'http://127.0.0.1:{port}/')
        return p.evaluate(init)
    try:
        assert start()==[None,None]
        p.evaluate('x=>m.zapisz(x)',stan)
        for t in ['bieg','zawody','bieznia','trener','ocr','gpx','fit','tcx']:
            expected=[stan,form(t)]
            p.evaluate('x=>f.zapisz(x)',expected[1]);p.reload()
            assert p.evaluate(init)==expected
            print('reload',t,'OK')
        assert not any(v in p.evaluate('JSON.stringify(localStorage)') for v in ['Kasia',stan['trening'],'syntetyczna poprawka'])
        b.set_offline(True)
        assert p.evaluate(init)==expected
        p.evaluate('x=>m.zapisz(x)',stan)
        b.close();s.shutdown();s.server_close();s=server(port)
        assert start()==expected
        print('offline (ciepły), zamknięcie i restart serwera OK')
        for i in range(3):
            stan['przewiniecie']+=1
            p.evaluate('x=>m.zapisz(x)',stan)
            c=b.browser.new_browser_cdp_session()
            proc=next(x['id'] for x in c.send('SystemInfo.getProcessInfo')['processInfo'] if x['type']=='browser')
            assert d in Path(f'/proc/{proc}/cmdline').read_text()
            with b.expect_event('close',timeout=20000):os.kill(proc,9)
            assert start()==expected
            print('SIGKILL',i+1,'OK')
        assert p.evaluate("async()=>await (await port('Filip')).odczytaj()") is None
        p2=b.new_page();p2.goto(p.url);assert p2.evaluate(init)==expected
        p.evaluate('x=>m.zapisz(x)',stan)
        assert p2.evaluate('x=>m.zapisz(x).catch(e=>e.message)',stan)=='Konflikt'
        p2.evaluate('()=>tx(s=>{s.wspolne=true})')
        assert p.evaluate('()=>m.odczytaj().catch(e=>e.message)')=='Wspólne'
        p2.evaluate('()=>tx(s=>{s.wspolne=false})')
        assert p.evaluate(init)==[None,None]
        print('izolacja, konflikt i wspólne urządzenie OK')
    finally:
        s.shutdown();s.server_close()
