import time
start=time.monotonic()
previous=stops=0
while time.monotonic()-start<650:
 p.wait_for_timeout(3000)
 m=int(q('#metry').inner_text().split()[0])
 state=q('canvas').get_attribute('data-pauza')
 print('rower',round(time.monotonic()-start,1),m,state)
 if not q('canvas').evaluate("c=>document.body.classList.contains('gra')"):break
 if q('#pauza').is_visible() and q('#pauza').inner_text()=='Wznów':
  q('#pauza').click()
  stops+=1
 if q('#wezel button').first.is_visible():q('#wezel button').first.click()
 assert m>=previous
 previous=m
print('pauzy',stops,'wynik',q('#info').inner_text())
