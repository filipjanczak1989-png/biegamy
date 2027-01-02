"""Summarise the interleaved race runs. Never controls services."""
from pathlib import Path
from statistics import median
import csv
import math
import sys

def require(test, why):
    if not test:
        raise ValueError(why)

def parse(log):
    require(log.count('\nDONE\n') == 1 and 'panic:' not in log and 'AssertionError' not in log,'incomplete guest')
    require('\noom_kill 0\n' in log and '\noom 0\n' in log,'memory events')
    phone='RESULT local1 ' in log
    second='RESULT pair1 ' in log
    require(f'\nadditional runs verified {60 if phone else 70 if second else 180}\n' in log,'final journal')
    rows, writes, profiles = {}, {}, {}
    for line in log.splitlines():
        if line.startswith('RESULT '):
            _,key,*pairs=line.split()
            require(key not in rows,'duplicate series')
            row={k:int(n) for k,n in (pair.split('=') for pair in pairs)}
            require(row.get('records')==500 and row.get('frames')==3200,'data loss')
            require(0<row['p95_us']<=row['p99_us']<=row['worst_us'],'percentiles')
            rows[key]=row
        elif line.startswith('ONE '):
            _,key,_,ms,_,*samples=line.split()
            if key.startswith('local'):
                require(not samples and int(ms)>=9900 and key not in writes,'invalid idle interval')
                writes[key]=(int(ms),[])
                continue
            latencies,=samples
            require(key not in writes,'duplicate writes')
            values=list(map(int,latencies.split(',')))
            require(len(values)==(2 if key.startswith(('pair','read')) else 12) and min(values)>0,'incomplete writes')
            writes[key]=(int(ms),values)
        elif line.startswith('PROFILE '):
            _,key,*config=line.split()
            require(key not in profiles,'duplicate profile')
            profiles[key]=config
    require(len([x for x in log.splitlines() if x.startswith('additional runs verified ')])==1,'ambiguous count')
    dev='254:16' if second else '254:0'
    require(f'{dev} rbps=8388608 wbps=2097152 ' in log,'device limit')
    require(f'{dev} rbytes=' in log,'no I/O evidence')
    require('\n536870912\n64\n' in log,'memory and pids')
    names=['off','read','local','pin'] if phone else ['off','pin','pair'] if second else ['off','base','pin','pace']
    expected={name+str(i) for name in names for i in range(1,6)}
    active={k for k in expected if not k.startswith('off')}
    require(set(rows)==expected|{'warm','offBefore','offAfter'},'missing results')
    require(set(writes)==set(profiles)==active,'missing concurrent activity')
    for key,config in profiles.items():
        require(config==('0-1 50000 100000 100' if key.startswith('base') else '1 5000 10000 10').split(),'unexpected profile')
    return names,rows,writes

def report(log,stream):
    names,rows,writes=parse(log)
    writer=csv.writer(stream,lineterminator='\n')
    writer.writerow(['profile','block','p95_ms','control_ms','paired_delta_pct','p99_ms','worst_ms','radio_max_ms','late250','operations' if 'local' in names else 'writes','elapsed_ms','operation_max_ms' if 'local' in names else 'write_max_ms'])
    for name in names:
        ratios,values,latencies=[],[],[]
        late=over=0
        for i in range(1,6):
            key=name+str(i)
            row=rows[key]
            p=row['p95_us']/1000
            control=rows['off'+str(i)]['p95_us']/1000
            change=100*(p/control-1)
            elapsed,times=writes.get(key,(0,[]))
            latencies.extend(times)
            late+=row['late250']
            over+=name!='local' and elapsed>10000
            ratios.append(change)
            values.append(p)
            writer.writerow([name,i,p,control,round(change,2),row['p99_us']/1000,row['worst_us']/1000,row['max_delay_us']/1000,row['late250'],len(times),elapsed,max(times,default=0)])
        if name=='off':
            reference=median(values)
        else:
            passed=sum(rows[name+str(i)]['p95_us']*10 < rows['off'+str(i)]['p95_us']*11 for i in range(1,6))
            print('series satisfying all local checks:',sum(
                rows[name+str(i)]['p95_us']*10 < rows['off'+str(i)]['p95_us']*11
                and rows[name+str(i)]['late250']==0 and (name=='local' or writes[name+str(i)][0]<=10000)
                for i in range(1,6)),'of 5')

        print(name, 'median p95',median(values),'ms','vs off %.2f%%'%(100*(median(values)/reference-1)),
              'paired median %.2f%%'%median(ratios),'below 10%',passed if name!='off' else 5,'/5',
              'late250',late,'overrun',over,'operation p95 ms' if 'local' in names else 'write p95 ms',sorted(latencies)[math.ceil(.95*len(latencies))-1] if latencies else '-')
    print('off before/after us',rows['offBefore']['p95_us'],rows['offAfter']['p95_us'])

if __name__=='__main__':
    raw=Path(sys.argv[1]).read_text()
    parse(raw)
    with Path(sys.argv[2]).open('w',newline='') as f:
        report(raw,f)
