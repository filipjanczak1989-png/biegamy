"""Offline. Check cgroup v2 snapshots, never start or modify services."""
from pathlib import Path
import sys
import re

def check(folder,device):
    if not re.fullmatch(r'\d+:\d+',device):
        raise ValueError('numer urządzenia major:minor')
    def read(name):
        return (Path(folder)/name).read_text().strip()
    fails=[]
    for name,limit in [('memory.max',536870912),('memory.swap.max',0),('pids.max',64)]:
        value=read(name)
        if not value.isdecimal() or int(value)>limit:
            fails.append(name)
    quota,period=read('cpu.max').split()
    if not quota.isdecimal() or int(quota)*2>int(period):
        fails.append('cpu.max')
    io={}
    for line in read('io.max').splitlines():
        dev,*fields=line.split()
        if dev==device:
            io=dict(x.split('=',1) for x in fields)
    for k,n in [('rbps',8388608),('wbps',2097152)]:
        if not io.get(k,'').isdecimal() or int(io[k])>n:
            fails.append('io.max '+k)
    events=dict(x.split() for x in read('memory.events').splitlines())
    if events.get('oom')!='0' or events.get('oom_kill')!='0':
        fails.append('OOM')
    return fails

if __name__=='__main__':
    if len(sys.argv)!=3:
        sys.exit('Użycie: python3 lab/limits.py KATALOG_MIGAWKI MAJOR:MINOR')
    try:
        problems=check(*sys.argv[1:])
    except (OSError,ValueError):
        sys.exit('STOP — brak kompletnej migawki cgroup v2')
    if problems:
        sys.exit('STOP — '+', '.join(problems))
    print('Limity migawki zgodne. Nadal wymagany odbiór usług.')
