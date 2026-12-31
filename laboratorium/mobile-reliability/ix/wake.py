from pathlib import Path
exec(Path('extra.py').read_text().rsplit("exec(compile",1)[0])
src=src.replace("offline=k not in","offline=False and k not in").replace("elif k!='positive':a.click('#stop')","""elif k=='link':
            session=a.context.new_cdp_session(a)
            def network(value):
                session.send('Network.emulateNetworkConditions',dict(offline=value,latency=0,downloadThroughput=-1,uploadThroughput=-1))
            session.send('Network.enable')
            network(True)
            a.click('#stop')
            assert not a.evaluate("navigator.onLine")
        else:
            a.evaluate("()=>{const t=Date.now.bind(Date);Date.now=()=>t()+120000}")
            if k=='bothClocks':a.evaluate("()=>{const t=performance.now.bind(performance);performance.now=()=>t()+120000}")
            a.wait_for_timeout(2400)""").replace("        x=None if", """        if k=='link':
            network(False);a.wait_for_timeout(700)
            assert a.evaluate("navigator.onLine")
        x=None if""")
exec(compile(src,'wake','exec'))
