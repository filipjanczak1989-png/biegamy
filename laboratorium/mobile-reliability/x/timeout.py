from pathlib import Path
srcLong=Path('long.py').read_text()
exec(srcLong.rsplit('exec(compile',1)[0])
src=src.replace("        if freeze:\n            jump", """        if freeze:
            a.evaluate("()=>{window.beats=0;setInterval(()=>beats++,100);window.lifecycle=[];for(let e of ['freeze','resume'])document.addEventListener(e,()=>lifecycle.push(e))}")
            jump""").replace("        clock.wait_for_timeout(550)","        clock.wait_for_timeout(27500)").replace("            a.wait_for_timeout(3000)","            a.wait_for_timeout(500)\n            post['trace']=a.evaluate('()=>({beats,lifecycle})')\n            a.wait_for_timeout(2400)")
exec(compile(src,'timeout','exec'))
