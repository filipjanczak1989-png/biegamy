"""One-off local measurement of word events. Not a runtime dependency."""
import espeakng_loader as loader,ctypes as c,json,wave
from pathlib import Path
lib=loader.load_library()
class Event(c.Structure):
 _fields_=[(s,c.c_int) for s in ['kind','uid','pos','length','ms','sample']]+[('user',c.c_void_p),('id',c.c_uint64)]
rate=lib.espeak_Initialize(2,0,str(Path(loader.get_data_path()).parent).encode(),0)
assert rate>0 and lib.espeak_SetVoiceByName(b'pl')==0
words=[];pcm=[]
@c.CFUNCTYPE(c.c_int,c.POINTER(c.c_short),c.c_int,c.POINTER(Event))
def capture(data,n,events):
 if n:pcm.append(c.string_at(data,n*2))
 for e in events:
  if e.kind==0:break
  if e.kind==1:words.append([e.ms,e.pos-1,e.length])
 return 0
lib.espeak_SetSynthCallback(capture)
line='Cześć. Tu Wiesław. Słucham cię. Jak minął dzień?'
encoded=line.encode()
assert lib.espeak_Synth(encoded,len(encoded)+1,0,1,0,1,None,None)==0
with wave.open('pl.wav','wb') as w:
 w.setparams((1,2,rate,0,'NONE','NONE'));w.writeframes(b''.join(pcm))
print(rate,words,[(ms,line[i:i+n]) for ms,i,n in words])
Path('pl.json').write_text(json.dumps(dict(text=line,events=words),ensure_ascii=False))
