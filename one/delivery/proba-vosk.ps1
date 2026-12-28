# Only lab-generated Polish speech. No input devices or files containing recordings.
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=$OutputEncoding=[Text.UTF8Encoding]::new($false)
$dir=Join-Path $PSScriptRoot '../../../vosk-pl'
$zip=Join-Path $dir 'vosk-model-small-pl-0.22.zip'
if((Get-FileHash -LiteralPath $zip).Hash -ne 'C4CD16498EA544F446F9E9A55CBD602B71CFE5A2B6F2B0834D81E1B6FCE15F0D'){throw 'Model'}
Push-Location -LiteralPath $dir
try{
Add-Type -AssemblyName System.Speech
$sp=New-Object System.Speech.Synthesis.SpeechSynthesizer
$fmt=[System.Speech.AudioFormat.SpeechAudioFormatInfo]::new(16000,[System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen,[System.Speech.AudioFormat.AudioChannel]::Mono)
$items=@(foreach($v in $sp.GetInstalledVoices()|Where-Object {$_.VoiceInfo.Culture.Name -eq 'pl-PL'}){
$sp.SelectVoice($v.VoiceInfo.Name)
foreach($text in 'Wiesiek co mam dzisiaj w planie','A możemy to przełożyć na sobotę','A jak wygląda wtedy cały tydzień','Ile kilometrów przebiegłem wczoraj','A jutro'){
$m=New-Object IO.MemoryStream
$sp.SetOutputToAudioStream($m,$fmt)
$sp.Speak($text)
$sp.SetOutputToNull()
[pscustomobject]@{text=$text;data=[Convert]::ToBase64String($m.ToArray());voice=$v.VoiceInfo.Name}
$m.Dispose()
}})
$sp.Dispose()

if(!$items.Count){throw 'Brak lokalnego polskiego głosu SAPI'}
$test=@'
import json,base64,sys,vosk,time,statistics,ctypes
from pathlib import Path
vosk.SetLogLevel(-1)
t=time.perf_counter()
model=vosk.Model('vosk-model-small-pl-0.22')
print('load_s',round(time.perf_counter()-t,2))
items=json.load(sys.stdin)
def errors(ref,hyp):
    row=list(range(len(hyp)+1))
    for i,a in enumerate(ref):
        nxt=[i+1]
        for j,b in enumerate(hyp):
            nxt.append(min(nxt[-1]+1,row[j+1]+1,row[j]+(a!=b)))
        row=nxt
    return row[-1]
times=[]; last=[];bad=words=ok=exact=0
cpu=time.process_time();wall=time.perf_counter()
for i in range(3):
    for obj in items:
        audio=base64.b64decode(obj['data'])
        txt=obj['text'].lower().strip('.?!')
        t=time.perf_counter()
        rec=vosk.KaldiRecognizer(model,16000)
        results=[]
        for j in range(0,len(audio),3200):
            if rec.AcceptWaveform(audio[j:j+3200]):results.append(json.loads(rec.Result())['text'])
        end=time.perf_counter()
        results.append(json.loads(rec.FinalResult())['text'])
        last.append(time.perf_counter()-end)
        times.append(time.perf_counter()-t)
        r=' '.join(results).strip()
        ok+=bool(r);exact+=txt==r
        bad+=errors(txt.split(),r.split());words+=len(txt.split())
        if not i: print(obj['voice'],r,round(times[-1],2),flush=True)
mem=(ctypes.c_size_t*12)()
ctypes.windll.psapi.GetProcessMemoryInfo(ctypes.c_void_p(-1),ctypes.byref(mem),ctypes.sizeof(mem))
print(dict(n=len(times),results=ok,exact=exact,wer=bad/words,median_s=statistics.median(times),max_s=max(times),final_s=statistics.median(last),cpu_s=time.process_time()-cpu,wall_s=time.perf_counter()-wall,peak_MiB=mem[1]/1048576))
'@
$items |ConvertTo-Json -Compress| & ./Scripts/python.exe -X utf8 -I -c $test
if($LASTEXITCODE){throw 'Vosk'}
}finally{Pop-Location}
