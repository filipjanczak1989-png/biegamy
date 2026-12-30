"""Sherpa 2.0.4 VITS with explicit Polish eSpeak frontend. Only synthetic prompts."""
from offline import lock
lock()
import os,sys,time,json,wave,resource
from pathlib import Path
t=time.perf_counter()
import sherpa_onnx as s,numpy as np
base=Path(os.environ['M'])/'r2'
sys.path.append(str(base/'pip'))
from piper_tts.phonemize_espeak import EspeakPhonemizer
directory=base/'vits-piper-pl_PL-darkman-medium'
g2p=EspeakPhonemizer()
v=s.OfflineTtsVitsModelConfig(model=str(directory/'pl_PL-darkman-medium.onnx'),tokens=str(directory/'tokens.txt'),data_dir=str(directory/'espeak-ng-data'))
model=s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(vits=v,num_threads=2)))
load=time.perf_counter()-t
def speak(text):
    cfg=s.GenerationConfig()
    cfg.phoneme_codepoints=[[ord(c) for tok in line for c in tok] for line in g2p.phonemize('pl',text)]
    assert cfg.phoneme_codepoints and all(cfg.phoneme_codepoints)
    audio=model.generate(text,cfg)
    x=np.array(audio.samples,dtype=np.float32)
    assert len(x)>audio.sample_rate*.25 and np.isfinite(x).all() and np.max(np.abs(x))>.02
    return audio.sample_rate,x
if __name__=='__main__':
    Path('clips').mkdir(exist_ok=True)
    for i,text in enumerate(['Koniec przerwy.','Został jeden kilometr.','Zwolnij.','Zakończ trening.','Boli mnie kolano.','Nie mam gorączki.']):
        t=time.perf_counter()
        rate,x=speak(text)
        ms=1000*(time.perf_counter()-t)
        with wave.open(f'clips/{i}.wav','wb') as f:
            f.setparams((1,2,rate,0,'NONE','NONE'))
            f.writeframes(np.clip(x*32767,-32768,32767).astype('<i2').tobytes())
        print(json.dumps(dict(id=i,text=text,load=load,ms=ms,seconds=len(x)/rate,rss=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss),ensure_ascii=False),flush=True)
