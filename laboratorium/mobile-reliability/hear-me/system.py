import time,resource
start=time.perf_counter()
from speech import say,json,loader,Path
init=time.perf_counter()-start
for text in ['Koniec przerwy.', 'Został jeden kilometr.']:
    t=time.perf_counter()
    c=time.process_time()
    y=say(text,150,'pl')
    print(json.dumps(dict(text=text,init=init,ms=1000*(time.perf_counter()-t),cpu=1000*(time.process_time()-c),rss=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,seconds=len(y)/16000,bytes=sum(p.stat().st_size for p in Path(loader.__file__).parent.rglob('*') if p.is_file()))))
