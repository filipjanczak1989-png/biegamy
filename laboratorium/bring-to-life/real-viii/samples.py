"""Offline acoustic reference only. espeakng-loader 0.2.4. No device input or output."""
import ctypes as c,json,wave,espeakng_loader as loader
class Event(c.Structure):
 _fields_=[('type',c.c_int),('id',c.c_uint),('pos',c.c_int),('size',c.c_int),('ms',c.c_int),('sample',c.c_int),('user',c.c_void_p),('name',c.c_void_p)]
lib=c.CDLL(loader.get_library_path())
rate=lib.espeak_Initialize(2,0,str(loader.get_data_path()).encode(),0)
assert rate>0 and lib.espeak_SetVoiceByName(b'pl')==0
@c.CFUNCTYPE(c.c_int,c.c_void_p,c.c_int,c.POINTER(Event))
def capture(buf,n,ev):
 if buf and n:audio.extend(c.string_at(buf,n*2))
 i=0
 while ev[i].type:
  e=ev[i]
  if e.type==1:words.append([e.ms,e.pos-1,e.size])
  i+=1
 return 0
lib.espeak_SetSynthCallback(capture)
text='Cześć, tu Wiesław. Masz chwilę? Opowiedz, jak ci się dzisiaj biegło. Słucham.'
result={}
for key,speed,pitch in [('A',1,1),('B',.85,.95),('C',.95,1),('D',1.1,1.05)]:
 audio=bytearray();words=[]
 lib.espeak_SetParameter(1,round(speed*175),0)
 lib.espeak_SetParameter(3,round(pitch*50),0)
 raw=text.encode()
 assert lib.espeak_Synth(raw,len(raw)+1,0,1,0,1,None,None)==0
 lib.espeak_Synchronize()
 assert len(words)>=10
 with wave.open(key+'.wav','wb') as f:
  f.setparams((1,2,rate,0,'NONE','NONE'));f.writeframes(audio)
 duration=round(len(audio)*500/rate)
 result[key]=dict(text=text,words=words,ms=duration,speed=speed,pitch=pitch)
 print(key,rate,'Hz',duration,'ms',len(words),'word events',[text[i:i+l] for t,i,l in words])
open('timings.json','w').write(json.dumps(result,ensure_ascii=False))
