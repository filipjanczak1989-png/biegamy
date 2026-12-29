"""Uruchom przy działającym serwerze lokalnym z katalogu repozytorium."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json, os

out=Path(os.environ.get('OUT','/tmp/nr03'))
out.mkdir(exist_ok=True)
url=os.getenv('URL','http://127.0.0.1:8321/native-run/ekran/')
errors=[]
checks=[]
def click(*actions):
    for a in actions:
        p.locator('[data-a="'+a+'"]').click()
def text(t):
    assert t in p.inner_text('body'), (t,p.inner_text('body'))
def shot(name):
    p.screenshot(path=out/(name+'.png'),full_page=True)
def audit(view):
    size=p.evaluate("""() => ({overflow:document.documentElement.scrollWidth-innerWidth,
       height:document.body.scrollHeight-innerHeight,
       short:[...document.querySelectorAll('main button')].filter(b=>b.offsetHeight<44||b.offsetWidth<44).map(b=>b.innerText),
       pause:document.querySelector('[data-a=pause]')?.getBoundingClientRect().bottom})""")
    checks.append(dict(width=w,theme=theme,view=view,**size))
    if view in ['start','tempo','dane','mapa','pauza']:assert size['height']==0,checks[-1]
    assert size['overflow']<=0 and not size['short'],checks[-1]
    assert (size.get('pause') or 0)<=h,checks[-1]
    if w==390:
        shot(theme+'-'+view)
        violations=p.evaluate("""async()=> (await axe.run()).violations.map(v=>[v.id,v.nodes.map(n=>n.target)])""")
        if violations:errors.append([theme,view,violations])
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
    p=browser.new_context().new_page()
    p.set_default_timeout(2500)
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(url)
    p.add_script_tag(path=os.environ['AXE'])
    for w,h in [(320,568),(360,640),(375,667),(390,844),(412,915),(430,932),(768,1024)]:
        p.set_viewport_size(dict(width=w,height=h))
        for theme in ['night','day','sun']:
            click('theme','style'+('' if theme=='night' else theme))
            audit('start')
            click('go','next','next')
            audit('tempo')
            click('tab1')
            audit('dane')
            click('tab2')
            audit('mapa')
            click('pause')
            audit('pauza')
            click('finish','summary')
            audit('wynik')
            click('analysis')
            audit('analiza')
            click('summary','reset')
        print(w,flush=True)
    (out/'wymiary.json').write_text(json.dumps(checks,indent=1))
    p.set_viewport_size(dict(width=390,height=844))
    click('theme','style','go')
    for i in range(15):
        if i:click('next')
        if i in (2,4,6,8,10,12):text('Odcinek '+str(i//2)+'/6')
        shot('etap-%02d'%i)
    text('Plan wykonany')
    click('lock')
    p.reload()
    text('Odblokuj')
    click('unlock','yes','lap','pause')
    p.reload()
    text('Pauza')
    click('discard','back','resume','talk','answer','back','pause','finish','summary')
    text('9,80')
    text('bez wysyłki')
    p.fill('#note','sekret')
    click('analysis','summary')
    assert p.input_value('#note')=='sekret'
    click('share')
    assert 'sekret' not in p.inner_text('dialog')
    shot('karta')
    with p.expect_download() as dl:click('download')
    assert 'sekret' not in dl.value.path().read_text()
    click('sync','consent')
    text('zsynchronizowano')
    click('reset','mode2','go','next')
    text('22:00')
    for err in ['gps','net','audio','battery','voice','space','conflict']:
        click('lab','err-'+err)
        shot('problem-'+err)
        click('help')
        if err=='conflict':click('local')
        click('retry')
        if err=='gps':text('zaniżony')
    click('lab','crash')
    shot('awaria')
    p.reload()
    text('Przerwa w pomiarze')
    click('resume','pause','discard','reset')
    for i in [1,3]:
        click('mode'+str(i),'go','next','pause','finish','summary','reset')
    p.focus('[data-a=go]')
    p.keyboard.press('Enter')
    p.focus('[data-a=pause]')
    p.keyboard.press('Space')
    text('Pauza')
    click('finish')
    p.keyboard.press('Escape')
    text('Wznów')
    assert p.evaluate('document.activeElement.dataset.a')=='finish'
    (out/'axe-errors.json').write_text(json.dumps(errors,indent=1))
    assert not errors,errors[:3]
    print('PASS',len(checks))
    # Zamknięcie karty, inne okno tej samej przeglądarki, a potem powrót.
    click('resume','next')
    ctx=p.context
    keep=ctx.new_page()
    p.close()
    p=ctx.new_page()
    p.set_default_timeout(2500)
    p.goto(url)
    text('Pauza')
    text('4:00')
    click('lab','crash','back','finish','summary')
    text('bez wysyłki')
    click('reset','mode0','go','next','next')
    p.add_script_tag(path=os.environ['AXE'])
    for a in ['talk','pause','finish','discard']:
        click(a)
        if a=='pause':continue
        v=p.evaluate('async()=> (await axe.run()).violations.map(v=>v.id)')
        assert not v,(a,v)
        click('back')
    click('resume')
    p.set_viewport_size(dict(width=320,height=568))
    p.add_style_tag(content='html{font-size:200%}')
    assert p.evaluate('document.documentElement.scrollWidth')<=320
    print('PASS powrót, dialogi i 200%')
