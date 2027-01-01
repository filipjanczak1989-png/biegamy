"""Próby kontraktu pól w Chromium bez zewnętrznych usług."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
here=Path(__file__).resolve().parent
one=here.parents[2]/'one'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 for lang in ['en-US','en-GB','pl-PL']:
    p=b.new_page(locale=lang,viewport={'width':320,'height':660},forced_colors='active' if lang=='en-GB' else 'none')
    url='http://127.0.0.1:4333/'
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    def route(r):
        if r.request.url==url:
            return r.fulfill(content_type='text/html',body="""<!doctype html><html lang="pl"><meta charset="utf-8"><form>
            <label>Zdjęcia<input type=file required multiple aria-describedby="hint"></label>
            <small id="hint">Maksymalnie dwa</small>
            <label>E-mail<input type=email required></label>
            <label>Minuty<input type=number min=1 max=60 step=1 required></label>
            <button>Zapisz</button></form>
            <script type=module src="polskie-pola.mjs"></script>""")
        f=r.request.url.removeprefix(url)
        if f in ['polski.mjs','polskie-pola.mjs']:return r.fulfill(path=one/f,content_type='text/javascript')
        r.abort()
    p.route('**/*',route);p.goto(url)
    p.evaluate("()=>{document.querySelector('form').onsubmit=e=>{e.preventDefault();window.saved=true}}")
    f=p.get_by_label('Zdjęcia',exact=True)
    expect(f).to_have_accessible_name('Zdjęcia')
    p.keyboard.press('Tab');expect(f).to_be_focused()
    for key in ['Space','Enter']:
        with p.expect_file_chooser() as picker:f.press(key)
        assert picker.value.is_multiple()
        picker.value.set_files([])
    p.get_by_text('Zapisz').click()
    expect(f).to_be_focused()
    expect(f).to_have_accessible_description('Maksymalnie dwa Wybierz pliki.')
    assert p.evaluate('!window.saved')
    f.set_input_files([dict(name=n,mimeType='image/png',buffer=b'X') for n in ['a.png','b.png']])
    box=p.locator('.pl-plik-opis')
    expect(box).to_have_attribute('data-stan','Wybrano plików: 2')
    expect(f).to_have_accessible_description('Maksymalnie dwa')
    p.get_by_label('E-mail').fill('x')
    p.get_by_label('Minuty').fill('70')
    p.get_by_text('Zapisz').click()
    for t in ['Wpisz poprawny adres e-mail.','Największa dopuszczalna wartość: 60.']:expect(p.get_by_text(t)).to_be_visible()
    p.get_by_label('E-mail').fill('test@example.invalid')
    p.get_by_label('Minuty').fill('30')
    p.get_by_text('Zapisz').click()
    assert p.evaluate('window.saved')
    p.evaluate('document.querySelector("form").reset()')
    expect(box).to_have_attribute('data-stan','Nie wybrano pliku')
    f.set_input_files(dict(name='Ż'+('g'*101)+'.png',mimeType='image/png',buffer=b'X'))
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    f.evaluate("e=>{e.value='';e.multiple=false;e.disabled=true}")
    expect(box).to_have_attribute('data-stan','Nie wybrano pliku')
    expect(box).to_have_attribute('data-wybor','Wybierz plik')
    expect(f).to_be_disabled()
    assert not errors,errors
    print(lang,'OK',b.version)
