from playwright.sync_api import expect
def ready():
 p.wait_for_timeout(350)
 expect(p.locator('[aria-busy=true],[inert]')).to_have_count(0,timeout=30000)
def screen(n):
 ready()
 print(n,p.url.split('?')[0],p.evaluate('[innerWidth,document.documentElement.scrollWidth]'),p.inner_text('body')[140:400],flush=True)
 p.screenshot(path=out/'img'/(n+'.png'))
def home():
 p.goto(url);p.wait_for_selector('header select');ready()
def visit(label):
 home()
 p.get_by_role('button',name=label,exact=True).first.click()
 screen(label.lower().replace(' ','-'))
for label in ['Profil sportowy','Plan i wykonanie','Kalendarz','Dziennik treningów','Starty','Historia','Forma i analiza','Porównywarka','Cele','Wyzwania','Odznaki','Dziennik żywieniowy','Powiadomienia','Wiadomości','Społeczność','Miasto Dobra','Czesław']:
 try:visit(label)
 except Exception as e:print('UX!',label,str(e)[:190])
home()
p.locator('[data-drzwi]').filter(has_text='Ostatni trening').first.click()
screen('analiza')
