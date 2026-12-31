from pathlib import Path
srcP=Path('paused.py').read_text()
exec(srcP.rsplit(';exec(src)',1)[0])
src=src.replace("        print('probe',file=proc.stdin,flush=True)", """        p=peers[0]
        p.click('#remember');p.wait_for_selector('#z-trwala')
        post['peerDOM']='Szafir' in p.inner_text('body')
        post['peerAPI']=p.evaluate('''async()=>{const r=await fetch('/memory',{method:'POST',headers:{'x-lab':document.querySelector('meta[name=lab]').content,'content-type':'application/json'},body:JSON.stringify({action:'list',account:'kasia'})});if(!r.ok)throw Error('list');return JSON.stringify(await r.json()).includes('Szafir')}''')
        print('probe',file=proc.stdin,flush=True)""")
assert 'peerDOM' in src
exec(src)
