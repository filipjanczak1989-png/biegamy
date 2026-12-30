from state import laboratory,ready,expect
import sys,subprocess,re,time
assert subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip()==sys.argv[1]
assert not subprocess.check_output(['git','status','--porcelain'])
print(sys.argv[1])
with laboratory('Trener') as p:
    def controls(page):
        return page.locator('button:visible,summary:visible').all_inner_texts()
    print('Trener',controls(p)[:62])
    calls=[]
    def record(req):
        if req.method=='POST':
            try:calls.append(req.post_data_json.get('typ'))
            except Exception:pass
    p.on('request',record)
    start=time.monotonic()
    print('Brak zgłoszeń w danych startowych',not any('Zgłoszenia bólu' in a for a in controls(p)))
    print('Czas pulpitu',round(time.monotonic()-start,1),'POST',calls[:40])
    print('po wejściu ponownie')
    p.reload()
    ready(p)
    p.get_by_role('button',name='Warsztat planów',exact=True).first.wait_for()
    print(calls[-18:])
    for name in ['Warsztat planów','Rozmowy']:
        if name!='Warsztat planów':
            p.reload()
            ready(p)
        p.get_by_role('button',name=re.compile('^'+name)).first.click()
        ready(p)
        print(name,controls(p)[:29])
        if name=='Warsztat planów':
            p.get_by_text('Ułóż szkic generatorem',exact=True).first.click()
            print(p.locator('details[open]').all_inner_texts()[0][:480])

        if name=='Rozmowy':
            p.get_by_role('button',name=re.compile('^Rozmowa · Ania')).first.click()
            ready(p)
            print('Wątek',controls(p)[-32:])
            print('audio',p.locator('audio').count(),'typy plików',p.locator('input[type=file]').evaluate_all('xs=>xs.map(x=>x.accept)'))
