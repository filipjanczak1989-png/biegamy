"""Simulate delayed transport only. No change to room, reader or controller."""
import asyncio,os
from playwright.async_api import async_playwright
async def check():
 async with async_playwright() as pw:
  b=await pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  for case in ('stop','interrupt','memory','alarm'):
   p=await b.new_page(viewport=dict(width=360,height=800))
   gate=asyncio.Event()
   sent=asyncio.Event()
   async def transport(route):
    if route.request.post_data_json['action']!='ask':
     return await route.continue_()
    response=await route.fetch()
    sent.set()
    await gate.wait()
    await route.fulfill(response=response)
   await p.route('**/turn',transport)
   await p.goto(os.environ['LAB'])
   if case=='memory':await p.click('#remember')
   else:
    await p.click('#talk')
    await p.click('#alarm' if case=='alarm' else '#plan')
   await asyncio.wait_for(sent.wait(),8)
   await p.click('#talk' if case=='interrupt' else '#stop')
   gate.set()
   await p.wait_for_timeout(650)
   assert not await p.is_visible('#diagnostics') and not await p.inner_text('#known')
   assert not await p.inner_text('#reply')
   assert await p.is_visible('#stop')
   assert await p.is_visible('#danger') == (case=='alarm')
   if case=='alarm':await p.screenshot(path='late-alarm.png')
   await p.close()
   print(case,'PASS')
asyncio.run(check())
