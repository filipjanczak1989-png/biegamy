from pathlib import Path
exec(Path('extra.py').read_text().rsplit("exec(compile",1)[0])
src=src.replace('offline=k not in','offline=False and k not in').replace("        if k=='uiDelete':", """        cdp=a.context.new_cdp_session(a)
        freeze=k in ['frozenDelete','modelFrozenDelete','hibernate','modelHibernate']
        def jump(ms,both):
            a.evaluate('''([ms,both])=>{const t=Date.now.bind(Date);Date.now=()=>t()+ms
                if(both){const p=performance.now.bind(performance);performance.now=()=>p()+ms}}''',[ms,both])
        if freeze:
            jump(8*3600000,False)
            cdp.send('Page.setWebLifecycleState',{'state':'frozen'})
        if k in ['frozenDelete','modelFrozenDelete']:""").replace("elif k!='positive':a.click('#stop')","""elif k in ['profileWait','modelProfileWait']:
            if not a.is_visible('#account'):a.click('#settings summary')
            a.select_option('#account','filip')
            assert a.input_value('#account')=='filip'
        elif k in ['disconnect','modelDisconnect']:
            cdp.send('Network.enable')
            for disconnected in [True,False,True,False]:
                cdp.send('Network.emulateNetworkConditions',dict(offline=disconnected,latency=0,downloadThroughput=-1,uploadThroughput=-1))
                a.wait_for_timeout(200)
                assert a.evaluate('navigator.onLine')!=disconnected
        elif not freeze:
            jump(-3600000 if k=='rollback' else 8*3600000,k=='both8h')
            a.wait_for_timeout(2400)""")
src=src.replace("        if k=='sleep':cdp.send", """        if freeze:
            cdp.send('Page.setWebLifecycleState',{'state':'active'})
            a.wait_for_timeout(3000)
        if k=='sleep':cdp.send""")
exec(compile(src,'long','exec'))
