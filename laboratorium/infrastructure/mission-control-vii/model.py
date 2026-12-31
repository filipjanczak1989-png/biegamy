"""Mission Control VII. Scenario inputs, not an SLA. Python 3, no network."""
from math import ceil
import csv
import sys
ACTIVE = [.50,.55,.72,.88,.92,.78,.62,.68,.94,.87,.61,.45]
RATE = .0185
def bill(gb,a,b,free=True,rate=RATE):
    return (ceil(max(0,gb-10*free))*rate
            +ceil(max(0,a/1e6-free))*4.50+ceil(max(0,b/1e6-10*free))*.36)
def estimate(n):
    period = 720 if n<=10 else 360 if n<=100 else 120 if n<=1000 else 60
    delay = 15
    ready = 30 if n<=100 else 60 if n<=1000 else 120
    # MC IV, 60 months. Decimal GB for storage prices.
    active_months = sum(max(1,round(n*s)) for s in ACTIVE)*5
    media = active_months*(100*150*1024+12*1.5*2**20)/12/1e9
    db = (4+n*(5*.0624296875+200*4/1024))*2**20/1e9
    copies = 28+2880//period
    backup = copies*db+1.1*media
    # One independent replica of restrictions. Two records per change, two writes per record.
    events = 2*n*30
    ledger = events*2*2048*400/30/1e9
    a = 43200/period*(ceil(db/.064)+8)+ceil(n*112/12)+60
    b = copies*(ceil(db/.064)+8)+ceil(media/.064)+60
    la,lb = events*4+8640,events*4+8640
    base = bill(backup,a,b)
    total = bill(backup+ledger,a+la,b+lb)
    def minutes(gb,mbps):
        return ceil(ready+1.3*(gb*8000/mbps+gb*1000/40)/60)
    return [n,period,period+delay,minutes(db+ledger,50),minutes(db+ledger+media,50),
            minutes(db+ledger+media,10),round(db,4),round(media,4),round(backup,4),round(ledger,5),
            int(a+la),int(b+lb),round(base,4),round(total-base,4),round(total,4),
            round(bill(backup+ledger,a+la,b+lb,rate=.015),4),
            round(bill(backup+ledger,a+la,b+lb,False),4),round(2*total,4)]
if __name__=='__main__':
    out=csv.writer(sys.stdout)
    out.writerow('users interval_min rpo_min core_min full_min slow_min db_GB media_GB backup_GB ledger_GB A B backup_USD ledger_delta_USD total_USD legacy_USD no_free_USD two_independent_allowances_USD'.split())
    for n in (2,10,20,50,100,500,1000,2000,5000):
        out.writerow(estimate(n))
