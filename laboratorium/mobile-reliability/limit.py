# Process-local file quota. Does not exhaust the host disk.
import resource,signal,subprocess,sys,pathlib
def quota():
    signal.signal(signal.SIGXFSZ,signal.SIG_IGN)
    resource.setrlimit(resource.RLIMIT_FSIZE,(8192,8192))
r=subprocess.run(['java','-XX:-UsePerfData','-Xmx96m','-cp',sys.argv[1],'CrashKt',sys.argv[2],'500'],capture_output=True,preexec_fn=quota)
p=next((pathlib.Path(sys.argv[2])/'runs').glob('*.zapis'))
assert p.stat().st_size==8192 and r.returncode not in (0,71),r.stderr[:200]
print('Limit pliku 8192 B, brak sukcesu, kod',r.returncode,'prefiks',p.read_bytes().count(b'\n'))
