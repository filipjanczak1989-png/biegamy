"""Lokalny agregator siedmiu dób. Wyłącznie CSV, bez sieci i zapisu."""
import csv,math,sys,json
from datetime import datetime,timezone,timedelta
from pathlib import Path
KEYS='utc mem_min_gib cpu_pct iowait_pct rx_B tx_B link_mbps io_some_pct io_full_pct oom_delta swap_in_delta swap_out_delta wyniki_szczyt radio kopia'.split()
def p95(nums):
    return sorted(nums)[math.ceil(.95*len(nums))-1]
def assess(rows,start,step):
    if step not in (60,120,180,240,300) or start.tzinfo!=timezone.utc or start!=start.replace(hour=0,minute=0,second=0,microsecond=0):
        raise ValueError()
    if start+timedelta(days=7)>datetime.now(timezone.utc): raise ValueError()
    n=86400//step
    points={}
    for row in rows:
        if set(row)!=set(KEYS) or not row['utc'].endswith('Z'): raise ValueError()
        idx=(datetime.fromisoformat(row['utc'][:-1]+'+00:00')-start).total_seconds()/step
        if not idx.is_integer() or not 0<=idx<7*n or idx in points: raise ValueError()
        a={k:float(row[k]) for k in KEYS[1:]}
        for k,x in a.items():
            if not math.isfinite(x) or x<0 or (k.endswith('_pct') and x>100): raise ValueError()
            if k.endswith(('_delta','_B')) and not x.is_integer():raise ValueError()
        if a['link_mbps']<=0 or a['io_full_pct']>a['io_some_pct'] or any(a[k] not in (0,1) for k in KEYS[-3:]):raise ValueError()
        a['net']=max(a['rx_B'],a['tx_B'])*8/(step*a['link_mbps']*10000)
        a['overlap']=all(a[k] for k in KEYS[-3:])
        points[int(idx)]=a
    days=[]; reasons=set()
    for i in range(7):
        day=start+timedelta(days=i)
        group=[points.get(j) for j in range(i*n,(i+1)*n)]
        valid=[x for x in group if x]
        gaps=[]
        for j,x in enumerate(group):
            if x is None:
                if not j or group[j-1] is not None:gaps.append([j,1])
                else:gaps[-1][1]+=1
        stats=dict(utc=day.date().isoformat(),samples=len(valid),missing=n-len(valid),
                   gaps_utc=[[(day+timedelta(seconds=j*step)).strftime('%H:%M'),length*step] for j,length in gaps])
        if gaps: reasons.add('luki')
        if valid:
            def series(k):return [x[k] for x in valid]
            stats.update(mem_min_gib=min(series('mem_min_gib')),overlap_s=sum(series('overlap'))*step)
            for k in ('cpu_pct','iowait_pct','net','io_some_pct','io_full_pct'):
                stats[k+'_p95']=p95(series(k))
                stats[k+'_max']=max(series(k))
            for k in KEYS[9:12]:stats[k]=int(sum(series(k)))
            if stats['mem_min_gib']<5:reasons.add('RAM')
            if stats['cpu_pct_p95']>40:reasons.add('CPU')
            if stats['iowait_pct_p95']>=5:reasons.add('iowait')
            if stats['net_p95']>=60 or stats['net_max']>100:reasons.add('sieć lub błędny mianownik')
            if stats['oom_delta']:reasons.add('OOM')
            if stats['swap_in_delta']+stats['swap_out_delta']:reasons.add('oceń trwałość swapowania')
            if stats['io_full_pct_max']>0:reasons.add('oceń epizody PSI full')
        days.append(stats)
    overlap=[a for a in points.values() if a['overlap']]
    if not overlap:reasons.add('brak jednoczesnego szczytu')
    full=all(not d['missing'] for d in days)
    worst={k:(min if k=='mem_min_gib' else max)(d[k] for d in days) for k in
           ['mem_min_gib','cpu_pct_p95','iowait_pct_p95','net_p95','io_some_pct_p95','io_full_pct_p95']} if full else None
    peak={k:(min if k=='mem_min_gib' else max)(a[k] for a in overlap)
          for k in ['mem_min_gib','cpu_pct','iowait_pct','net','io_some_pct','io_full_pct']} if overlap else None
    return dict(step_s=step,days=days,worst=worst,peak=peak,review=sorted(reasons),
                status='NO GO / weryfikacja' if reasons else 'Próg telemetryczny spełniony. Pozostaje odbiór usług.')
if __name__=='__main__':
    try:
        _,file,start,step=sys.argv
        with Path(file).open(encoding='utf-8-sig',newline='') as f:
            rows=csv.DictReader(f,strict=True)
            if rows.fieldnames!=KEYS:raise ValueError()
            result=assess(rows,datetime.strptime(start,'%Y-%m-%d').replace(tzinfo=timezone.utc),int(step))
    except Exception:sys.exit('NO GO. Użycie: okno.py plik.csv RRRR-MM-DD sekundy. Sprawdź nagłówki, wartości, okno UTC i duplikaty.')
    print(json.dumps(result,ensure_ascii=False,indent=2))
    sys.exit(1 if result['review'] else 0)
