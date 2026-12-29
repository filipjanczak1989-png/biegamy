"""Lokalny Vosk PL. Jeden model z dysku, wejście PCM16LE 16 kHz mono. Bez nasłuchu sieciowego."""
import sys
import json
import base64
from pathlib import Path
import vosk

class Polski:
    def __init__(self, path):
        if not (Path(path)/'am/final.mdl').is_file():
            raise ValueError('Brak lokalnego modelu')
        vosk.SetLogLevel(-1)
        self.model = vosk.Model(str(path))
        self.cancel()

    def cancel(self):
        self.rec = None
        self.size = 0

    def start(self):
        if self.rec:
            raise ValueError('Sesja już aktywna')
        self.size = 0
        self.rec = vosk.KaldiRecognizer(self.model, 16000)

    def accept(self, pcm):
        if not self.rec or len(pcm)%2 or not 0 < len(pcm) <= 32000 or self.size+len(pcm)>960000:
            self.cancel()
            raise ValueError('Nieprawidłowy strumień')
        self.size += len(pcm)
        if self.rec.AcceptWaveform(pcm):
            text = json.loads(self.rec.Result())['text']
            if text:
                self.cancel()
                return {'final':True, 'text':text}
        return {'final':False, 'text':json.loads(self.rec.PartialResult())['partial']}

    def end(self):
        if not self.rec:
            raise ValueError('Brak sesji')
        text = json.loads(self.rec.FinalResult())['text']
        self.cancel()
        return {'final':True, 'text':text}

if __name__ == '__main__':
    engine = Polski(sys.argv[1])
    while line := sys.stdin.buffer.readline(48000):
        if not line.endswith(b'\n'):
            break
        try:
            q = json.loads(line)
            op = q['op']
            if op == 'pcm':
                result = engine.accept(base64.b64decode(q['data'], validate=True))
            elif op in ('start','end','cancel'):
                result = getattr(engine,op)() or {'ok':True}
            else:
                raise ValueError()
        except Exception:
            engine.cancel()
            result = {'error':'local-engine'}
        print(json.dumps(result,ensure_ascii=True),flush=True)
