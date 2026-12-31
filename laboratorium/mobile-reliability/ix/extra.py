from pathlib import Path
import sys
if sys.argv[2]=='iv':exec(Path('package.py').read_text().rsplit('exec(compile',1)[0])
else:src=Path('../vii/multi.py').read_text()
i=src.index('def trial')
src=src[:i]+"""
src=src.replace("path:':memory:'","path:process.env.DB").replace("s.listen(0,","s.listen(+process.env.PORT||0,").replace("let first=true","let first=!process.env.PORT")
src=src.replace("if(cmd==='lost')","if(cmd==='meter')print({reserved:t.app.open('kasia').state().reserved,calls:t.calls.length});if(cmd==='lost')")
def meter():
    print('meter',file=proc.stdin,flush=True)
    return read()
def start(k,port=''):
    phase='model' if k.startswith('model') else 'reader'
    return sp.Popen(['node',str(script),phase],stdin=sp.PIPE,stdout=sp.PIPE,text=True,env={'PORT':port,'DB':str(Path(tmp)/(k+'.db')),'PATH':os.environ['PATH'],'NODE_NO_WARNINGS':'1'})
"""+src[i:]
src=src[:src.index('    proc=sp.Popen')]+"""    proc=start(k)
"""+src[src.index('    try:',src.index('    proc=sp.Popen')):]
src=src.replace("n={'solo':1","n={'sleep':3,'windowClose':2,'restart':5,'modelRestart':3,'modelRevoke':5,'modelDelete':3,'profile5':5,'modelStop':2,'solo':1").replace("k=='window'","k=='windowClose'").replace("k=='isolated'","k=='profile5'").replace("offline=k not in","pre=meter()\n        offline=k not in").replace("['uiDelete',","['windowClose','modelRevoke','modelDelete','modelStop','uiDelete',")
src=src.replace("elif k=='close':a.close()", "elif k=='windowClose':a.close()").replace("elif k=='deleteAll':","elif k in ['deleteAll','modelDelete']:").replace("['revoke','offlineRevoke']","['modelRevoke','revoke','offlineRevoke']")
src=src.replace('        clock.wait_for_timeout(550)',"""        if k=='sleep':
            cdp=a.context.new_cdp_session(a)
            cdp.send('Page.setWebLifecycleState',{'state':'frozen'})
        clock.wait_for_timeout(550)
        post=meter()
        if k in ['restart','modelRestart']:
            proc.kill();proc.wait()
            proc=start(k,url.split(':')[-1])
            assert read()==url
            post['reopened']=meter()
""").replace("        if offline and k!='recover':","        if k=='sleep':cdp.send('Page.setWebLifecycleState',{'state':'active'})\n        if offline and k!='recover':").replace('return dict(case=k,requests','return dict(case=k,pre=pre,post=post,requests')
exec(compile(src,'extended','exec'))
