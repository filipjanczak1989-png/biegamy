"""One only. No shell, no dynamically supplied unit names."""
import json
import os
import fcntl
import re
import subprocess
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

CONF = Path('/etc/biegamy-m3')
ONE = 'biegamy-m3-one.service'
JOBS = ('biegamy-m3-backup.service', 'biegamy-m3-update.service')
MIN = timedelta(minutes=1)


def timestamp(value):
    if not re.fullmatch(r'\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d', value):
        raise ValueError('required ISO timestamp and offset')
    return datetime.fromisoformat(value).astimezone(timezone.utc)


def unique(items):
    result = {}
    for key, value in items:
        if key in result:
            raise ValueError('duplicate key')
        result[key] = value
    return result


def mode(data, now):
    if set(data) != {'enabled', 'valid_from', 'valid_until', 'events'}:
        raise ValueError('schema')
    start, end = map(timestamp, (data['valid_from'], data['valid_until']))
    if data['enabled'] is not True or not start <= now < end:
        return 'HOLD'
    if end-start > timedelta(days=31) or not isinstance(data['events'], list):
        return 'HOLD'
    seen = set()
    state = 'OPEN'
    for event in data['events']:
        if set(event) != {'id','start','end','finished_at'}:
            raise ValueError('event')
        key = event['id']
        if not re.fullmatch('[a-z0-9-]{1,60}', key) or key in seen:
            raise ValueError('id')
        seen.add(key)
        a,b = timestamp(event['start']),timestamp(event['end'])
        if b <= a:
            raise ValueError('event range')
        finished = event['finished_at']
        if finished is not None:
            finished = timestamp(finished)
            if not a <= finished <= now:
                raise ValueError('finish')
        if now >= a-30*MIN and (not finished or now < max(b,finished)+30*MIN):
            state = 'RACE'
        if state!='RACE' and a-60*MIN <= now < a-30*MIN:
            state = 'PREP'
    # Do not admit long jobs or start a cold container just before expiry.
    if end-now <= 15*MIN:
        return 'RACE'
    return state


def remember(data,now,folder):
    # An event observed in the protected window must remain on record until closed.
    with (folder/'lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX)
        path=folder/'pending.json'
        old=json.loads(path.read_text()) if path.exists() else {}
        if not isinstance(old,dict):
            return 'HOLD'
        by_id={e['id']:e for e in data['events']}
        if not old.keys() <= by_id.keys():
            return 'HOLD'
        pending={}
        for key,event in by_id.items():
            a,b=timestamp(event['start']),timestamp(event['end'])
            if key in old:
                b=max(b,timestamp(old[key]))
            if now>=a-30*MIN or key in old:
                done=event['finished_at']
                if not done or now<max(b,timestamp(done))+30*MIN:
                    pending[key]=b.isoformat()
        if pending!=old:
            tmp=folder/'pending.tmp'
            with tmp.open('w') as f:
                json.dump(pending,f)
                f.flush()
                os.fsync(f.fileno())
            tmp.replace(path)
            fd=os.open(folder,os.O_DIRECTORY)
            try:
                os.fsync(fd)
            finally:
                os.close(fd)
        return 'RACE' if pending else 'OPEN'


def read_mode(directory=CONF, now=None, *, ledger=None):
    if (directory/'STOP').exists():
        return 'HOLD'
    try:
        if now is None:
            clock = subprocess.run(['timedatectl','show','-p','NTPSynchronized','--value'],
                                   capture_output=True, text=True, timeout=4, check=True)
            if clock.stdout.strip() != 'yes':
                return 'HOLD'
            now = datetime.now(timezone.utc)
        policy = json.loads((directory/'calendar.json').read_text(), object_pairs_hook=unique)
        result=mode(policy,now)
        if ledger is not None and result!='HOLD':
            check=remember(policy,now,ledger)
            if check!='OPEN':
                return check
        return result
    except (OSError,ValueError,TypeError,KeyError,OverflowError,RecursionError,subprocess.SubprocessError):
        return 'HOLD'


def commands(state):
    if state == 'OPEN':
        return [('start',ONE)]
    if state == 'PREP':
        return []
    return [('stop',name) for name in (ONE,*JOBS)]+[('start','biegamy-m3-off.service')]


def tick(state):
    failed = False
    for action,name in commands(state):
        try:
            if action == 'start' and name == ONE:
                # Never automatically retry a failed or crashed instance.
                result = subprocess.run(['systemctl','show','-p','ActiveState','--value',name],
                                        capture_output=True,text=True,timeout=4,check=True)
                if result.stdout.strip() in {'active','activating','deactivating'}:
                    continue
                if result.stdout.strip() != 'inactive':
                    failed = True
                    continue
            subprocess.run(['systemctl','--no-block',action,name],check=True,timeout=4)
        except (OSError,subprocess.SubprocessError):
            failed = True
    return int(failed)


def live():
    return read_mode(ledger=Path('/var/lib/biegamy-m3-calendar'))


def main(args):
    if args == ['tick']:
        state = live()
        print(state,flush=True)
        return tick(state)
    if args == ['allow-stop']:
        return int(live() in ('OPEN','PREP'))
    if args == ['status']:
        print(live())
        return 0
    if args in (['allow-one'],['allow-job']):
        return int(live() != 'OPEN')
    if len(args)==3 and args[0]=='preview':
        print(read_mode(Path(args[1]),timestamp(args[2])))
        return 0
    return 2


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
