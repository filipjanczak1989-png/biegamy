import os,json,sys,ast,subprocess,tempfile,shutil
from pathlib import Path
from datetime import datetime,timezone
from copy import deepcopy
os.chdir(Path(__file__).resolve().parent)
sys.path.insert(0,str(Path.cwd()))
import audyt,kwalifikacja as q
def load(file): return json.loads(Path(file).read_text())
def run(*a,**kw): return subprocess.check_output(a,**kw)
def check():
    run('sh','-n','ssh-audyt.sh')
    code=Path('audyt.py').read_text()
    with tempfile.TemporaryDirectory() as td:
        fake=Path(td)/'ssh'
        fake.write_text("""#!/bin/sh
set -eu
while [ "$#" -gt 2 ]; do shift; done
test "$1" = test-m3
test "$2" = 'exec /usr/bin/nice -n 15 /usr/bin/python3 -I -B -'
cat
""")
        fake.chmod(0o700)
        env=dict(os.environ,PATH=td+':/usr/bin:/bin')
        assert run('sh','ssh-audyt.sh','test-m3',env=env)==code.encode()
        for bad in ['-V','test;exit','x y','root@test']:
            assert subprocess.run(['sh','ssh-audyt.sh',bad],env=env).returncode==2
        print('PASS transport SSH z atrapą, bez połączenia')
    for x in ast.walk(ast.parse(code)):
        if not isinstance(x,ast.Call): continue
        if isinstance(x.func,ast.Name) and x.func.id=='run':
            assert not x.keywords
            assert ast.unparse(x.args[0]) in ("'ss'","'lsblk'","'findmnt'","'sadf'","'systemctl'",'*cmd')
        if isinstance(x.func,ast.Attribute):
            assert x.func.attr not in ('write_text','write_bytes','unlink','mkdir','remove','chmod','chown','connect','send','system','popen')
    a=json.loads(run('/usr/bin/python3','-I','-B','-',input=code.encode()))
    o=load('ocena.json')
    assert set(o)==set(q.REQUIRED)|{'dni','raport_utc','min_MemAvailable_GiB','cpu_p95_pct','iowait_p95_pct','siec_p95_pct'}
    assert q.check(a,o)
    print('PASS stdin Linux',a['arch'],'+ NO GO bez potwierdzeń')
    a.update(arch='aarch64',cpu_logical=2,pid1='systemd',systemd='systemd 252',services=['radio.service'],timers=[],listeners=[],ports={'tcp':[443,80],'udp':[]},
        features={'target_exists':False,'netns_exists':False},namespaces=dict.fromkeys(('mnt','net','pid','cgroup'),True),
        cgroup={'cgroup.controllers':'cpu memory pids io'},mem_KiB=dict(MemAvailable=5242880,SwapTotal=0,SwapFree=0),
        short_sample=dict(vm_delta=dict(pswpin=0,pswpout=0,oom_kill=0),iowait_pct=1))
    for k in a['filesystems']: a['filesystems'][k]=dict(fs='ext4',flags=['rw'],device='8:1',total_B=50*q.G,available_B=30*q.G,total_inodes=500000,free_inodes=400000)
    o=dict.fromkeys(q.REQUIRED,True)
    o.update(raport_utc=a['utc'],dni=7,min_MemAvailable_GiB=5,cpu_p95_pct=40,iowait_p95_pct=4,siec_p95_pct=30)
    assert not q.check(a,o)
    for k in o:
        assert q.check(a,{**o,k:None})
    for k,v in [('dni',6),('cpu_p95_pct',40.1),('siec_p95_pct',60),('iowait_p95_pct',5),('min_MemAvailable_GiB',4.99)]:
        assert q.check(a,{**o,k:v})
    for path,v in [('arch','x86_64'),('services',['m3one-web.service']),('mem_KiB.MemAvailable',5242879),('filesystems./srv.available_B',24*q.G),('filesystems./srv.free_inodes',200000),('short_sample.vm_delta.pswpout',1),('cgroup.cgroup_controllers','cpu pids memory'),('utc','2020-01-01T00:00:00+00:00')]:
        b=deepcopy(a); t=b
        for key in path.split('.')[:-1]: t=t[key]
        t[path.split('.')[-1].replace('cgroup_controllers','cgroup.controllers')]=v
        assert q.check(b,o)
    assert audyt.history([{'cpu-load':[dict(cpu='all',idle=i,iowait=1)]} for i in range(1,101)])['cpu_p95']==94
    print('PASS model ARM64, granice, odmowy, percentyl')
    p=Path('szablony')
    assert load(p/'konfiguracja.example.json')['logowanie'] is None
    assert load(p/'lustro.example.json')['cel'].split(':')[0].endswith('.invalid')
    for s in p.glob('*.service'):
        text=s.read_text()
        for v in ['Slice=m3one.slice','User=m3one-','RootDirectory=/srv/m3one/root-','NetworkNamespacePath=/run/netns/m3one','AssertPathExists=/srv/m3one/APPROVED','NoNewPrivileges=yes','PartOf=m3one.target','LogNamespace=m3one']:
            assert v in text
        assert 'docker.sock' not in text and 'User=root' not in text
    with tempfile.TemporaryDirectory() as td:
        files=[]
        for f in p.glob('m3one*'):
            target=Path(td)/f.name
            target.write_text('\n'.join('ExecStart=/usr/bin/true' if l.startswith('ExecStart=') else l for l in f.read_text().splitlines())+'\n')
            files.append(str(target))
        env=dict(os.environ,XDG_RUNTIME_DIR=td,SYSTEMD_UNIT_PATH=td+':/usr/lib/systemd/user')
        run('systemd-analyze','--user','verify','--man=no',*files,env=env)
    print('PASS systemd user, kopia z atrapami ExecStart')
    caddy=os.getenv('CADDY','caddy')
    c=json.loads(run(caddy,'adapt','--config',str(p/'Caddyfile')))
    s=list(c['apps']['http']['servers'].values())
    assert len(s)==1 and s[0]['listen']==['10.77.0.1:443'] and s[0]['automatic_https']['disable']
    assert c['admin']['disabled']
    assert {r['match'][0]['host'][0] for r in s[0]['routes']}=={'one.ruszamy.fun','apk.ruszamy.fun'}
    assert json.dumps(c).count('10.77.0.2')==2 and json.dumps(c).count('10.77.0.3')==2
    print('PASS Caddy adapt, wyłącznie prywatny HTTPS, 2 hosty')
check()
