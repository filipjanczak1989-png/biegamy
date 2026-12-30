"""Read only pinned evidence. No model, probe, prompts or external API calls."""
from decimal import Decimal
import hashlib,json,subprocess
from pathlib import Path
from rc19 import need

SOURCE='50cb0f31e043d505868a6431ee77b0e4716128e5'
LAB='37a9e98184e3e5138235915afaaab0a5eeb0c188'
def source(name):
    return subprocess.check_output(['git','show',SOURCE+':laboratorium/wicedyrektor/rc21/RC21/'+name],cwd=Path(__file__).parent)

def analyze(trace):
    data=json.loads(trace,parse_float=Decimal)
    result={}
    for mode in ('now','later','timeout'):
        rows=[r for r in data['results'] if r['mode']==mode]
        need(len(rows)==len(set(r['q'] for r in rows))==12 and all(r['sent'] and r['asked'] for r in rows),mode)
        result[mode]=sum(r['found'] for r in rows)
    ledger=data['ledger']
    need([r['i'] for r in ledger]==[100,101,102,103],'Niepełny zapis limitu')
    need(all(r['n']==100 and r['spent']==ledger[0]['spent'] for r in ledger),'Zmiana liczby wysyłek lub kosztu')
    result['reserved_delta_usd']=[str(r['reserved']-ledger[0]['reserved']) for r in ledger[1:]]
    result['stable']=all(r['reserved']==ledger[0]['reserved'] for r in ledger)
    return result

def verify():
    hashes={line[66:]:line[:64] for line in source('SHA256SUMS').decode().splitlines()}
    need(len(hashes)==11,'Manifest RC21')
    files={k:source(k) for k in hashes}
    need(all(hashlib.sha256(files[k]).hexdigest()==v for k,v in hashes.items()),'SHA256 RC XXI')
    need(LAB.encode() in files['Raport.md'],'SHA laboratorium')
    return dict(source=SOURCE,lab=LAB,files=len(files),trace=hashes['trace.json'],**analyze(files['trace.json']))

if __name__=='__main__':print(json.dumps(verify(),indent=2))
