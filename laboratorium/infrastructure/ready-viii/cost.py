"""Scenario assumptions, USD. Month 1, total through month 12 and month 60."""
import csv,math,sys
def month(n,t,mode):
 # Data and photos from MC IV, 100% active. No automatic free/credit renewal.
 db=(4+n*(t*.0624296875/12+min(t*10,200)*4/1024))*2**20/1e9
 media=n*t*(100*150*1024+12*1.5*2**20)/12/1e9
 traffic=n*.3+db*30+media/t
 cpu=0 if n==2 else 6 if n<=50 else 12 if n<=100 else 32 if n<=500 else 64 if n<=1000 else 240
 mon=0 if n<=50 else 3 if n<=500 else 8 if n<=1000 else 25
 # Existing disks for two, otherwise marginal capacity billed separately.
 disk=0 if n==2 else .08*2*db
 fitphoto=0 if n==2 else .08*media
 copies=28*db+1.1*media+.003277*n
 backup=0 if n==2 else .025*copies
 network=0 if n==2 else .09*max(0,traffic-100)
 service=0 if mode=='off' else .01*n
 local=0 if mode!='local' else .08*n
 voice=0 if mode!='external' else n*23*30*150*15/1e6
 model=0 if mode!='external' else n*30*(68021*.10+23*60*.50)/1e6
 reader=0 if mode!='external' else n*30*23*(1300*.1+64*.5)/1e6
 return [cpu,disk,fitphoto,backup,network,mon,service,local,voice,model,reader]
if __name__=='__main__':
 w=csv.writer(sys.stdout)
 w.writerow('users mode months one disk photos_fit copies transfer monitor assistant local_compute voice model reader total total_no_reader total_no_voice_reader'.split())
 for n in (2,10,50,100,500,1000,5000):
  for mode in ('off','local','external'):
   v=[0]*11
   for t in range(1,61):
    v=[a+b for a,b in zip(v,month(n,t,mode))]
    if t in [1,12,60]:
     w.writerow([n,mode,t]+[round(a,5) for a in v+[sum(v),sum(v)-v[-1],sum(v)-v[-1]-v[-3]]])
