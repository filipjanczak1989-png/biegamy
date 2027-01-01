from playwright.sync_api import sync_playwright,expect
from subprocess import Popen,PIPE
from pathlib import Path
import sys,json,hashlib,subprocess
out=Path(sys.argv[1])
out.mkdir()
def btn(a,n):return a.get_by_role('button',name=n,exact=True)
def click(a,n):
    btn(a,n).click()
    expect(a.locator('[inert]')).to_have_count(0)
def foto(a,n):
    a.screenshot(path=out/(str(a.viewport_size['width'])+'-'+n+'.png'),full_page=True)
    assert a.evaluate('document.documentElement.scrollWidth <= innerWidth')
def login(n,w,rola=None):
    a=b.new_page(viewport={'width':w,'height':910})
    a.set_default_timeout(24000)
    a.on('pageerror',lambda e: errors.append(str(e)))
    a.on('response',lambda r: print('HTTP',r.status,r.request.post_data_json.get('typ')) if r.status>=400 else None)
    a.goto(url)
    a.locator('.konta button').filter(has_text=n).click()
    k=a.get_by_label('Kontekst')
    if rola:
        expect(a.get_by_role('heading',name='Planowanie')).to_be_visible()
        expect(a.locator('[inert]')).to_have_count(0)
        opt=k.locator('option').filter(has_text=rola).first
        k.select_option(opt.get_attribute('value'))
    return a
def profil(a,n):
    click(a,'Wczytaj dwie próbki')
    click(a,'To ten sam trening')
    click(a,'Profil')
    a.get_by_label('Moja nazwa').fill(n)
    a.get_by_label('Widoczność').select_option('publiczny')
    click(a,'Zapisz profil')
    click(a,'Wróć do tygodnia')
    click(a,'Społeczność')
errors=[]
with Popen(['node','one/heritage/proba-foto.mjs'],stdin=PIPE,stdout=PIPE,text=True) as p:
 try:
  url=p.stdout.readline().strip()
  with sync_playwright() as pw:
   b=pw.chromium.launch(headless=True)
   try:
    a=login('Zawodnik 02',320)
    katalog=json.loads(subprocess.check_output(['node','--input-type=module','-e',
      "import {manifest} from './one/heritage/manifest.mjs';console.log(JSON.stringify(manifest()))"]))
    assert len(set(o['id'] for o in katalog))==144
    grafiki=[o for o in katalog if o['plik']]
    assert len(grafiki)>=129
    for o in grafiki:
        r=a.request.get(url+'/'+o['plik'])
        assert r.status==200 and hashlib.sha256(r.body()).hexdigest()==o['sha256'],o['id']
    a.evaluate("""async paths=>{
      for(const path of paths){
        const i=new Image()
        i.src='/'+path
        await i.decode()
        if(!i.naturalWidth)throw Error(path)
      }
    }""",[o['plik'] for o in grafiki])
    print('HTTP, SHA256 i dekodowanie Chromium',len(grafiki),'z',len(katalog))
    profil(a,'Anna')
    def sekcja(x,n):
        click(x,'Wróć do tygodnia')
        click(x,n)
    sekcja(a,'Profil')
    a.get_by_text('Dodaj awatar',exact=True).click()
    a.get_by_label('Wybierz awatar', exact=True).set_input_files('one/widoki/konta.jpg')
    click(a,'Wyślij do moderacji')
    expect(a.get_by_text('trwa moderacja',exact=False)).to_be_visible()
    c=login('Studio • trzy role',390,'Zawodnik')
    profil(c,'Kuba')
    sekcja(c,'Profil')
    expect(c.get_by_text('Anna',exact=True)).to_be_visible()
    expect(c.locator('.awatar-hv')).to_have_count(0)
    m=login('Studio • trzy role',768,'Właściciel')
    click(m,'Moderacja')
    expect(m.get_by_text('Awatar profilu',exact=True)).to_be_visible()
    click(m,'Zatwierdź zdjęcie')
    click(c,'Odśwież widok')
    expect(c.locator('.awatar-hv')).to_be_visible()
    assert c.locator('.awatar-hv').evaluate('e=>e.naturalWidth>0')
    foto(c,'Widoczny awatar')
    c.get_by_text('Zaproś do pojedynku',exact=True).click()
    click(c,'Zapraszam i udostępniam wynik')
    sekcja(a,'Pojedynki')
    click(a,'Akceptuję i udostępniam wynik')
    click(a,'Przelicz wynik')
    foto(a,'Pojedynek')
    click(a,'Wycofaj zgodę')
    sekcja(c,'Pojedynki')
    expect(btn(c,'Przelicz wynik')).to_have_count(0)
    sekcja(a,'Profil')
    a.get_by_label('Widoczność').select_option('prywatny')
    click(a,'Zapisz profil')
    sekcja(c,'Profil')
    expect(c.locator('.awatar-hv')).to_have_count(0)
    expect(c.get_by_text('Anna',exact=True)).to_have_count(0)
    click(a,'Usuń awatar')
    expect(a.get_by_text('Dodaj awatar',exact=True)).to_be_visible()
    for nazwa in ['Wyzwania','Miasto Dobra','Starty','Odznaki']:
        sekcja(a,nazwa)
        expect(btn(a,'Wróć do tygodnia')).to_be_visible()
        if nazwa=='Wyzwania':
            expect(a.get_by_text('Pozostało ',exact=False).first).to_be_visible()
            expect(a.get_by_role('progressbar',name='Postęp ·',exact=False).first).to_be_visible()
        foto(a,nazwa)
    assert not errors,errors
    print('OK · awatar, moderacja, prywatność, usunięcie, pojedynek i cofnięcie zgody')
   except:
    for ctx in b.contexts:
     for page in ctx.pages:print(page.locator('body').inner_text()[:460])
    raise
   finally:b.close()
 finally:p.stdin.close()
