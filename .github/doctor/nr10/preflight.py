"""Read-only nomination and coverage controls. Never propose a SHA to GitHub."""
from pathlib import Path
import sys,json,copy
A=Path(__file__).resolve().parent
sys.path.insert(0,str(A.parent/'nr9'))
from collect import qualify,proof,git,BASE,MASTER
def selftest():
    assert __debug__ and git('rev-parse','HEAD')==BASE
    fake='1'*40
    row=dict(sha=fake,wersja='1.4.7',galaz='wydanie/one-1.4.7',stan='kandydat',integrator='Klaudiusz I',sekwencja=24)
    test=[dict(kandydat=fake,wydania=[row]),fake,fake,dict(version='1.4.7',approved=True,sequence=24)]
    assert qualify(*test)==row
    print('Synthetic metadata control accepted')
    for i,k,v in [(0,'kandydat',BASE),(1,None,fake[:8]),(2,None,BASE),(3,'approved',False),(3,'sequence',23),(3,'version','1.4.6')]:
        case=copy.deepcopy(test)
        if k:case[i][k]=v
        else:case[i]=v
        try:qualify(*case)
        except (ValueError,AssertionError):print('Rejected',k or i,v)
        else:raise AssertionError(case)
    refs=git('ls-remote','--heads','origin',MASTER,'refs/heads/wydanie/one-1.4.6','refs/heads/wydanie/one-1.4.7')
    print(refs)
    try:proof('after',BASE)
    except AssertionError:print('1.4.6 rejected as AFTER 1.4.7')
    else:raise AssertionError('stale SHA accepted')
if __name__=='__main__':selftest()
