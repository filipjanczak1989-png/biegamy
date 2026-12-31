from pathlib import Path
s=Path('../viii/alive6.py').read_text().split('exec(compile')[0]
s=s.replace("['/visual.mjs',Buffer.from(read('understands/visual.mjs'))]","['/simulation.mjs',Buffer.from(read('simulation.mjs'))]").replace("'atrapy.mjs','proba.mjs'","'atrapy.mjs','proba.mjs','usta-chrome.mjs'").replace("const {ucho,usta}=await import('/visual.mjs')","const {ucho}=await import('/proba.mjs');window.said=0;new MutationObserver(rs=>{for(const r of rs)if(r.oldValue===null)said++}).observe(document.body,{attributes:true,attributeOldValue:true,attributeFilter:['data-voicing']})").replace("usta.powiedziane.length","said").replace("!!usta.mowi()","!!document.body.dataset.voicing")
exec(s)
src=src.replace('if (bundle.parent/',"""src=src.replace('import {portySportsBrain}', 'import {portySportsBrain3 as portySportsBrain}').replace('/sports-brain/most.mjs','/sports-brain/most3.mjs')
if (bundle.parent/""")
exec(compile(src,'package','exec'))
