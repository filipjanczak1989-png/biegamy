"""No local device support, deliberate Web Speech absence."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=360,height=800),is_mobile=True)
 p.set_default_timeout(6000)
 p.add_init_script("""for(const name of ['SpeechRecognition','webkitSpeechRecognition','speechSynthesis'])Object.defineProperty(window,name,{value:undefined})""")
 p.goto(os.environ['LAB'])
 p.click('#sample')
 print(p.inner_text('#voiceInfo'))
 assert 'polski' in p.inner_text('#voiceInfo')
 p.click('#sound summary')
 p.click('#talk')
 p.wait_for_selector('body[data-stan=wstrzymana]')
 print(p.inner_text('#hint'))
 assert 'napisać' in p.inner_text('#hint')
 p.click('#write summary');p.fill('#message','Co dziś w planie?');p.press('#message','Enter')
 p.wait_for_selector('#history:visible')
 assert p.inner_text('#reply')
 print('PASS no mic, no voice, typed response')
