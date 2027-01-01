from start import *
from threading import Thread
from playwright.sync_api import sync_playwright
s,url=server();Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page(locale='en-US',viewport=dict(width=390,height=844));p.on('pageerror',lambda e: print(e.stack));p.on('response',lambda r:print('Brak',r.url) if not r.ok else None)
 p.goto(url);p.wait_for_timeout(500);print(p.locator('body').inner_text()[:360]);p.screenshot(path='/tmp/s13.png')
