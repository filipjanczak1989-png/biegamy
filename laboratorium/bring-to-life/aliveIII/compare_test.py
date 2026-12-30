from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=1366,height=980));p.on('pageerror',lambda e:print(e))
 p.goto('http://127.0.0.1:8690/Portrety.html')
 for pose in ['listen','quiet','focus','think','unsure','smile','still']:
  p.click('[data-key='+pose+']');p.wait_for_timeout(330)
  p.screenshot(path=pose+'.png',full_page=True)
 p.click('[data-key=listen]');p.wait_for_timeout(330)
 p.evaluate("""()=>{window.times=[];const m=document.querySelector('.mouth'),fn=m.animate.bind(m);m.animate=(...args)=>{times.push(Math.round(player.currentTime*1000));return fn(...args)}}""")
 for lite in [False,True]:
  if lite:p.click('#lite')
  p.evaluate('times.length=0;player.play()')
  p.wait_for_function('player.ended',timeout=7000)
  t=p.evaluate('times');print(lite,t)
  assert len(t)==(0 if lite else 8)
 p.set_viewport_size(dict(width=360,height=800))
 assert p.evaluate('document.documentElement.scrollWidth===360')
