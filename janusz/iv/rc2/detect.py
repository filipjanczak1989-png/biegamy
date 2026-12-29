"""Źródłem decyzji są próbki obrazu i zdarzenia. Etykieta wstrzyknięcia pozostaje poza klasyfikatorem."""
from collections import Counter, defaultdict,deque
from pathlib import Path
import numpy as np
import csv,sys,subprocess as sp,json
def analyze(directory):
 d=Path(directory)
 events=list(map(json.loads,(d/'events.jsonl').read_text().splitlines()))
 start=next(x['ts'] for x in events if x['type']=='begin')
 end=next(x['ts'] for x in events if x['type']=='end')
 first=events[0]['ts']
 alerts=defaultdict(list)
 def alert(kind,t,detail):
  alerts[kind].append([round((t-start)/1000,3),detail])
 dom=[];windows=defaultdict(deque);requests=defaultdict(list)
 fails=[];errors=[];latency=[];screens=Counter();stats=Counter()
 pause=0;until=0;prev=None;lastBusy=0;waiting=None;gaps=[]
 def rate(key,t,n,span,kind):
  w=windows[key]
  while w and t-w[0]>span:w.popleft()
  w.append(t)
  if len(w)>=n:
   alert(kind,t,[key,len(w),t-w[0]]);w.clear()
 for e in events:
  t=e['ts'];k=e['type']
  if not start<=t<=end:continue
  stats[k]+=1
  if k=='action':pause=1
  if k in ['done','problem']:pause=0;until=t+850
  quiet=not pause and t>=until
  if k=='problem' or (k=='check' and not e['ok']):fails.append(e)
  if k=='console' and e['level'] in ['warning','error'] or k=='error':errors.append(e)
  if k=='nav' and e['main'] and quiet:alert('reload',t,e['path'])
  if k=='req':
   key=e['method']+' '+e['path']+' '+e['op']
   requests[key].append(t);rate(key,t,8,3000,'requests')
  if k=='dom':
   dom.append(e);screens[e['screen']]+=1
   if prev:gaps.append(e['ms']-prev['ms'])
   if not e['visible'] or e['length']<3:
    if not prev or prev['visible'] and prev['length']>=3:alert('missing',t,dict(screen=e['screen'],action=not quiet))
   if prev and quiet:
    if e['screen']!=prev['screen']:alert('screen',t,[prev['screen'],e['screen']])
    if abs(e['y']-prev['y'])>=120:alert('jump',t,[prev['y'],e['y']])
    if prev['field'] and prev['focus']!=e['focus']:alert('focus',t,[prev['focus'],e['focus']])
    if prev['field'] and e['field'] and prev['focus']==e['focus'] and prev['len'] and (e['len']<prev['len'] or e['len']==prev['len'] and e['hash']!=prev['hash']):alert('text',t,[prev['len'],e['len']])
    if e['screen']==prev['screen'] and (e['root']!=prev['root'] or e['child']!=prev['child'] or e['removed']):rate('main',t,3,15500,'rebuild')
   if e['waiting']:
    if waiting is None:waiting=t;rate('wait',t,3,10000,'wait')
    if e['waiting']>1 and (not prev or e['waiting']!=prev['waiting']):alert('wait',t,e['waiting'])
    if t-waiting>=10000 and lastBusy!=waiting:alert('stuck',t,t-waiting);lastBusy=waiting
   else:waiting=None
   prev=e
 stats['httpFailure']=sum(1 for e in events if start<=e['ts']<=end and e['type']=='response' and e['status']>=400)
 periodic={}
 for k,times in requests.items():
  if len(times)>4:periodic[k]=dict(count=len(times),medianMs=float(np.median(np.diff(times))),minMs=min(np.diff(times)).item())
 video=d/(d/'main.video').read_text() if (d/'main.video').exists() else next(d.glob('*.webm'))
 rateVideo=sp.check_output(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=r_frame_rate','-of','csv=p=0',str(video)],text=True).strip()
 if rateVideo!='25/1':raise RuntimeError('wymagane 25 fps, jest '+rateVideo)
 cmd=['ffmpeg','-v','error','-threads','2','-i',str(video),'-filter_threads','1','-vf','fps=25,scale=256:144:flags=area','-pix_fmt','gray','-f','rawvideo','-']
 proc=sp.Popen(cmd,stdout=sp.PIPE)
 count=0;prior=None;segment=None;frameN=0;features=[];statsFrame=Counter()
 with (d/'frames.csv').open('w') as f:
  w=csv.writer(f);w.writerow(['frame','ms_from_begin','mean','std','edge_fraction','centre_std','event'])
  while True:
   raw=proc.stdout.read(256*144)
   if not raw:break
   t=first+frameN*40;frameN+=1
   if not start<=t<=end:continue
   img=np.frombuffer(raw,dtype=np.uint8).reshape((144,256))
   mean=float(img.mean());sd=float(img.std());roi=float(img[20:125,12:244].std())
   edges=float((np.abs(np.diff(img.astype(np.int16),axis=1))>12).mean())
   if count==0:baseline=max(sd,1)
   kind=''
   if sd<5 and edges<.002:kind='black' if mean<=24 else 'blank'
   elif roi<3 and sd<baseline*.8:kind='empty-centre'
   elif sd<baseline*.18 and edges<.005:kind='low-content'
   if kind:
    if not segment or segment[0]!=kind:
     segment=[kind,t,t];features.append(segment)
    else:segment[2]=t
    statsFrame[kind]+=1
   else:segment=None
   w.writerow([frameN-1,t-start,round(mean,2),round(sd,2),round(edges,5),round(roi,2),kind])
   count+=1
 if proc.wait():raise RuntimeError('błąd dekodowania')
 for k,t,last in features:alert(k,t,dict(duration_ms=last-t+40,video_ms=t-first))
 coverage=count*40/(end-start)
 gaps+=[dom[0]['ts']-start,end-dom[-1]['ts']]
 data=dict(sha=events[0]['sha'],mode=events[0]['mode'],duration=(end-start)/1000,videoOffset=(start-first)/1000,frames=count,coverage=round(coverage,5),events=stats,frameAlerts=statsFrame,screens=screens,maxGap=max(gaps),gapsOver250=sum(g>250 for g in gaps),hidden=sum(e['hidden'] for e in dom),periodic=periodic,alerts=alerts,errors=errors,failedChecks=fails,checks=[e for e in events if e['type']=='check'])
 data['verdict']='FAIL' if alerts or fails else 'INCOMPLETE' if coverage<.995 or max(gaps)>=500 or data['hidden'] or (data['mode']=='idle' and data['duration']<900) else 'PASS'
 (d/'result.json').write_text(json.dumps(data,ensure_ascii=False,indent=2))
 print(d.name,data['duration'],count,data['verdict'],dict(Counter({k:len(v) for k,v in alerts.items()})),max(gaps),flush=True)
 return data
if __name__=='__main__':
 for d in sys.argv[1:]:
  if Path(d).is_dir():analyze(d)
