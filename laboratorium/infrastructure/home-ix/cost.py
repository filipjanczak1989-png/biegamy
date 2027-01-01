"""MC IX. USD netto, bez cache. Ceny i założenia w KOSZTY.md."""
import csv, sys
from argparse import ArgumentParser
p=ArgumentParser()
p.add_argument('--ai-share',type=float,default=1,help='odsetek sesji z modelem od 0 do 1')
p.add_argument('--hour',type=float,default=0,help='USD za godzinę operatora')
p.add_argument('--reader',action='store_true')
p.add_argument('--sessions',type=float,default=30)
p.add_argument('--photo-mib',type=float,default=1.5)
a=p.parse_args()
assert 0<=a.ai_share<=1 and min(a.sessions,a.hour,a.photo_mib)>=0
w=csv.writer(sys.stdout)
w.writerow('users months serverUSD baseGiB photosGiB gpsGiB fitGiB logsGiB quotaGiB backupGiB backupUSD outGiB transferUSD monitorUSD hours updatesUSD oneUSD modelUSD readerUSD withAI_USD'.split())
for n,price,quota,out,hours in [(2,12,50,2000,1),(100,24,80,4000,2),(500,48,160,5000,4),(1000,96,320,6000,6),(5000,384,1280,24000,16)]:
    cumulative=0
    for m in range(1,13):
        db=.1+n*m*.4/1024
        photos=n*m*a.photo_mib/1024
        gps=n*m*10*.05/1024
        fit=n*m*10*.15/1024
        logs=1+n*.001
        media=photos+gps+fit
        assert 10+2*(db+media)+logs<quota
        backup=28*db+1.2*media
        cumulative+=5+max(0,backup-250)*.02
        transfer=n*.3+30*db+media/m
        assert transfer<out
        if m not in (1,12):continue
        one=m*(price+hours*a.hour)+cumulative
        sessions=n*m*a.sessions*a.ai_share
        ai=sessions*(68021*.10+23*60*.50)/1e6
        reader=sessions*23*(1300*.1+64*.5)/1e6 if a.reader else 0
        w.writerow([n,m]+[round(v,5) for v in (m*price,db,photos,gps,fit,logs,quota,backup,cumulative,transfer,0,0,m*hours,hours*a.hour*m,one,ai,reader,one+ai+reader)])
