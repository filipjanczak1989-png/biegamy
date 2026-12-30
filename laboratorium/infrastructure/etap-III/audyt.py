#!/usr/bin/python3
"""Linux, tylko odczyt. Python 3.8+, uruchamiaj przez python3 -I -B."""
import os, re, sys, json, time, platform, subprocess, shutil
from pathlib import Path
from datetime import datetime, timezone

PATH = '/usr/sbin:/usr/bin:/sbin:/bin'
def read(p):
    try:
        return Path(p).read_text(errors='replace').strip()
    except OSError:
        return None

def run(*a):
    exe=shutil.which(a[0],path=PATH)
    if not exe: return None
    try:
        r=subprocess.run([exe,*a[1:]],stdin=subprocess.DEVNULL,stderr=subprocess.DEVNULL,
            stdout=subprocess.PIPE,timeout=6,env={'PATH':PATH,'LC_ALL':'C','SYSTEMD_COLORS':'0'})
        if r.returncode==0: return r.stdout.decode(errors='replace').strip()
    except (OSError,subprocess.TimeoutExpired): pass
    return None

def values(path):
    return {k:int(v) for k,v in re.findall(r'^(\w+):?\s+(\d+)',read(path) or '',re.M)}

def sample():
    v=values('/proc/vmstat')
    cpu=(read('/proc/stat') or '').splitlines()
    net=[l.split(':',1)[1].split() for l in (read('/proc/net/dev') or '').splitlines()[2:]
         if ':' in l and l.split(':')[0].strip()!='lo']
    return (time.monotonic(),list(map(int,cpu[0].split()[1:9])) if cpu else [],
        {k:v.get(k) for k in ('pswpin','pswpout','oom_kill','pgmajfault')},
        [sum(int(l[i]) for l in net) for i in (0,8)] if net else [])

def delta(a,b):
    d=[y-x for x,y in zip(a[1],b[1])]
    n=sum(d)
    return dict(seconds=round(b[0]-a[0],2),
        busy_pct=round(100*(n-d[3]-d[4])/n,2) if n and len(d)>=5 else None,
        iowait_pct=round(100*d[4]/n,2) if n and len(d)>=5 else None,
        steal_pct=round(100*d[7]/n,2) if n and len(d)>=8 else None,
        vm_delta={k:b[2][k]-x if None not in (x,b[2][k]) else None for k,x in a[2].items()},
        rx_tx_bytes=[y-x for x,y in zip(a[3],b[3])])

def space(path):
    p=Path(path)
    while not p.exists(): p=p.parent
    try:
        v=os.statvfs(p)
        opts=run('findmnt','-n','-o','OPTIONS','-T',str(p))
        return dict(probed=str(p),fs=run('findmnt','-n','-o','FSTYPE','-T',str(p)),
            device=run('findmnt','-n','-o','MAJ:MIN','-T',str(p)),
            flags=sorted(set(opts.split(',')) & set('ro rw noexec nosuid nodev usrquota grpquota prjquota pquota quota'.split())) if opts else None,
            available_B=v.f_bavail*v.f_frsize,total_B=v.f_blocks*v.f_frsize,
            free_inodes=v.f_favail,total_inodes=v.f_files)
    except OSError: return None

def ports():
    result={}
    for proto in ('tcp','tcp6','udp','udp6'):
        s=read('/proc/net/'+proto)
        result[proto]=sorted({int(l.split()[1].split(':')[1],16) for l in s.splitlines()[1:]
            if proto.startswith('udp') or l.split()[3]=='0A'}) if s else None
    return result

def cron(p):
    try:
        items=list(Path(p).iterdir())
        return len(items)
    except OSError: return None

def owners():
    data=run('ss','-H','-lntup')
    if data is None: return None
    rows=[]
    for line in data.splitlines():
        a=line.split()
        if len(a)<6: continue
        ip,_,port=a[4].rpartition(':')
        scope='loopback' if ip in ('127.0.0.1','[::1]') else 'all' if ip in ('*','0.0.0.0','[::]') else 'specific'
        if port.isdigit(): rows.append([a[0],scope,int(port),re.findall(r'\("([A-Za-z0-9._-]+)"',line)])
    return rows

def schedules():
    # Wyłącznie pola czasowe. Nie wykonuje zadań, nie wypisuje treści poleceń.
    files=[Path('/etc/crontab')]
    try:
        files += [p for p in Path('/etc/cron.d').iterdir() if re.fullmatch('[A-Za-z0-9_-]+',p.name)]
    except OSError: pass
    out=[]
    for p in files:
        try:
            if p.is_symlink() or not p.is_file() or p.stat().st_size>131072: continue
            text=read(p)
            if text is None: continue
            for line in text.splitlines():
                a=line.split()
                if not a or a[0].startswith('#'): continue
                if a[0] in ('@reboot','@yearly','@monthly','@weekly','@daily','@hourly','@annually','@midnight'):
                    out.append(a[0])
                elif len(a)>=7 and all(re.fullmatch(r'[0-9*/,?-]+',x) for x in a[:5]):
                    out.append(' '.join(a[:5]))
        except OSError: pass
    return sorted(out)

def history(rows):
    # Wyłącznie agregaty. CPU z sysstat nie jest metryką rozliczeniową OCI.
    cpu=[]; io=[]; mem=[]; swap=[]
    for row in rows:
        for c in row.get('cpu-load',[]):
            if c.get('cpu')=='all':
                cpu.append(100-float(c['idle']))
                io.append(float(c['iowait']))
        m=row.get('memory',{})
        if 'avail' in m: mem.append(float(m['avail']))
        if 'kbavail' in m: mem.append(float(m['kbavail']))
        s=row.get('swap-pages',{})
        if 'pswpin' in s and 'pswpout' in s: swap.append(float(s['pswpin'])+float(s['pswpout']))
    def p95(a): return round(sorted(a)[(95*len(a)-1)//100],3) if a else None
    return dict(cpu_samples=len(cpu),cpu_p95=p95(cpu),cpu_max=max(cpu,default=None),
        io_p95=p95(io),available_min_KiB=min(mem,default=None),swap_pages_s_max=max(swap,default=None))

def past():
    from datetime import date,timedelta
    result={}
    if not shutil.which('sadf',path=PATH): return None
    for i in range(1,8):
        d=date.today()-timedelta(days=i)
        result[str(d)]=None
        for base in ('/var/log/sysstat','/var/log/sa'):
            for fmt in ('sa%Y%m%d','sa%d'):
                p=Path(base)/d.strftime(fmt)
                try:
                    if p.is_symlink() or not p.is_file() or p.stat().st_size>16777216: continue
                    data=run('sadf','-j','-t',str(p),'--','-u','-r','-W')
                    host=json.loads(data)['sysstat']['hosts'][0]
                    if host.get('file-date')!=str(d): continue
                    result[str(d)]=history(host['statistics'])
                    break
                except (ValueError,TypeError,KeyError,IndexError,OSError,AttributeError): pass
            if result[str(d)] is not None: break
    return result

def audit():
    begin=sample()
    mem=values('/proc/meminfo')
    cg='/sys/fs/cgroup/'
    cmd=['systemctl','--system','--no-pager','--plain','--no-legend']
    units=run(*cmd,'list-units','--type=service','--state=active') if Path('/run/systemd/system').is_dir() else None
    names=[l.split()[0] for l in units.splitlines() if l.strip()] if units is not None else None
    timers=run(*cmd,'list-timers','--all') if units is not None else None
    tools='docker dockerd podman containerd runc systemd systemctl caddy nginx apache2 httpd haproxy traefik wg ip nft rsync age ssh restic borg rclone sar iostat logrotate setfacl'.split()
    procs=[read(p) for p in Path('/proc').glob('[0-9]*/comm')]
    known='dockerd docker-proxy containerd rootlesskit podman caddy nginx apache2 httpd haproxy traefik node cron crond restic borg rsync rclone'.split()
    report=dict(schema=3,utc=datetime.now(timezone.utc).isoformat(),arch=platform.machine(),
        kernel=platform.release(),cpu_logical=os.cpu_count(),pid1=read('/proc/1/comm'),
        systemd=(run('systemctl','--version') or '?').splitlines()[0],
        mem_KiB={k:mem.get(k) for k in ('MemTotal','MemAvailable','MemFree','Cached','SwapTotal','SwapFree','Dirty','Writeback')},
        load_1_5_15=os.getloadavg(),uptime_s=(read('/proc/uptime') or '?').split()[0],
        vm_since_boot=begin[2],pressure={k:read('/proc/pressure/'+k) for k in ('io','memory','cpu')},
        filesystems={p:space(p) for p in ('/','/var','/var/log','/srv','/srv/m3one','/opt','/tmp')},
        block_types=run('lsblk','-bno','TYPE,SIZE,FSTYPE,RO,ROTA'),
        cgroup={k:read(cg+k) for k in ('cgroup.controllers','cgroup.subtree_control','cpu.max','memory.max','memory.swap.max','pids.max','io.max')},
        namespaces={x:Path('/proc/self/ns/'+x).exists() for x in ('mnt','net','pid','user','cgroup')},
        features={k:Path(p).exists() for k,p in dict(tun='/dev/net/tun',wireguard_loaded='/sys/module/wireguard',
            docker_socket='/run/docker.sock',docker_data='/var/lib/docker',selinux='/sys/fs/selinux',apparmor='/sys/module/apparmor',
            target_exists='/srv/m3one',netns_exists='/run/netns/m3one').items()},
        binaries=[x for x in tools if shutil.which(x,path=PATH)],
        observed_processes={x:procs.count(x) for x in known if x in procs},
        ports=ports(),listeners=owners(),services=names,timers=timers.splitlines() if timers is not None else None,
        isolation_limits={k:Path(cg+'system.slice/'+k).exists() for k in ('cpu.max','memory.max','memory.swap.max','pids.max','io.max')},
        system_slice={k:read(cg+'system.slice/'+k) for k in ('cpu.max','memory.max','memory.swap.max','pids.max','io.max')},
        cron_entries={p:cron(p) for p in ('/etc/cron.d','/etc/cron.hourly','/etc/cron.daily','/etc/cron.weekly','/etc/cron.monthly','/var/spool/cron','/var/spool/cron/crontabs','/var/log/sa','/var/log/sysstat')},
        crontab_present=Path('/etc/crontab').is_file(),
        backup_hints=[x for x in (names or [])+(timers or '').splitlines()
            if re.search('backup|kopia|kopie|rsync|restic|borg|snapshot|rclone|lustro',x,re.I)])
    time.sleep(3)
    report['short_sample']=delta(begin,sample())
    report['system_cron_times']=schedules()
    report['history']=past()
    report['decision']='NO GO - wymagane potwierdzenia operatora'
    return report

if __name__=='__main__':
    if len(sys.argv)!=1 or sys.platform!='linux': sys.exit('Linux, bez argumentów')
    print(json.dumps(audit(),indent=2,ensure_ascii=True))
