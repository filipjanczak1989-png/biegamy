from test import *
p=b.new_page(viewport=dict(width=320,height=568))
p.set_default_timeout(5000)
calls=[]
p.on('request',lambda r:calls.append(r.url[:40]) if r.url.startswith('http') else None)
p.context.set_offline(True)
p.set_content((L/'Galeria.html').read_text(encoding='utf-8'))
n=p.locator('option').count()
assert n==29
for i in range(n):
 p.select_option('#menu',str(i))
 p.evaluate('()=>Promise.all([...document.querySelectorAll("figure img")].map(x=>x.decode()))')
 assert p.evaluate('document.documentElement.scrollWidth')<=320
p.click('figure button')
p.keyboard.press('Escape')
p.click('#next')
print('Galeria',n,'ekranów')
p=b.new_page(viewport=dict(width=360,height=800));p.on('request',lambda r:calls.append(r.url[:40]) if r.url.startswith('http') else None);p.context.set_offline(True)
p.set_content((L/'Trening.html').read_text(encoding='utf-8'))
p.keyboard.press('Tab')
p.keyboard.press('Tab')
with p.expect_file_chooser() as fc:p.keyboard.press('Enter')
fc.value.set_files(L/'Poranek.fit')
p.wait_for_selector('.jr-intro')
p.locator('.jr-intro button').first.focus()
p.keyboard.press('Enter')
p.wait_for_timeout(1450)
assert float(p.locator('.jr-controls input').input_value())>0
print('Odtwarzanie offline OK. Liczba żądań HTTP',len(calls))
assert not calls
b.close()
