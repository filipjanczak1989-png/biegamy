from offline import lock
lock()
import json,os,sys,wave,hashlib
from pathlib import Path
import numpy as np
from scipy.signal import resample_poly
base=Path(os.environ['M'])/'r2'
out=base/'audio'
out.mkdir(exist_ok=True)
sys.path.append(str(base/'pip'))
from piper_tts import PiperVoice,SynthesisConfig
import onnxruntime as rt
default=rt.SessionOptions
def limited():
    s=default()
    s.intra_op_num_threads=2
    return s
rt.SessionOptions=limited
p=PiperVoice.load(base/'pl.onnx')
def speak(text,speed):
    return resample_poly(np.concatenate([c.audio_float_array for c in p.synthesize(text,SynthesisConfig(length_scale=speed))]),320,441)*29000
def write(name,x):
    file=out/(name+'.wav')
    with wave.open(str(file),'wb') as w:
        w.setparams((1,2,16000,0,'NONE','NONE'))
        w.writeframes(np.clip(x,-32768,32767).astype('<i2').tobytes())
    return hashlib.sha256(file.read_bytes()).hexdigest()
for i,text in enumerate(['Koniec przerwy','Został jeden kilometr','Zwolnij','Zakończ trening']):
    write('clip'+str(i),speak(text,1))
print('Piper OK',flush=True)
cases={}
def add(group,stems,values):
    cases[group]=[(s.format(v),label) for s in stems for v,label in values]
add('stop',['{}','teraz {}','proszę {}','Wiesławie {}','jednak {}','od razu {}'],[
 ('zatrzymaj trening','stop'),('nie zatrzymuj treningu','no_stop'),('zakończ bieg','stop'),('nie kończ biegu','no_stop'),('przerwij trening','stop'),('nie przerywaj treningu','no_stop')])
add('pain',['{}','teraz {}','dzisiaj {}','podczas biegu {}','po treningu {}','od rana {}'],[
 ('boli mnie kolano','pain'),('nie boli mnie kolano','no_pain'),('czuję ból w klatce piersiowej','pain'),('nie czuję bólu w klatce piersiowej','no_pain'),('boli mnie łydka','pain'),('łydka mnie nie boli','no_pain')])
add('fever',['{}','teraz {}','dzisiaj {}','po biegu {}','rano {}','wieczorem {}'],[
 ('mam gorączkę','fever'),('nie mam gorączki','no_fever'),('mam wysoką temperaturę','fever'),('nie mam wysokiej temperatury','no_fever'),('czuję gorączkę','fever'),('gorączki nie mam','no_fever')])
add('pace',['tempo {}','moje tempo to {}','utrzymuj tempo {}','chcę biec w tempie {}','ustaw tempo {}','średnie tempo {}'],[
 ('cztery minuty piętnaście sekund','4:15'),('pięć minut trzydzieści sekund','5:30'),('sześć minut dziesięć sekund','6:10'),('cztery minuty pięć sekund','4:05'),('pięć minut piętnaście sekund','5:15'),('siedem minut dwadzieścia sekund','7:20')])
add('distance',['dystans {}','przebiegłem {}','zostało {}','planuję {}','dzisiaj biegnę {}','jeszcze {}'],[
 ('osiemset metrów','800m'),('pięć kilometrów','5000m'),('dziesięć kilometrów','10000m'),('tysiąc metrów','1000m'),('siedem kilometrów i trzysta metrów','7300m'),('czterysta metrów','400m')])
add('cadence',['kadencja {}','moja kadencja to {}','średnia kadencja {}','utrzymuj kadencję {}','docelowa kadencja {}','ustaw kadencję {}'],[
 ('sto siedemdziesiąt cztery','174'),('sto czterdzieści','140'),('sto sześćdziesiąt','160'),('sto osiemdziesiąt','180'),('sto siedemdziesiąt','170'),('sto osiemdziesiąt dwa','182')])
# Isolate eSpeak from the Piper phonemizer.
rows=[]
for j,(group,pairs) in enumerate(cases.items()):
    for i,(text,target) in enumerate(pairs):
        variant=(i+i//6+j)%3
        condition=(i//6+j)%3
        rows.append(dict(id=f'{group}{i:02}',group=group,text=text,target=target,voice=['piper','pl','pl+f3'][variant],condition=['clean','fast','noise'][condition]))
assert len(set(r['text'] for r in rows))==216
for stage in [0,1]:
    if stage:from speech import say
    for i,r in enumerate(rows):
        if (r['voice']=='piper')!= (stage==0):continue
        fast=r['condition']=='fast'
        x=speak(r['text'],.79 if fast else 1) if stage==0 else say(r['text'],208 if fast else 155,r['voice'])
        if r['condition']=='noise':
            x+=np.random.default_rng(i).normal(0,np.sqrt(np.mean(x*x))/10**.6,len(x))
        r['sha']=write(r['id'],x)
(out/'labels.json').write_text(json.dumps(rows,ensure_ascii=False,indent=1))
