from playwright.sync_api import sync_playwright
from pathlib import Path
import os
out=Path(os.environ.get('OUT','/tmp/nr03'))
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
    for name,actions in [
        ('interwaly','go next next lap tab1 tab2 tab0 talk answer back lock unlock yes pause resume '+'next '*12+'pause finish summary analysis down up summary down feel share back up sync consent'),
        ('spacer','theme stylesun mode2 lab err-net go next lab err-gps help retry lab crash resume pause discard back finish summary analysis summary down')]:
        if os.getenv("ONLY",name)!=name:continue
        size=dict(width=390,height=844)
        ctx=browser.new_context(viewport=size,record_video_dir=str(out),record_video_size=size,has_touch=True)
        p=ctx.new_page()
        p.set_default_timeout(4000)
        p.goto(os.getenv('URL','http://127.0.0.1:8321/native-run/ekran/'))
        p.wait_for_timeout(1200)
        for a in actions.split():
            if a in ['down','up']:
                p.evaluate("window.scrollTo({top:"+('2000' if a=='down' else '0')+",behavior:'smooth'})")
            elif a=='feel':p.select_option('#feeling',label='W sam raz')
            else:
                button=p.locator('dialog[open]' if p.locator('dialog[open]').count() else 'main').locator('[data-a="'+a+'"]:visible')
                button.scroll_into_view_if_needed()
                pos=button.bounding_box()
                p.evaluate("""r=>{const dot=document.createElement('span')
                dot.style='position:fixed;z-index:99;pointer-events:none;border:3px solid white;box-shadow:0 0 0 2px black;border-radius:50%;width:30px;height:30px;left:'+(r.x+r.width/2-15)+'px;top:'+(r.y+r.height/2-15)+'px'
                ;(document.querySelector('dialog[open]')||document.body).append(dot)
                setTimeout(()=>dot.remove(),280)}""",pos)
                p.wait_for_timeout(220)
                button.tap()
            p.wait_for_timeout(890)
        p.wait_for_timeout(1200)
        ctx.close()
        Path(p.video.path()).rename(out/(name+'.webm'))
        print(name,flush=True)
