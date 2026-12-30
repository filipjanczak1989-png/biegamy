from probe import *
login(3)
for t in ['Trening','Więcej','Kalendarz','Więcej','Kalendarz miesięczny']:tap(t)
print(p.locator('.ds-miesiac').evaluate('e=>{let a=[];while(e){a.push([e.tagName,e.className,e.hidden,getComputedStyle(e).display,e.firstChild?.textContent?.slice(0,40)]);e=e.parentElement}return a}'));p.screenshot(path='cal-athlete.png')
origin=p.evaluate('performance.timeOrigin')
for month in ['2026-12','2027-01']:
 p.locator('.ds-miesiac input').first.fill(month);tap('Pokaż miesiąc')
 p.wait_for_function("()=>document.querySelectorAll('.ds-siatka button').length===31")
 print(month,p.locator('.ds-miesiac [role=status]').inner_text(),p.locator('.ds-siatka button').count(),p.evaluate("performance.timeOrigin") == origin)
 p.screenshot(path='cal-athlete-'+month+'.png')
