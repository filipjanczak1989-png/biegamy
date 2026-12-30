"""Laboratoryjny regulator czasu i bezpiecznik RSS. Tylko własny proces potomny klienta."""
import os,sys,time,signal
pid=int(sys.argv[1])
cpu,ram=map(float,sys.argv[2:])
assert os.path.exists(f'/proc/{pid}') and int(open(f'/proc/{pid}/stat').read().split()[3])==os.getppid()
os.sched_setaffinity(pid,sorted(os.sched_getaffinity(pid))[:int(max(cpu,1))])
os.set_blocking(0,False)
print("ready",flush=True)
try:
    while True:
        try:
            if os.read(0,1)==b'':break
        except BlockingIOError:pass
        if int(open(f'/proc/{pid}/statm').read().split()[1])*os.sysconf('SC_PAGE_SIZE')>ram*2**30:
            os.kill(pid,signal.SIGKILL)
            sys.exit('RSS guard')
        if cpu<1:
            os.kill(pid,signal.SIGSTOP)
            time.sleep(.04*(1-cpu))
            os.kill(pid,signal.SIGCONT)
        time.sleep(.04*min(1,cpu))
finally:
    try:os.kill(pid,signal.SIGCONT)
    except ProcessLookupError:pass
