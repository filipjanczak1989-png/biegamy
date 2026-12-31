from pathlib import Path
exec(Path('short.py').read_text().rsplit('exec(compile',1)[0])
src=src.replace("            cdp.send('Page.setWebLifecycleState',{'state':'frozen'})","""            cdp.send('Emulation.setVirtualTimePolicy',{'policy':'pause'})
            postStart=a.evaluate('()=>[performance.now(),Date.now(),beats]')""").replace("            cdp.send('Page.setWebLifecycleState',{'state':'active'})","""            post['elapsed']=a.evaluate('s=>[performance.now()-s[0],Date.now()-s[1],beats-s[2]]',postStart)
            cdp.send('Emulation.setVirtualTimePolicy',{'policy':'advance','budget':5000})""")
assert 'postStart=' in src and 'elapsed' in src;exec(src)
