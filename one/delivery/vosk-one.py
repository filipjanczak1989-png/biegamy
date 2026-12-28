"""One PA II. Lokalny proces potomny, tylko stdin/stdout. Bez otwierania urządzeń."""
import os,time,ctypes
import base64, json, sys, zipfile, hashlib
from pathlib import Path
import vosk

def send(**msg):
    print(json.dumps(msg,ensure_ascii=True),flush=True)

root=Path.cwd()
name="vosk-model-small-pl-0.22"
archive=root/(name+".zip")
if hashlib.file_digest(archive.open("rb"),"sha256").hexdigest()!="c4cd16498ea544f446f9e9a55cbd602b71cfe5a2b6f2b0834d81e1b6fce15f0d":
    raise ValueError()
with zipfile.ZipFile(archive) as z:
    for item in z.infolist():
        if not item.is_dir():
            with (root/item.filename).open("rb") as f,z.open(item) as part:
                if hashlib.file_digest(f,"sha256").digest()!=hashlib.file_digest(part,"sha256").digest():
                    raise ValueError()
vosk.SetLogLevel(-1)
model=vosk.Model(str(root/name))
send(ready=True)
r=None
id=None
for line in sys.stdin:
    msg=json.loads(line)
    if msg["op"]=="start":
        id=msg["id"]
        r=vosk.KaldiRecognizer(model,16000)
        cpu=time.process_time()
        send(id=id,started=True)
    elif msg["id"]==id and r is not None:
        if msg["op"]=="stop":
            r=None
        elif msg["op"]=="pcm":
            pcm=base64.b64decode(msg["data"],validate=True)
            if r.AcceptWaveform(pcm):
                text=json.loads(r.Result())["text"].strip()
                if text:
                    r=None
                    if os.environ.get("BM_METRYKI")=="1":
                        mem=(ctypes.c_size_t*12)()
                        if ctypes.windll.psapi.GetProcessMemoryInfo(ctypes.c_void_p(-1),ctypes.byref(mem),ctypes.sizeof(mem)):
                            send(cpuMs=round((time.process_time()-cpu)*1000),peakMiB=mem[1]//1048576,rssMiB=mem[2]//1048576)
                    send(id=id,final=True,text=text)
            else:
                text=json.loads(r.PartialResult())["partial"].strip()
                if text:
                    send(id=id,final=False,text=text)
