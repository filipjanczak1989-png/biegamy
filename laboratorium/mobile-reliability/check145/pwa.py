"""Use the 1.4.4 PWA test harness in the lab only. Two releases instead of three."""
import subprocess as sp,json,sys
from pathlib import Path
src='e770292384c13fb8a69a72b2d4702ec649bf8480'
a,b=sys.argv[1:]
def git(*args):
    return sp.check_output(['git',*args],text=True).strip()
for sha in [a,b]:
    assert git('rev-parse',sha+'^{commit}')==sha
    print('BUILD',sha,json.loads(git('show',sha+':one/alpha/mobile/wydanie.json'))['version'],flush=True)
script=git('show',src+':one/alpha/mobile/proba-wydan.py')
def change(old,new):
    global script
    assert script.count(old)==1,old
    script=script.replace(old,new)
change('len(numery) == 3 and len(set(numery)) == 3','len(numery) == 2 and len(set(numery)) == 2')
change('A, B, C = numery','A, B = numery')
change("('C', C, False), ('B po powrocie', B, True)","('A po powrocie', A, True)")
exec(compile(script,'rc-pwa-lab','exec'),{'__file__':__file__,'__name__':'__main__'})
