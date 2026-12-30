from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import os
with ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler) as s,sync_playwright() as pw:
    Thread(target=s.serve_forever,daemon=True).start()
    b=pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM','/usr/bin/chromium'))
    p=b.new_page()
    p.goto('http://127.0.0.1:%d/demo.html'%s.server_port)
    q=p.locator('output')
    for label in ['Plik lokalny','Pamięć podręczna']:
        p.click('#pause')
        p.wait_for_function('t=>document.querySelector("output").textContent.startsWith(t)',arg=label,timeout=6000)
        print(q.inner_text())
    p.click('#distance')
    p.wait_for_timeout(500)
    p.click('#stop')
    p.wait_for_function('document.querySelector("output").textContent==="Przerwano."',timeout=3000)
    print(q.inner_text())
    b.close()
    s.shutdown()
