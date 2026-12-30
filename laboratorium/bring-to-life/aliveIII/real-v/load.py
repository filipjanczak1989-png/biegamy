"""Synthetic continuous read without boundary. CPU = browser tree CPU seconds per wall second."""
from playwright.sync_api import sync_playwright
import time,os,psutil,json
def totals():
 cpu=rss=0
 for proc in psutil.Process().children(recursive=True):
  try:
   if 'chrom' not in proc.name():continue
   t=proc.cpu_times();cpu+=t.user+t.system;rss+=proc.memory_info().rss
  except psutil.Error:pass
 return cpu,round(rss/1048576,1)
with sync_playwright() as pw:
 for mode in ('full','lite','static'):
  b=pw.chromium.launch(executable_path='/usr/bin/chromium',ignore_default_args=['--mute-audio'],args=['--enable-speech-dispatcher','--no-sandbox','--js-flags=--max-old-space-size=96'])
  p=b.new_page(viewport=dict(width=360,height=800),is_mobile=True,has_touch=True,device_scale_factor=2)
  p.add_init_script('Object.defineProperty(navigator,"deviceMemory",{value:4})')
  c=p.context.new_cdp_session(p)
  c.send('Performance.enable');c.send('Emulation.setCPUThrottlingRate',{'rate':int(os.getenv('SLOW','1'))})
  def metrics():
   c.send('HeapProfiler.collectGarbage')
   m={d['name']:d['value'] for d in c.send('Performance.getMetrics')['metrics']}
   return [round(m['JSHeapUsedSize']/1048576,2),m['Nodes'],m['Documents'],m['JSEventListeners'],m['TaskDuration']]
  from pathlib import Path
  p.add_init_script(Path(__file__).with_name('events.js').read_text()+';Object.defineProperty(speechSynthesis,"speaking",{get:()=>playing})')
  p.goto(os.environ['LAB']);p.wait_for_selector('#talk:enabled')
  p.select_option('#lite',mode)
  p.evaluate("""()=>{window.counts={}; const orig=Element.prototype.animate;Element.prototype.animate=function(...args){
    const cl=this.matches('.eyes')?'blink':this.matches('.mouth')?'mouth':'other'
    counts[cl]=(counts[cl]||0)+1;return orig.apply(this,args)}}""")
  p.wait_for_timeout(500)
  idleCPU,_=totals();ts=time.monotonic();time.sleep(8);print(mode,'idle cpu',round(100*(totals()[0]-idleCPU)/(time.monotonic()-ts),2))
  a=metrics();cpu,rss=totals();start=time.monotonic()
  p.click('#sample');p.wait_for_timeout(8500);assert p.evaluate('snapshot().playing');p.click('#talk')
  dt=time.monotonic()-start
  end,mem=totals();z=metrics()
  print(mode,'sec',round(dt,2),'cpu_pct_core',round((end-cpu)*100/dt,2),'rssMiB_sum',rss,mem,'heapMiB_nodes_docs_listeners_taskSec',a,z,p.evaluate('counts'))
  for i in range(12):
   p.reload();p.wait_for_selector('#talk:enabled')
  p.wait_for_timeout(500)
  print(mode,'12 reloads',metrics())
  b.close()
