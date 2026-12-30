"""Zestawienie fal. Najbliższa ranga, bez interpolacji."""
from pathlib import Path
import math,csv,json,sys
def q(a,p):
    return round(sorted(a)[math.ceil(len(a)*p)-1],2) if a else None
def metrics(a):
    return [q(a,p) for p in (.5,.95,.99)]
def summary(folder):
    for path in sorted(folder.glob('*-?.json')):
        doc=json.loads(path.read_text())
        for typ in ['only','idle','mixed','backup']:
            samples=[r for r in doc['records'] if r['kind']==typ]
            if not samples:continue
            val=lambda key:[x.get(key) for x in samples]
            row=dict(test=path.stem,kind=typ,waves=len(samples),db_MiB=round(sum(doc['db'].values())/2**20,3),
              peak_RSS_MiB=round(max(val('rss')),1),response_B=sum(val('bytes')))
            for k in ('report','light','pain','elapsed','cpu'):
                times=val(k) if k in ('cpu','elapsed') else sum(val(k),[])
                row[k+'_n']=len(times)
                for label,x in zip(['p50','p95','p99'],metrics(times)):row[k+'_'+label]=x
            for key in ('rchar','wchar','read_bytes','write_bytes','syscr','syscw'):
                row[key+'_per_wave']=round(sum(x[key] for x in val('io'))/len(samples),1)
            row['backup_ms_p50']=q([c['copy_ms'] for c in val('copy') if c],.5)
            row['restore_included_ms_p50']=q([c['total_ms'] for c in val('copy') if c],.5)
            yield row
if __name__=='__main__':
    rows=list(summary(Path(sys.argv[1])))
    out=csv.DictWriter(sys.stdout,fieldnames=rows[0],lineterminator='\n')
    out.writeheader();out.writerows(rows)
