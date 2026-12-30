from probe import *
login(3)
tap('Dzisiaj');tap('Dodaj aktywność')
for i,v in enumerate(['7.31','43']):p.locator('dialog input[type=number]').nth(i).fill(v)
def values():
 return p.locator('dialog input[type=number]').evaluate_all('xs=>xs.map(e=>e.value)')[:3]
p.wait_for_timeout(2400)
print('draft',values(),p.locator('dialog').first.inner_text()[-200:])
p.reload();p.wait_for_timeout(3000)
print(p.inner_text('body')[:250])
if not p.locator('dialog[open]').count():
 if p.locator('.pf-niedokonczony button').count():p.locator('.pf-niedokonczony button').first.click()
 else:tap('Dodaj aktywność')
p.wait_for_timeout(950)
if p.get_by_text('Przywróć ten bieg',exact=True).is_visible():tap('Przywróć ten bieg')
print('recovered',values())
p.screenshot(path='one-form.png')
p.keyboard.press('Escape');p.wait_for_timeout(500)
for off in [True,False]:
 p.context.set_offline(off);p.wait_for_timeout(2200)
 print('offline',off,[x for x in p.inner_text('body').splitlines() if re.search('synchron|sieci|online|offline|połącze|zapis',x,re.I)][:6])
