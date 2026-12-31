"""Re-use VII, retaining the native test-mode simulator shipped with Alive VI."""
from pathlib import Path
src=Path('../vii/multi.py').read_text()
src=src.replace(" const extra=new Map()"," const extra=new Map([['/visual.mjs',Buffer.from(read('understands/visual.mjs'))]])")
src=src.replace("'ucho-chrome.mjs','usta-chrome.mjs'","'atrapy.mjs','proba.mjs'").replace("'LAB_TEST','no'","'LAB_TEST','yes'")
src=src.replace("        peers=[]","""        def observe(tab):
            tab.evaluate('''async()=>{const {ucho,usta}=await import('/visual.mjs')
              const orig=snapshot
              window.snapshot=()=>({...orig(),starts:ucho.otwarcia(),mic:+ucho.aktywne(),spoken:usta.powiedziane.length,playing:!!usta.mowi()})
              window.say=t=>ucho.slychac(t,{pewnosc:0.99})
              window.readyMic=()=>ucho.aktywne()
            }''')
        observe(a)
        peers=[]""").replace("            if k=='other':","            observe(p)\n            if k=='other':").replace("wait(a,'live.size===1')","wait(a,'readyMic()')").replace("a.reload()","a.reload();observe(a)")
exec(compile(src,'VII+VI','exec'))
