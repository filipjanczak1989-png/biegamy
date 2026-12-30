from offline import lock
lock()
import ctypes as c,json,os,wave
from pathlib import Path
import numpy as np
from scipy.signal import resample_poly
import espeakng_loader as loader
root=Path(os.environ['M'])/'corpus'
root.mkdir(exist_ok=True)
lib=loader.load_library()
rate=lib.espeak_Initialize(2,0,loader.get_data_path().encode(),0)
assert rate>0
buf=[]
@c.CFUNCTYPE(c.c_int,c.POINTER(c.c_short),c.c_int,c.c_void_p)
def receive(p,n,_):
    if p and n:buf.append(c.string_at(p,n*2))
    return 0
lib.espeak_SetSynthCallback(receive)
def say(text,speed,variant):
    buf.clear()
    assert lib.espeak_SetVoiceByName(variant.encode())==0
    lib.espeak_SetParameter(1,speed,0)
    b=text.encode()
    assert lib.espeak_Synth(b,len(b)+1,0,1,0,1,None,None)==0
    return resample_poly(np.frombuffer(b''.join(buf),dtype='<i2').astype(float),16000,rate)
def save(name,x):
    with wave.open(str(root/(name+'.wav')),'wb') as w:
        w.setparams((1,2,16000,0,'NONE','NONE'))
        w.writeframes(np.clip(x,-32768,32767).astype('<i2').tobytes())
