"""Cancel a disposable offline inference. The coordinating process never sends text."""
import subprocess,sys,time,json
for model in ['vosk','ks','para','co']:
    script="""from asr import *
with wave.open(str(root/'corpus'/'normal4.wav')) as w:
    data=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2')
print('begin',flush=True)
print(transcribe(data),flush=True)
"""
    with subprocess.Popen([sys.executable,'-c',script,model],stdout=subprocess.PIPE,text=True) as p:
        assert p.stdout.readline().strip()=='begin'
        time.sleep(.05)
        t=time.perf_counter()
        p.terminate()
        result,_=p.communicate(timeout=10)
        print(json.dumps(dict(model=model,signalAfterMs=50,exit=p.returncode,output=result,stopMs=round((time.perf_counter()-t)*1000,1))),flush=True)
        assert not result and p.returncode==-15
