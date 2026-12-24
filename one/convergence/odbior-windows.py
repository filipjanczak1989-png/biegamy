"""Uruchom z repozytorium. Katalog wyników musi być nowy. Nie przepina istniejących gałęzi."""
import os, platform, re, subprocess, sys
from pathlib import Path

kontrola = sys.argv[3:] == ['--kontrola-linux'] and sys.platform == 'linux'
if (os.name != 'nt' and not kontrola) or len(sys.argv) != (4 if kontrola else 3) or not re.fullmatch('[a-f0-9]{40}', sys.argv[1]):
    sys.exit('Windows: py -3 odbior-windows.py PEŁNY_SHA NOWY_KATALOG')
# Sprawdzenie przed utworzeniem katalogu, worktree i jakiegokolwiek procesu.
if os.name == 'nt':
    import ctypes, shutil
    kernel = ctypes.WinDLL('kernel32', use_last_error=True)
    kernel.CreateMutexW.restype = ctypes.c_void_p
    kernel.CreateMutexW.argtypes = [ctypes.c_void_p, ctypes.c_int, ctypes.c_wchar_p]
    blokada = kernel.CreateMutexW(None, False, r'Local\BiegaMy-Odbior-Windows')
    if not blokada or ctypes.get_last_error() == 183:
        sys.exit('Odbiór Windows jest zajęty lub blokada jest niedostępna.')
    for program in ('git', 'node', 'npm.cmd'):
        if not shutil.which(program):
            sys.exit('Brak wymaganego programu: ' + program)
    try:
        from playwright.sync_api import sync_playwright, expect
    except ImportError:
        sys.exit('Brak Playwright dla tego Pythona. Zatrzymano odbiór przed startem Node.')
    if os.getenv('BM_CHROMIUM') and not Path(os.environ['BM_CHROMIUM']).is_file():
        sys.exit('Nie znaleziono przeglądarki BM_CHROMIUM.')
sha = sys.argv[1]
out = Path(sys.argv[2]).resolve()
out.mkdir(parents=True, exist_ok=False)
repo = Path.cwd()
kod = out / 'kod'
env = dict(os.environ, PYTHONUTF8='1', BM_ZRZUTY=str(out), NO_PROXY='localhost,127.0.0.1', BM_PROBA_LOKALNA='1')
env.pop('PYTHONOPTIMIZE', None)
with (out/'odbior.log').open('w', encoding='utf-8') as log:
    def zapisz(t):
        print(t, file=log, flush=True)
        print(t, flush=True)
    def wykonaj(*cmd, cwd=kod):
        zapisz(' '.join(map(str, cmd)))
        p = subprocess.run(cmd, cwd=cwd, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=360, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
        t = p.stdout.decode('utf-8', 'replace').replace(chr(13), '').strip()
        zapisz(t)
        p.check_returncode()
        return t
    zapisz(platform.platform()+' '+sha)
    if wykonaj('node','-v',cwd=repo) != 'v24.12.0':
        sys.exit('Wymagany Node.js 24.12.0')
    wykonaj('git','worktree','add','--detach',str(kod),sha,cwd=repo)
    def sprawdz():
        if wykonaj('git','rev-parse','HEAD') != sha or wykonaj('git','status','--porcelain'):
            sys.exit('Nieprawidłowa kopia')
    sprawdz()
    wykonaj('node','one/instaluj.mjs')
    pliki = ['real-iii','genesis-usuwanie','convergence-migracja','genesis-jednostkowe']
    tap = wykonaj('node','--test','--test-concurrency=1','--test-reporter=tap',*['one/'+n+'.test.mjs' for n in pliki])
    for pole in ['fail','skipped','todo','cancelled']:
        if not re.search('^# '+pole+' 0$',tap,re.M):
            sys.exit('Brak pełnego wyniku '+pole)
    fit = wykonaj(sys.executable,'-B','-u','one/convergence/proba-fit.py')
    if 'bieg GPX bez planu na liście' not in fit:
        sys.exit('Brak potwierdzenia RA3-WIN-01')
    if (kod/'one/convergence/proba-tygodnia.py').exists():
        wykonaj(sys.executable,'-B','-u','one/convergence/proba-tygodnia.py')
    sprawdz()
    zapisz('Kontrola Linux, bez potwierdzenia Windows' if kontrola else 'PASS Windows RA3-WIN-01 '+sha)
