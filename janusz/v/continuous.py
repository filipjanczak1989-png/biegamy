from monitor import *
from active import actions
def session(p,log):
 start=time.monotonic()
 actions(p,log)
 p.set_default_timeout(4500)
 i=0
 while time.monotonic()-start<905:
  for name in ['Dzisiaj','Trening','Historia','Społeczność','Wiesław','Dzisiaj']:
   log('action',label=name)
   try:
    click(p,'^'+name+'$')
    log('done',label=name)
   except Exception as e:log('problem',label=name,reason=str(e)[:120])
   p.wait_for_timeout(4800)
   log('action',label='scroll')
   p.mouse.wheel(0,315);p.wait_for_timeout(800);p.mouse.wheel(0,-315)
   log('done',label='scroll')
   p.wait_for_timeout(2050)
   i+=1
   if time.monotonic()-start>=905:break
def pressure(p,log):
 cd=p.context.new_cdp_session(p)
 cd.send('Emulation.setCPUThrottlingRate',{'rate':4})
 for ms in [0,150,470,900,1700,0]:
  log('pressure',latency=ms)
  cd.send('Network.emulateNetworkConditions',dict(offline=False,latency=ms,downloadThroughput=350000,uploadThroughput=100000))
  cd.send('Memory.simulatePressureNotification',dict(level='moderate'))
  p.wait_for_timeout(4000)
  for n in ['Wiesław','Dzisiaj']:
   log('action',label=n)
   try:click(p,'^'+n+'$');log('done',label=n)
   except Exception as e:log('problem',reason=str(e)[:150])
   p.wait_for_timeout(4200)
 click(p,'^Dodaj')
 e=p.locator('[data-pole=dystans]:visible').first
 e.fill('8.257')
 p.wait_for_timeout(2000)
 for flag in [True,False]:
  log('offline',value=flag);p.context.set_offline(flag);p.wait_for_timeout(7500)
  log('check',name='offline-field',ok=e.is_visible() and e.input_value()=='8.257')
mode=sys.argv[1]
with env('T133') as (b,u,sha):
 monitor(b,u,W/'V'/mode,sha,905 if mode!='pressure' else 110,mode,dict(idle=None,active=session,pressure=pressure)[mode])
