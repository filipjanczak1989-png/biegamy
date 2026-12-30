from ui import *
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for kind in ['run','message','pain','plan']:
        uid='piotr' if kind=='plan' else 'ania'
        d=dict(overlay=bool(os.getenv('NR5_OVERLAY')),kind=kind,sha=sys.argv[1],status='INCOMPLETE')
        try:
            with scene(browser,sys.argv[1],uid) as (p,ask,login):
                field,value,preview,save=form(p,kind,True)
                field.focus()
                seen=[]
                def note(r):
                    if r.request.method=='POST':seen.append([r.request.post_data_json.get('typ'),r.status])
                p.on('response',note)
                ask('revoke')
                p.wait_for_timeout(6500)
                d['stillEditing']=field.is_visible()
                if d['stillEditing']:
                    if preview:click(p,preview)
                    if p.get_by_role('button',name=save,exact=True).is_visible():click(p,save)
                p.wait_for_timeout(600)
                d['notice']=p.locator('body').inner_text()[:180]
                d['requests']=seen.copy()
                assert any(s==401 for _,s in seen)
                enter(p,ask,uid)
                f=form(p,kind,False)[0]
                p.wait_for_timeout(600)
                btn=p.get_by_role('button',name=re.compile('Przywróć ten bieg|Odzyskaj szkic'))
                if btn.count():btn.first.click();p.wait_for_timeout(500)
                d['status']='PASS' if f.input_value()==value else 'BLOCK'
        except Exception as e:d['error']=str(e)[:230]
        print(json.dumps(d,ensure_ascii=False),flush=True)
