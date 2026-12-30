from pathlib import Path
import base64,zipfile,hashlib
file=Path('Odsłuch-PL.html')
with zipfile.ZipFile('/workspace/Astra-Lokalna-Odsluch-PL.zip','w',zipfile.ZIP_DEFLATED) as z:
    z.write(file)
    z.write('LOKALNA.md')
    for i,name in enumerate(['Koniec-przerwy','Zostal-jeden-kilometr','Zwolnij','Zakoncz-trening']):
        blob=Path(f'../rc16/clips/{i}.wav').read_bytes()
        assert base64.b64encode(blob) in file.read_bytes()
        assert hashlib.sha256(blob).hexdigest()+'  clips/'+str(i)+'.wav' in Path('../rc16/results/clips.sha256').read_text()
        z.writestr(str(i+1)+'-'+name+'.wav',blob)
