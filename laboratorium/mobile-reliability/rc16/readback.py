import sys,json,wave,io,time,resource,statistics
from pathlib import Path
from offline import lock
lock()
def load(path):
    t=time.perf_counter()
    blob=path.read_bytes()
    with wave.open(io.BytesIO(blob)) as w:
        rate=w.getframerate()
        pcm=w.readframes(w.getnframes())
        assert rate in (16000,22050) and w.getnchannels()==1 and w.getsampwidth()==2
    return (time.perf_counter()-t)*1000,rate,pcm
if sys.argv[1]=='cache':
    clips=[Path(f'clips/{i}.wav') for i in range(4)]
    times=[load(f)[0] for _ in range(50) for f in clips]
    print(json.dumps(dict(bytes=sum(p.stat().st_size for p in clips),n=len(times),medianMs=statistics.median(times),p95ms=sorted(times)[189],rss=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss)))
else:
    # asr imports its own socket guard
    from asr import transcribe,np
    from scipy.signal import resample_poly
    for name,prefix in [('tts',''),('studio','zonos')]:
        for i,line in enumerate(Path('results/'+name+'.jsonl').read_text().splitlines()):
            ref=json.loads(line)['text']
            _,rate,pcm=load(Path(f'clips/{prefix}{i}.wav'))
            x=np.frombuffer(pcm,dtype='<i2')
            if rate!=16000:x=resample_poly(x.astype(float),320,441).clip(-32768,32767).astype('<i2')
            print(json.dumps(dict(model=name,text=ref,heard=transcribe(x)),ensure_ascii=False),flush=True)
