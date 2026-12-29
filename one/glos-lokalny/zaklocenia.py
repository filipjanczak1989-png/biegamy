"""Lokalny Vosk, syntetyczny sygnał w RAM. Bez przechwytywania wejścia."""
from egzamin import Polski,audio,np,sys
from pathlib import Path
from tempfile import TemporaryDirectory
with TemporaryDirectory() as d:
    try:Polski(Path(d))
    except ValueError:print('Brak modelu, odmowa OK')
    else:raise AssertionError()
model=Polski(sys.argv[1])
def proba(nazwa,pcm):
    model.start()
    for i in range(0,len(pcm),3200):
        r=model.accept(pcm[i:i+3200])
        if r['final']:break
    else:r=model.end()
    print(nazwa,r['text'] or '(brak tekstu)')
    return r['text']
assert not proba('cisza',bytes(96000))
szum=np.random.default_rng(42).normal(0,600,48000).astype('<i2').tobytes()
proba('sam szum',szum)
for text in ['przerwa powinna trwać trzydzieści sekund','ile kilometrów mam jutro przebiec']:
    for noise in [False,True]:
        proba(('12 dB ' if noise else 'bez zakłóceń ')+text+' →',audio(text,150,noise))
model.start()
model.accept(szum[:3200])
model.cancel()
assert not proba('cisza po anulowaniu',bytes(64000))
