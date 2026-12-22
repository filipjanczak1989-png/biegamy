from playwright.sync_api import sync_playwright, expect
from pathlib import Path
import subprocess, sys, shutil, re

out = Path(sys.argv[1])
out.mkdir()
errors, hosts = [], set()

def intercept(route):
    if route.request.url.startswith(url + '/'):
        hosts.add(url)
        route.continue_()
    else:
        errors.append('Połączenie poza serwerem lokalnym')
        route.abort()

def websocket(route):
    errors.append('WebSocket')
    route.close()

def click(name):
    a.get_by_role('button', name=name, exact=True).click()
    expect(a.locator('[inert]')).to_have_count(0)

def check(label):
    name = str(a.viewport_size['width']) + '-' + label
    a.screenshot(path=out / (name + '.png'), full_page=True)
    if not a.evaluate("innerWidth === " + str(a.viewport_size['width']) + " && document.documentElement.lang.startsWith('pl') && !!document.title && document.documentElement.scrollWidth <= innerWidth"):
        errors.append(name + ' język, tytuł lub szerokość')
    tree = session.send('Accessibility.getFullAXTree')['nodes']
    roles = [n for n in tree if not n['ignored']]
    if not any(n['role']['value']=='heading' for n in roles):
        errors.append(name + ' brak nagłówka')
    for n in roles:
        role = n['role']['value']
        if role in ('button','textbox','combobox','checkbox','link','spinbutton','radio','slider') and not n.get('name',{}).get('value','').strip():
            errors.append(name + ' brak nazwy ' + role)
    a.keyboard.press('Tab')
    if not a.evaluate("document.activeElement.matches(':focus-visible') && document.activeElement!==document.body"):
        errors.append(name + ' fokus Tab')
    print(name)

with subprocess.Popen(['node', str(Path(__file__).with_name('serwer.mjs'))],
                      stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True) as proc:
    try:
        url = proc.stdout.readline().strip()
        if not re.fullmatch(r'http://127[.]0[.]0[.]1:[0-9]+', url):
            raise RuntimeError('Brak lokalnego serwera')
        with sync_playwright() as pw:
            b = pw.chromium.launch(executable_path=shutil.which('chromium'), args=[
                '--disable-background-networking','--disable-sync','--disable-component-update',
                '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
                '--proxy-server=http://127.0.0.1:1','--proxy-bypass-list=127.0.0.1','--disable-quic'])
            print(b.version)
            for coach in (False, True):
                ctx = b.new_context(has_touch=True, service_workers='block', timezone_id='Europe/Warsaw', viewport={'width':390,'height':844})
                ctx.route('**/*', intercept)
                ctx.route_web_socket('**/*', websocket)
                a = ctx.new_page()
                session = ctx.new_cdp_session(a)
                a.set_default_timeout(6000)
                a.on('pageerror', lambda e: errors.append(str(e)))
                a.goto(url)
                a.locator('.konta button').filter(has_text='Studio • trzy role' if coach else 'Zawodnik 02').click()
                if coach:
                    expect(a.get_by_role('heading',name='Planowanie')).to_be_visible()
                    expect(a.locator('[inert]')).to_have_count(0)
                    with a.expect_response(lambda r: r.request.method=='POST' and r.request.post_data_json.get('typ')=='pulpit') as response:
                        a.get_by_role('button', name='Zawodnik 02', exact=True).press('Enter')
                    print('Pulpit',response.value.status)
                    if response.value.status!=200: raise RuntimeError('Brak częściowego profilu')
                    expect(a.locator('[inert]')).to_have_count(0)
                    check('trener')
                    expect(a.get_by_text('Brak zgody na odczyt planu.',exact=True)).to_be_visible()
                    expect(a.get_by_role('button',name='Raport sezonu')).to_be_visible()
                    expect(a.get_by_role('heading',name='Plan tygodnia')).to_have_count(0)
                else:
                    click('Wczytaj dwie próbki')
                    click('To ten sam trening')
                    click('Profil')
                    a.get_by_label('Moja nazwa').fill('QA Marta')
                    a.get_by_label('Widoczność').select_option('publiczny')
                    click('Zapisz profil')
                    click('Wróć do tygodnia')
                    for width in (320,390,768,1280):
                        a.set_viewport_size({'width':width,'height':844})
                        check('tydzień')
                        for screen in ['Profil','Społeczność','Cele','Odznaki','Wyzwania','Miasto Dobra','Pojedynki','Starty','Wiadomości']:
                            click(screen)
                            check(screen)
                            click('Wróć do tygodnia')
                ctx.close()
            b.close()
    finally:
        proc.stdin.close()
        print('Hosty', hosts, 'Błędy', errors)
if errors or not hosts or proc.returncode:
    sys.exit(1)
