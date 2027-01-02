"""Control exactly the pre-created One container. Never create or pull."""
import json
import re
import subprocess
import sys
from pathlib import Path

CONF = Path('/etc/biegamy-m3')
IMAGE = 'sha256:aeadd56d66e2955d4216d0caf00ec1c55f5dc5a6683aa186fbfdf70e46ecae5f'


def docker(*args, timeout=8):
    return subprocess.run(['docker',*args],capture_output=True,check=True,
                          text=True,timeout=timeout).stdout


def identity(cid):
    if not re.fullmatch('[a-f0-9]{64}',cid):
        raise ValueError('full container ID required')
    d = json.loads(docker('container','inspect',cid))[0]
    labels = d['Config']['Labels']
    if (d['Id'] != cid or labels.get('com.docker.compose.project')!='biegamy-m3-lab'
            or labels.get('com.docker.compose.service')!='one'):
        raise ValueError('wrong container')
    return d


def isolated(d):
    h = d['HostConfig']
    mounts = d['Mounts']
    return (d['Image']==IMAGE and d['Config']['User']=='1000:1000'
            and d['Config']['Entrypoint']==['/usr/local/bin/node','--max-old-space-size=256','--max-semi-space-size=2','--optimize-for-size','brama.mjs'] and not d['Config']['Cmd']
            and h['NetworkMode']=='none' and h['ReadonlyRootfs']
            and not h['Privileged'] and not h['CapAdd'] and 'ALL' in h['CapDrop']
            and 'no-new-privileges:true' in h['SecurityOpt']
            and h['RestartPolicy']['Name']=='no' and not h['PortBindings']
            and not h['PidMode'] and h['IpcMode'] in ('private','none')
            and 0<h['NanoCpus']<=500000000 and 0<h['PidsLimit']<=64
            and 0<h['Memory']==h['MemorySwap']<=536870912
            and len(mounts)==2 and all(m['Type']=='bind' for m in mounts)
            and {m['Destination'] for m in mounts}=={'/state','/run/one'}
            and all(len(h[k])==1 and 0<h[k][0]['Rate']<=rate for k,rate in
                    [('BlkioDeviceReadBps',8388608),('BlkioDeviceWriteBps',2097152)])
            and h['BlkioDeviceReadBps'][0]['Path']==h['BlkioDeviceWriteBps'][0]['Path'])


def control(action,cid):
    d = identity(cid)
    if action=='start':
        if not isolated(d) or d['State']['Status'] not in ('created','exited'):
            raise ValueError('isolation or state')
        (CONF/"stopping").unlink(missing_ok=True)
        # A normal stop is requested by systemd. Any spontaneous exit is a failure.
        subprocess.run(['docker','start','--attach',cid],stdout=subprocess.DEVNULL)
        if not (CONF/"stopping").exists():
            raise RuntimeError("unexpected exit")
        return 0
    if action not in ('stop','ensure-stopped'):
        raise ValueError('action')
    if d['State']['Running']:
        (CONF/"stopping").touch()
        docker('stop','--time','60',cid,timeout=75)
        d=identity(cid)
    if d['State']['Running'] or d['State']['Status'] not in ('created','exited'):
        raise RuntimeError('stop not confirmed')
    if d['State'].get('OOMKilled') or d['State'].get('ExitCode',0):
        (CONF/'STOP').touch()
        raise RuntimeError('unclean stop')
    return 0


if __name__=='__main__':
    try:
        sys.exit(control(sys.argv[1],(CONF/'container.id').read_text().strip()))
    except Exception as exc:
        print('HOLD',type(exc).__name__,file=sys.stderr)
        (CONF/'STOP').touch()
        sys.exit(1)
