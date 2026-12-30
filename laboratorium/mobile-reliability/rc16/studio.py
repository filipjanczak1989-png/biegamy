# Local text-only generation. No reference audio, embeddings or voice presets.
from offline import lock
lock()
import os,json,time,resource,shutil,tempfile,wave
from pathlib import Path
start=time.perf_counter()
import torch
import numpy as np
from scipy.signal import resample_poly
from transformers import AutoProcessor,Zonos3MiniForConditionalGeneration
from zac import load_decoder
torch.manual_seed(42)
torch.set_num_threads(2)
root=Path(os.environ['M'])
model=root/'zo-model'
with tempfile.TemporaryDirectory() as tmp:
    for f in model.iterdir():
        if f.suffix in ('.json','.jinja'): shutil.copy(f,tmp)
    # Use the vendor's small local ZAC decoder instead of fetching the full tokenizer.
    f=Path(tmp)/'processor_config.json'
    j=json.loads(f.read_text())
    j.pop('audio_tokenizer',None)
    f.write_text(json.dumps(j))
    p=AutoProcessor.from_pretrained(tmp,local_files_only=True)
m=Zonos3MiniForConditionalGeneration.from_pretrained(model,dtype=torch.float32,local_files_only=True).eval()
decoder=load_decoder(device='cpu',checkpoint=str(root/'zac-model/zac-1-decoder-keep2_plain.safetensors'))
init=time.perf_counter()-start
for i,text in enumerate(['Zwolnij.', 'Zakończ trening.', 'Nie mam gorączki.']):
    t=time.perf_counter()
    c=time.process_time()
    req=[{'role':'user','content':[{'type':'text','text':text}]}]
    with torch.inference_mode():
        inp=p.apply_chat_template(req,tokenize=True,return_dict=True,processor_kwargs={'language':'pl','text_normalization':False})
        out=m.generate(**inp,max_new_tokens=96,return_dict_in_generate=True)
        n=int((out.sequences==p.audio_token_id).flip(-1).cumprod(-1).sum())
        assert n>0
        delayed=out.audio_sequences[:,-n:].long()
        codes=p.revert_delay_pattern(delayed)[0]
        ends=(delayed[0]==p.audio_stream_eos_id).nonzero()
        assert len(ends)>0,'no end token'
        length=int((ends[:,0]-ends[:,1]).min())
        codes=codes[:length].contiguous()
        assert len(codes)>0 and codes.min()>=0 and codes.max()<4096
        pcm=(decoder.decode(codes)*decoder.output_gain()).cpu().numpy().reshape(-1)
        assert np.isfinite(pcm).all() and np.max(np.abs(pcm))>.01
        audio=resample_poly(pcm,160,441)
        with wave.open(str(Path('clips')/('zonos'+str(i)+'.wav')),'wb') as f:
            f.setparams((1,2,16000,0,'NONE','NONE'))
            f.writeframes(np.clip(audio*32767,-32768,32767).astype('<i2').tobytes())
        print(json.dumps(dict(text=text,init=init,ms=1000*(time.perf_counter()-t),cpu=1000*(time.process_time()-c),rss=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,seconds=len(audio)/16000)),flush=True)
