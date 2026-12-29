"""Łączy klatki karty z ich znacznikami czasu. Wejście tylko z rejestratora RC2-12."""
from pathlib import Path
import json,subprocess as sp,sys
d=Path(sys.argv[1]).resolve()
if not d.name.startswith(('One-RC06-','One-RC212-')):
    raise ValueError('katalog pomiaru')
frames=[]
for line in (d/'events.jsonl').read_text(encoding='UTF-8').splitlines():
    a=json.loads(line)
    if a[1]=='frame':
        assert a[2]==len(frames) and (d/f'{a[2]:06}.jpg').is_file()
        frames.append(a[3])
assert len(frames)>1
with (d/'frames.ffconcat').open('w',encoding='ascii') as f:
    print('ffconcat version 1.0',file=f)
    for i,ts in enumerate(frames):
        print(f"file '{i:06}.jpg'",file=f)
        if i+1<len(frames):
            print(f'duration {max(.001,frames[i+1]-ts):.6f}',file=f)
sp.run(['ffmpeg','-nostdin','-n','-v','error','-threads','1','-filter_threads','1','-f','concat','-safe','1',
        '-i','frames.ffconcat','-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2','-fps_mode','vfr','-an','-c:v','libx264','-pix_fmt','yuv420p',
        '-preset','ultrafast','-threads','1','-crf','20','okno.mp4'],cwd=d,check=True)
