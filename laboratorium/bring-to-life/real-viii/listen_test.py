from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page(viewport=dict(width=1024,height=900))
 p.set_content(Path("Porownanie.html").read_text())
 p.wait_for_function('()=>clips.every(a=>a.duration>4)')
 print(p.evaluate('clips.map(a=>a.duration)'))
 p.screenshot(path='comparison.png',full_page=True)
 for w in [320,360,1366]:
  p.set_viewport_size(dict(width=w,height=584))
  assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
 p.click('#all')
 p.wait_for_function("()=>note.textContent==='Koniec odsłuchu'",timeout=42000)
 print('PASS')
