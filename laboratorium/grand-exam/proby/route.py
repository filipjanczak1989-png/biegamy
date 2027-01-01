from ui import *
size(1366,584);enter('Filip','Zawodnik')
click('Trening');click('Historia');click('Mapa i analiza · FIT, GPX lub TCX',None)
q=p.locator('[data-blok=analiza-pliku]')
q.locator('input[type=file]').set_input_files(Path(__file__).with_name('trasa.fit'))
r=q.get_by_text('Odtwórz',exact=True);r.evaluate("el=>el.scrollIntoView({block:'center'})");r.click();p.wait_for_timeout(2400);shot('replay');print(q.inner_text()[660:803]);size(360,800);q.locator('button').nth(5).click();shot('route');print(p.evaluate("document.documentElement.scrollWidth"))
b.close()
