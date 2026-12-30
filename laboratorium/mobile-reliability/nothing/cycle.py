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
change('def profil(imie):','def profil(imie, suffix=""):')
change("('profil-' + imie)", "('profil-' + imie + suffix)")
change('timedelta(days=1)','timedelta(days=40-nr)')
change('dodaj(p, 1, 24010 + i)',"""for nr in range(1,37):
                dodaj(p, nr, 24000 + 2*nr + i)""")
change("spodziewane = {'Filip': [24010], 'Kasia': [24011]}", """spodziewane = {p.imie:[24000+2*nr+i for nr in range(1,37)] for i,p in enumerate(osoby)}
        for p in osoby: assert jazdy(p)==spodziewane[p.imie]""")
change('dwa profile, dwa wpisy','dwa profile, po 36 dni')
change("24010 + 10 * (len(spodziewane[p.imie])) + i","24002 + 2 * len(spodziewane[p.imie]) + i")
change("        assert not bledy,", """        for i,name in enumerate(['Filip','Kasia']):
            fresh=profil(name,'-new')
            fresh.goto(ADRES)
            wejdz(fresh)
            assert numer(fresh)==A
            before=jazdy(fresh)
            assert before==spodziewane[name]
            dodaj(fresh,1,24002+i)
            after=jazdy(fresh)
            print('NEW PROFILE', name, 'expected',spodziewane[name], 'before retry',before, 'after retry',after)
            assert before==after
            fresh.context.close()
        assert not bledy,""")
exec(compile(script,'cycle','exec'),{'__file__':__file__,'__name__':'__main__'})
