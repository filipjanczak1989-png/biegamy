from lab import *
o=W/'V'/'confirm';o.mkdir()
with env('T133') as (b,u,sha):
 for idx in [10,13,15]:
  c=b.new_context(locale='pl-PL',timezone_id='Europe/Warsaw',viewport={'width':1366,'height':768},record_video_dir=str(o))
  try:
   p=c.new_page();p.goto(u)
   assert p.locator('meta[name=one-alpha]').get_attribute('data-sha')==sha
   login(p,'Kasia','Wejdź');wait_text(p);click(p,'^Wiesław$')
   for n,(_,s) in enumerate(json.load(open(W/'V/bank.json'))[idx]):
    q=p.get_by_role('textbox',name='Pytanie do Wiesława')
    q.fill(s)
    with p.expect_response(lambda r:r.url.endswith('/v1') and r.request.post_data_json.get("typ")=="czeslaw") as resp:q.press('Enter')
    p.wait_for_timeout(1400)
    put(o/f'{idx}-{n}.json',dict(sha=sha,q=s,answer=resp.value.json().get('tresc'),text=body(p)))
    p.screenshot(path=o/f'{idx}-{n}.png',full_page=True)
  finally:c.close()
