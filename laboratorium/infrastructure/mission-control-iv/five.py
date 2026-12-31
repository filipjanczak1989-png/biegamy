"""Scenariusz 60 miesięcy. Ceny zastępcze, progi modelowe, bez zapytań do usług."""
import csv,math,json,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'mission-control-iii'))
from cost import quote
P=dict(local=12,backup=20,transfer=100,cpu=.5,ram=1,computeUSD=6,localUSD=.08,
       backupUSD=.025,transferUSD=.09,fit=100,photo=12,archive=12,
       active=[.50,.55,.72,.88,.92,.78,.62,.68,.94,.87,.61,.45],
       peak=[1,1,1.3,1.6,2,1.3,1,1,2.2,1.7,1,1],
       serverPeakMiB=366.82,copyPeakMiB=43.23,waveCpu=5.63211,copyCpu=.9735,
       planMiB=.0624296875)
def simulate(n,p):
    history=[];cost=ai=use=0
    for m in range(1,61):
        month=(m-1)%12
        a=max(1,round(n*p['active'][month]))
        media=a*(p['fit']*150/1024+p['photo']*1.5)/12/1024
        history.append(media)
        hot=sum(history[-p['archive']:])
        cold=sum(history[:-p['archive']])
        db=(4+n*(m*p['planMiB']/12+min(m*10,200)*4/1024))/1024
        logs=a*30*100/1024**2
        local=hot+logs+2*db
        backup=28*db+hot*1.1+cold*2
        traffic=a*30*10/1024+30*db+media*1.1
        waves=math.ceil(a*p['peak'][month]/500)
        cpu=(waves*p['waveCpu']+p['copyCpu'])/30
        ram=(p['serverPeakMiB']+p['copyPeakMiB']+max(0,n-500)*.15)/1024
        demand=dict(cpu=cpu,ram=ram,local=local,backup=backup,transfer=traffic)
        over=','.join(k for k,v in demand.items() if v>p[k]) or '-'
        compute=math.ceil(max(0,cpu/p['cpu']-1,ram/p['ram']-1))*p['computeUSD']
        storage=max(0,local-p['local'])*p['localUSD']
        vault=max(0,backup-p['backup'])*p['backupUSD']
        network=max(0,traffic-p['transfer'])*p['transferUSD']
        infra=compute+storage+vault+network
        chat,reader=quote(a,15,int(m>12),'typowy',-1,90,1,1)[5:7]
        cost+=infra;ai+=chat+reader;use+=a
        yield dict(users=n,month=m,active=a,peakWaves=waves,**demand,db=db,logs=logs,hot=hot,cold=cold,
                   over=over,computeUSD=compute,storageUSD=storage,vaultUSD=vault,networkUSD=network,
                   infraUSD=infra,chatUSD=chat,readerUSD=reader,perActiveUSD=infra/a,
                   withAIperActiveUSD=(infra+chat+reader)/a,cumulativeUSD=cost,cumulativeAI=ai,
                   weightedUSD=cost/use,weightedWithAI=(cost+ai)/use)
if __name__=='__main__':
    if len(sys.argv)>1:P.update(json.load(open(sys.argv[1])))
    rows=[row for n in (2,20,100,500,1000,5000) for row in simulate(n,P)]
    w=csv.DictWriter(sys.stdout,fieldnames=rows[0])
    w.writeheader()
    for r in rows:w.writerow({k:round(v,6) if isinstance(v,float) else v for k,v in r.items()})
