"""Lokalny fragment formularza, bez połączenia z Supabase."""
import os,subprocess,re
from playwright.sync_api import sync_playwright,expect
sha='51cdcf41e515ffefafd384bf5efecb4c2ace77b0'
page=subprocess.check_output(['git','show',sha+':zawodnik.html'],text=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
    p=b.new_page(viewport={'width':390,'height':844},offline=True,service_workers='block')
    p.set_content('<input id="l-dist">'+''.join(page.splitlines(True)[2003:2018]))
    p.locator('#intervals-section').evaluate('e=>e.style.display="block"')
    p.add_script_tag(content='\n'.join(re.search('function '+name+r'\(.*?\n\}',page,re.S)[0] for name in ['removeInterval','addInterval','calcIntervalPace','updateIvSummary']))
    print(sha,b.version)
    for i,(dist,t,pace) in enumerate([('400 m','1:40','4:10/km'),('1 km','5:10','5:10/km')]):
        if i:p.locator('[onclick^=addInterval]').click()
        row=p.locator('.interval-row').nth(i)
        row.locator('.iv-dist').fill(dist)
        row.locator('.iv-time').fill(t)
        expect(row.locator('.iv-pace')).to_have_text(pace)
        print(dist,t,pace,p.locator('#iv-summary').inner_text(),p.locator('#l-dist').input_value())
    expect(p.locator('#iv-summary')).to_contain_text('1.40 km')
    p.locator('.interval-row button').first.click()
    expect(p.locator('#iv-summary')).to_contain_text('1.00 km')
    print('po usunięciu',p.locator('#iv-summary').inner_text(),p.locator('#l-dist').input_value())
    b.close()
