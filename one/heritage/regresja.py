"""Odpowiednik one/regresja.mjs dla gałęzi Cloud Lab. Bez zmiany gałęzi integracji."""
import json
import os
from pathlib import Path
import resource
import subprocess as sp
import tempfile
import time
import psutil

root = Path(__file__).resolve().parents[2]
branch = 'codex/biegamy-cloud-lab'

def git(cwd, *args):
    return sp.check_output(['git', *args], cwd=cwd, text=True).strip()

def kontrola(cwd, sha):
    if git(cwd,'rev-parse','HEAD') != sha or git(cwd,'status','--porcelain'):
        raise RuntimeError('Sprawdź HEAD i zmiany w '+str(cwd))

if git(root,'branch','--show-current') != branch:
    raise RuntimeError('Pracuj na gałęzi Cloud Lab')
sha = git(root,'rev-parse','HEAD')
kontrola(root, sha)
tmp = Path(tempfile.gettempdir()).resolve()
if tmp.is_relative_to(root) or psutil.disk_usage(tmp).free < 700_000_000:
    raise RuntimeError('Potrzebny katalog tymczasowy poza repozytorium i 700 MB')
folder = Path(tempfile.mkdtemp(prefix='heritage-',dir=tmp))
print(sha, folder, flush=True)
cwd = folder/'kontrola'
start = time.monotonic()
peak = 0
with (folder/'regresja.log').open('x') as log:
    def uruchom(*args, katalog=cwd):
        global peak
        print(*args, file=log, flush=True)
        with sp.Popen(args,cwd=katalog,stdout=log,stderr=sp.STDOUT) as p:
            while p.poll() is None:
                try:
                    proces = psutil.Process(p.pid)
                    rss = proces.memory_info().rss
                    for child in proces.children(recursive=True):
                        try:
                            rss += child.memory_info().rss
                        except psutil.NoSuchProcess:
                            pass
                    peak = max(peak,rss)
                except psutil.NoSuchProcess:
                    pass
                time.sleep(.2)
            if p.returncode:
                raise sp.CalledProcessError(p.returncode,args)
    try:
        uruchom('git','clone','--quiet','--shared','--no-checkout','--single-branch','--branch',branch,str(root),str(cwd),katalog=root)
        uruchom('git','switch','--quiet','--detach',sha)
        kontrola(cwd,sha)
        uruchom('node','--input-type=module','-e',
                "import {kopiujZaleznosci} from './one/kopiuj-zaleznosci.mjs';kopiujZaleznosci(process.argv[1],process.cwd())",str(root))
        uruchom('node','one/przygotuj.mjs')
        uruchom('node','one/odbior-restart.mjs')
        uruchom('node','--test','--test-concurrency=2','tests/*.test.js','one/*.test.mjs','one/world/test.mjs','one/next/test.mjs')
        kontrola(cwd,sha)
        kontrola(root,sha)
        print('OK',sha,file=log)
    finally:
        cpu = resource.getrusage(resource.RUSAGE_CHILDREN)
        raport = dict(sha=sha,sekundy=time.monotonic()-start,cpu_s=cpu.ru_utime+cpu.ru_stime,
                      szczyt_sumy_rss_MiB=peak/2**20,system=os.uname().sysname)
        (folder/'pomiar.json').write_text(json.dumps(raport,indent=2))
        print(raport)
