"""USD per 30 days. Wiesław V, default dluga. Older cost model used for infrastructure only."""
import csv,json,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'mission-control-iv'))
from five import P,simulate

data=json.load(open(sys.argv[1]))
params=P|{'active':[1]*12}
if len(sys.argv)>2:
    params.update(json.load(open(sys.argv[2])))
assert params['active']==[1]*12
w=csv.writer(sys.stdout)
w.writerow('users variant minutes month cache reader calls chatUSD readerUSD aiUSD readerHighUSD computeUSD diskUSD backupUSD transferUSD infraUSD totalUSD perActiveUSD'.split())
for n in [2,10,100,500,1000]:
    for v in ['dluga','zwiezla','oszczedna']:
        for minutes,c in data['sesje'][v].items():
            for infra in simulate(n,params):
                if infra['month'] not in (1,12,60):continue
                for cache in [0,1]:
                    for reader in [0,1]:
                        calls=n*30*c['wywolan']
                        chat=c['usdZCachePrognoza' if cache else 'usdBezCache']*n*30
                        second=reader*calls*(1300*.1+64*.5)/1e6
                        combined=chat+second+infra['infraUSD']
                        w.writerow([n,v,minutes,infra['month'],cache,reader,calls]+[
                            round(x,7) for x in (chat,second,chat+second,reader*calls*.00021,
                            infra['computeUSD'],infra['storageUSD'],infra['vaultUSD'],infra['networkUSD'],
                            infra['infraUSD'],combined,combined/n)])
