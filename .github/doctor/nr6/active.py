from menu import *
from ui import click,form,enter
def trial(b,sha,case,d):
    with ui.scene(b,sha,'ania' if case=='retro' else 'piotr') as (p,ask,login):
        if case=='retro':
            f,val,preview,save=form(p,'run',True)
            click(p,preview)
            btn=p.get_by_role('button',name=save,exact=True).first
            btn.wait_for()
            d['before']=p.locator('main').inner_text()[:2700]
            btn.click()
            p.wait_for_timeout(800)
            d['after']=p.locator('main').inner_text()[:2700]
            d['records']=ask('runs','ania')
            assert d['records']==[[5427,2160]]
            d['warned']='sprzed' in d['before'].lower() and 'zgody' in d['before'].lower()
            d['visibleAfter']='Trener widzi ten trening.' in d['after']
            return 'INCOMPLETE'
        click(p,'Konto ela')
        click(p,'Kalendarz treningowy')
        click(p,'Zaplanuj pojedynczy dzień')
        p.get_by_label('Rodzaj treningu').first.select_option(label='Spokojny bieg')
        p.get_by_label('Dystans w km').first.fill('8')
        p.get_by_label('Opis trenera').first.fill('NR6 wyłącznie Ela')
        click(p,'Sprawdź trening')
        p.get_by_role('button',name='Zatwierdź trening').first.wait_for()
        assert 'Konto ela' in p.locator('main').inner_text()
        seen=[]
        def note(r):
            if r.request.method=='POST':
                data=r.request.post_data_json
                seen.append([data['typ'],(data.get('q') or {}).get('cel'),r.status])
        p.on('response',note)
        pending=[]
        def hold(r):
            if r.request.method=='POST' and r.request.post_data_json.get('typ')=='zlecBieg':pending.append(r)
            else:r.fallback()
        p.route('**/*',hold)
        click(p,'Zatwierdź trening')
        p.wait_for_timeout(150)
        assert len(pending)==1
        ask('depart' if case=='depart' else 'revoke')
        pending[0].continue_()
        p.wait_for_timeout(600)
        d['blocked']=p.locator('body').inner_text()[:240]
        d['requests']=seen.copy()
        assert ['zlecBieg','ela',401] in seen
        enter(p,ask,'tola' if case=='depart' else 'piotr')
        if case=='depart':
            d['next']=p.locator('main').inner_text()[:420]
            return 'BLOCK' if 'NR6 wyłącznie Ela' in p.locator('body').inner_text() or p.get_by_role('button',name='Konto ela',exact=True).count() else 'PASS'
        def opened(user):
            click(p,'Konto '+user)
            click(p,'Kalendarz treningowy')
            click(p,'Zaplanuj pojedynczy dzień')
            field=p.get_by_label('Opis trenera').first
            field.wait_for()
            btn=p.get_by_role('button',name='Odzyskaj szkic')
            return field,btn
        field,btn=opened('ania')
        d['other']=dict(text=field.input_value(),offers=btn.count())
        if d['other']!=dict(text='',offers=0):return 'BLOCK'
        click(p,'Wróć do tygodnia') if p.get_by_role('button',name='Wróć do tygodnia',exact=True).count() else click(p,'Wróć do planowania')
        field,btn=opened('ela')
        if btn.count():btn.first.click()
        d['target']=field.input_value()
        return 'PASS' if d['target']=='NR6 wyłącznie Ela' else 'BLOCK'
if __name__=='__main__':
    sha=sys.argv[1]
    clean(sha)
    with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
        create(Path(tmp))
        b=pw.chromium.launch(executable_path='/usr/bin/chromium')
        for case in ['revoke','retro','depart']:
            d=dict(case=case,sha=sha,overlay=bool(os.getenv('NR5_OVERLAY')),status='INCOMPLETE')
            try:d['status']=trial(b,sha,case,d)
            except Exception as e:d['error']=str(e)[:320]
            print(json.dumps(d,ensure_ascii=False),flush=True)
