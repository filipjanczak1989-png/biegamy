import os,sys,time,json,wave,hashlib,resource
from pathlib import Path
base=Path(os.environ['M'])/'r2'
data=base/'audio'
name=sys.argv[1]
start=time.perf_counter()
if name=='tiny':
    from offline import lock
    lock()
    import sherpa_onnx as s,numpy as np
    # Parametry i cykl strumienia z mowa.py RC16
    model=s.OfflineRecognizer.from_whisper(encoder=str(base/'tiny-encoder.int8.onnx'),decoder=str(base/'tiny-decoder.int8.onnx'),tokens=str(base/'tiny-tokens.txt'),language='pl',num_threads=2)
    def transcribe(x):
        a=model.create_stream()
        if 'limit12' in sys.argv:a.set_option('max_tokens_per_second','12')
        a.accept_waveform(16000,x.astype('float32')/32768)
        model.decode_stream(a)
        return a.result.text
else:
    from asr import transcribe,np
def emit(**row):
    print(json.dumps(dict(**row,rss=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss),ensure_ascii=False),flush=True)
emit(model=name,load=time.perf_counter()-start)
rows=json.loads((data/'labels.json').read_text())
for row in rows:
    f=data/(row['id']+'.wav')
    assert hashlib.sha256(f.read_bytes()).hexdigest()==row['sha']
    with wave.open(str(f)) as w:
        assert w.getframerate()==16000 and w.getsampwidth()==2 and w.getnchannels()==1
        x=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2')
    if 'pad' in sys.argv:x=np.pad(x,8000)
    t=time.perf_counter()
    c=time.process_time()
    heard=transcribe(x)
    emit(id=row['id'],heard=heard,ms=round(1000*(time.perf_counter()-t),2),cpu=round(1000*(time.process_time()-c),2),seconds=len(x)/16000)
