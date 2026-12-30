"""One private worker per model. The observer only counts its own process tree."""
import time,os,json,subprocess,sys,wave,resource,threading,statistics,io
from pathlib import Path
if len(sys.argv)>1:
    name=sys.argv[1]
    if name=='tts':
        from speak import speak
        def run():return len(speak('Został jeden kilometr.')[1])
    else:
        from asr import transcribe,np
        f=Path(os.environ['M'])/'r2/audio/stop00.wav'
        with wave.open(str(f)) as w:x=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2')
        def run():return transcribe(x)
    print('ready',flush=True)
    for line in sys.stdin:
        t=time.perf_counter()
        answer=run()
        print(json.dumps(dict(output=answer,ms=round(1000*(time.perf_counter()-t),2))),flush=True)
    sys.exit(0)
workers={}
def measure():
    rss=pss=0
    for pid in [os.getpid()]+[p.pid for p in list(workers.values())]:
        try:
            for line in Path(f'/proc/{pid}/smaps_rollup').read_text().splitlines():
                if line.startswith('Rss:'):rss+=int(line.split()[1])
                if line.startswith('Pss:'):pss+=int(line.split()[1])
        except (FileNotFoundError,ProcessLookupError):pass
    return dict(rssMiB=round(rss/1024,2),pssMiB=round(pss/1024,2))
def report(stage,**kw):
    print(json.dumps(dict(stage=stage,active=list(workers),**measure(),**kw),ensure_ascii=False),flush=True)
def load(name):
    t=time.perf_counter()
    p=workers[name]=subprocess.Popen([sys.executable,__file__,name],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
    assert p.stdout.readline().strip()=='ready'
    report('load '+name,ms=round(1000*(time.perf_counter()-t),2))
def use():
    peaks=[]
    done=threading.Event()
    def observer():
        while not done.is_set():
            peaks.append(measure())
            done.wait(.025)
    watcher=threading.Thread(target=observer,daemon=True)
    watcher.start()
    for p in workers.values():
        p.stdin.write('go\n')
        p.stdin.flush()
    outputs={k:json.loads(p.stdout.readline()) for k,p in workers.items()}
    done.set()
    watcher.join()
    peaks.append(measure())
    report('decode',outputs=outputs,peakPssMiB=max(x['pssMiB'] for x in peaks),peakRssMiB=max(x['rssMiB'] for x in peaks))
def unload(k):
    t=time.perf_counter()
    p=workers[k]
    p.stdin.close()
    assert p.wait(timeout=45)==0
    del workers[k]
    report('release '+k,ms=round(1000*(time.perf_counter()-t),2))
report('idle')
for mode in ['one','ks','co','ks']:
    try:
        load(mode)
        use()
        load('tts')
        use()
        use()
        unload('tts')
        unload(mode)
    finally:
        for p in workers.values():
            p.terminate()
            p.wait()
