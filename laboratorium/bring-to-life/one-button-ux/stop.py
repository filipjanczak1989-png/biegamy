from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for state in ['gotowy','slucham','przetwarzam','odpowiadam']:
  p=b.new_page(viewport=dict(width=360,height=800))
  p.set_default_timeout(5000)
  p.goto('http://127.0.0.1:8621/Wieslaw.html')
  if state!='gotowy':p.click('#talk')
  if state in ['przetwarzam','odpowiadam']:p.click('#plan')
  p.locator(f'body[data-stan={state}]').wait_for()
  p.locator('#stop').press('Enter')
  p.wait_for_timeout(1450)
  assert 'Brak potwierdzenia' in p.inner_text('#receipt')
  assert not p.is_visible('#talk') and not p.is_visible('#examples') and not p.inner_text('#reply')
  print(state,'PASS')
  p.close()
