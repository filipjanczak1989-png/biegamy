from baza import *
f=(out/'mapa.jsonl').open('w')
def scan(p,who,name,src):
 p.wait_for_timeout(300)
 pola=p.locator('a,button,input,textarea,select,summary,[role=button]').evaluate_all("""els=>els.filter(e=>e.getClientRects().length).map(e=>[e.localName,e.getAttribute('aria-label')||e.labels?.[0]?.innerText||e.innerText||e.title||e.placeholder||e.type,e.disabled||false,e.localName=='a'?e.getAttribute('href'):null])""")
 d=dict(konto=who,ekran=name,z=src,pola=pola,bledy=errors.copy(),opis=body(p)[:2300],szer=p.evaluate('document.documentElement.scrollWidth-innerWidth'))
 print(json.dumps(d,ensure_ascii=False),file=f,flush=True)
 errors.clear()
def go(who,action):
 p=new()
 try:
  p.wait_for_selector('.osoby article')
  scan(p,who,'Wejście','Start')
  p.locator('.osoby article',has=p.get_by_role('heading',name=who,exact=True)).get_by_role('button',name=action,exact=True).click()
  p.wait_for_selector('header select',timeout=20000);wait(p)
  if p.get_by_role('button',name='Całe menu',exact=True).is_visible():click(p,'Całe menu')
  scan(p,who,action,'Wejście')
  names=p.locator('.sig-menu button,.sig-nawigacja button').all_text_contents()
  print(who,action,names)
  for n in dict.fromkeys(names):
   if 'Ćwicz' in n or n in ('Planowanie','Tydzień','Całe menu','Zwiń menu'):continue
   try:
    menu(p,n)
    scan(p,who,n,action)
    btn=p.get_by_role('button',name=re.compile('^Wróć( do (tygodnia|planowania|One|dnia))?$')).filter(visible=True)
    if btn.count():btn.first.click();wait(p)
    elif p.get_by_role('button',name='Tydzień',exact=True).count():click(p,'Tydzień')
    else:print('Brak powrotu',n,buttons(p)[:6]);break
   except Exception as e: print('problem',n,str(e)[:165]);break
  print('koniec',who,action)
 finally:p.context.close()
try:
 for a in [('Ania Jarzębina','Wejdź'),('Filip','Trener'),('Filip','Właściciel'),('Ela Kalina','Wejdź'),('Rita Wrona','Wejdź'),('Sewer Kruk','Wejdź'),('Maks Dębski','Wejdź'),('Lena Sikora','Wejdź'),('Ada Jawor','Wejdź')]:
  try:go(*a)
  except Exception as e: print(a,str(e)[:140])
finally:done()
