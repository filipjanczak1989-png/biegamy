"""Actual Chromium screenshots of the portrait during scripted local playback signals."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json,time
stub=Path(__file__).with_name('events.js').read_text()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 for version in ('BEFORE','LAB'):
  p=b.new_page(viewport=dict(width=1366,height=584))
  p.add_init_script(stub+';Object.defineProperty(speechSynthesis,"speaking",{get:()=>playing})')
  p.goto(os.environ[version]);p.wait_for_selector('#talk:enabled')
  p.select_option('#lite','full')
  p.click('#sample')
  p.evaluate("words[0].dispatchEvent(Object.assign(new Event('boundary'),{charIndex:0,charLength:4,name:'word'}))")
  p.wait_for_timeout(950)
  clip=p.locator('.eyes').bounding_box()
  clip.update(x=clip['x']-38,y=clip['y']-46,width=clip['width']+76,height=175)
  times=[]
  for i in range(12):
   times.append(p.evaluate('Math.round(performance.now())'))
   p.screenshot(path=f'{version}{i}.png',clip=clip)
  print(version,[t-times[0] for t in times])
  p.click('#stop');p.close()
 b.close()
