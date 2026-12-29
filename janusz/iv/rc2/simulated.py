"""Osobna próba sztucznego sygnału widoczności. Nie dowodzi zachowania sprzętu."""
from monitor import *
def actions(p,log):
 client=p.context.new_cdp_session(p)
 for latency in [0,500,0]:
  client.send('Network.emulateNetworkConditions',dict(offline=False,latency=latency,downloadThroughput=-1,uploadThroughput=-1))
  log('steady',latency=latency)
  p.wait_for_timeout(9000)
  for i in range(3):
   log('switch',latency=latency,cycle=i)
   p.evaluate("""()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}""")
   p.wait_for_timeout(700)
   log('return',hidden=p.evaluate('document.hidden'))
   p.evaluate("""()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))}""")
   p.wait_for_timeout(3200)
with env(sys.argv[1]) as (b,u,sha):
 monitor(b,u,W/sys.argv[2],sha,67,'simulated',actions)
