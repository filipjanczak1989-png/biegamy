from offline import lock
lock()
import time,os,json,sys,resource,wave
from pathlib import Path
start=time.perf_counter()
import numpy as np
name=sys.argv[1]
root=Path(os.environ['M'])
folder=Path(os.environ['VOSK_MODEL']) if name in ('vosk','one') else root/(name+'-model')
if name=='one':
    import hashlib
    module=Path(__file__).resolve().parents[3]/'one/glos-lokalny/rozpoznaj.py'
    if hashlib.sha256(module.read_bytes()).hexdigest()!='41dc73af508ab1f37026d5c79149636cd012aeced09c6bb28a26bf4b394be5fb':
        raise ValueError('One 1.4.3 required')
    sys.path.insert(0,str(module.parent))
    from rozpoznaj import Polski
    model=Polski(folder)
    def transcribe(x):
        model.start()
        for i in range(0,len(x),1600):
            r=model.accept(x[i:i+1600].tobytes())
            if r['final']:return r['text']
        return model.end()['text']
elif name=='vosk':
    from vosk import Model,KaldiRecognizer,SetLogLevel
    SetLogLevel(-1)
    model=Model(str(folder))
    def transcribe(x):
        r=KaldiRecognizer(model,16000)
        r.AcceptWaveform(x.tobytes())
        return json.loads(r.FinalResult())['text']
elif name=='ks':
    import sherpa_onnx
    model=sherpa_onnx.OfflineRecognizer.from_transducer(encoder=str(folder/'encoder.int8.onnx'),decoder=str(folder/'decoder.int8.onnx'),joiner=str(folder/'joiner.int8.onnx'),tokens=str(folder/'tokens.txt'),model_type='nemo_transducer',num_threads=2)
    def transcribe(x):
        s=model.create_stream()
        s.accept_waveform(16000,x.astype('float32')/32768)
        model.decode_stream(s)
        return s.result.text
else:
    import torch
    torch.set_num_threads(2)
    torch.manual_seed(42)
    from transformers import AutoProcessor,AutoModelForSpeechSeq2Seq,AutoModelForTDT
    p=AutoProcessor.from_pretrained(folder,local_files_only=True)
    model=(AutoModelForTDT if name=='para' else AutoModelForSpeechSeq2Seq).from_pretrained(folder,local_files_only=True,dtype=torch.float32).eval()
    @torch.inference_mode()
    def transcribe(x):
        a=x.astype('float32')/32768
        if name=='co':
            inputs=p.apply_transcription_request(a,language='pl')
            y=model.generate(**inputs,max_new_tokens=72)
            out=p.decode(y,skip_special_tokens=True,audio_chunk_index=inputs['audio_chunk_index'])
        else:
            inputs=p([a],sampling_rate=16000,return_tensors='pt')
            y=model.generate(**inputs,return_dict_in_generate=True)
            out=p.decode(y.sequences,skip_special_tokens=True)
        return out if isinstance(out,str) else out[0]
if __name__=='__main__':
    data=Path(os.environ.get('DATASET',root/'corpus'))
    items=json.loads((data/'truth.json').read_text())
    if 'restart' in sys.argv:items=items[:4]
    else:
        items+= [dict(name=k,mode='probe') for k in ['silence','cut','echo0','echo1','echo2','echo3']]
    if 'zonos' in sys.argv:
        data=root/'corpus'
        items=[dict(name='zonos'+str(i),mode='probe') for i in range(2)]
    print(json.dumps(dict(model=name,offline=True,init=round(time.perf_counter()-start,3),bytes=sum(p.stat().st_size for p in folder.rglob('*') if p.is_file() and 'tests' not in p.parts))),flush=True)
    for r in items:
        with wave.open(str(data/(r['name']+'.wav'))) as w:
            assert w.getframerate()==16000 and w.getnchannels()==1 and w.getsampwidth()==2
            x=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2')
        t=time.perf_counter()
        c=time.process_time()
        out=transcribe(x)
        print(json.dumps(dict(**r,heard=out,ms=round(1000*(time.perf_counter()-t),1),cpu=round(1000*(time.process_time()-c),1),rss=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,seconds=round(len(x)/16000,4)),ensure_ascii=False),flush=True)
