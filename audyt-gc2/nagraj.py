"""Rejestracja klatek Chromium przez CDP. Bez zmian w badanym scenariuszu."""
import sys,time,base64,runpy,os,subprocess,re
from pathlib import Path
from playwright.sync_api import BrowserContext
script=Path(sys.argv[1]).resolve()
sys.argv=sys.argv[1:]
sys.path.insert(0,str(script.parent))
d=Path(__file__).parent.resolve()/'film'/script.stem
d.mkdir(parents=True,exist_ok=True)
original=BrowserContext.new_page
sessions=[]
def record(context,*a,**kw):
 page=original(context,*a,**kw)
 sess=context.new_cdp_session(page)
 nr=len(sessions)
 sessions.append(sess)
 f=(d/f'{nr}.list').open('w')
 last=[0,0]
 def frame(ev):
  sess.send('Page.screencastFrameAck',{'sessionId':ev['sessionId']})
  now=time.monotonic()
  if now-last[0]<0.32:return
  name=f'{nr}-{last[1]:05}.jpg'
  (d/name).write_bytes(base64.b64decode(ev['data']))
  if last[0]:print('duration',round(now-last[0],3),file=f)
  print('file',name,file=f,flush=True)
  last[:]=now,last[1]+1
 sess.on('Page.screencastFrame',frame)
 sess.send('Page.startScreencast',{'format':'jpeg','quality':82,'maxWidth':1280,'maxHeight':900,'everyNthFrame':3})
 return page
BrowserContext.new_page=record
try:runpy.run_path(str(script),run_name='__main__')
finally:
 for p in d.glob('*.list'):
  if p.stat().st_size:
   subprocess.run(['ffmpeg','-loglevel','error','-y','-f','concat','-safe','0','-i',p.name,'-vf','fps=4,scale=1120:720:force_original_aspect_ratio=decrease,pad=1120:720:(ow-iw)/2:(oh-ih)/2,format=yuv420p','-preset','veryfast','-threads','2','-movflags','+faststart',p.stem+'.mp4'],cwd=d,check=True)
