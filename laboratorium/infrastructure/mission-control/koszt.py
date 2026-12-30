"""Plan miesięczny. Tylko lokalne obliczenia bez fakturowania."""
import argparse,csv,sys,math
from datetime import date
bench={1:(5.1,432),2:(5.1,432),10:(5.1,432),50:(10.5,432),100:(18.4,1032),1000:(184,10320)}
rc={'II':(33,36945),'dluga':(30,170623),'krotka':(31,172300)}
p=argparse.ArgumentParser()
p.add_argument('--wariant',choices=rc,default='dluga')
p.add_argument('--do',dest='until',type=date.fromisoformat)
p.add_argument('--od',dest='start',type=date.fromisoformat,default=date.today())
for k,v in dict(sesje=1,czytnik=36,odczytUSD=.00021,znaki=2.2,wyjscie=60,wejUSD=.10,wyjUSD=.50,
                kredytUSD=0,kurs=4,daneMiB=20,ruchMiB=10,logKiB=100,kopie=28,
                rdzenUSD=0,ramGiBUSD=0,dyskGiBUSD=0,backupGiBUSD=0,egressGiBUSD=0,logGiBUSD=0).items():
    p.add_argument('--'+k,type=float,default=v)
a=p.parse_args()
if any(isinstance(v,float) and (not math.isfinite(v) or v<0) for v in vars(a).values()) or not a.znaki or not a.kurs or a.kopie%1:
    p.error('sprawdź zakresy')
if a.kredytUSD and not a.until:p.error('potrzebna data wygaśnięcia, pierwszy dzień bez kredytu')
days=max(0,min(30,(a.until-a.start).days)) if a.until else 0
w=csv.writer(sys.stdout,lineterminator='\n')
w.writerow('osoby CPU_rdzenie RAM_MiB dysk_GiB kopie_poza_GiB transfer_GiB log_MiB chat_N czytnik_N tokeny_in_chat tokeny_out_chat chat_USD czytnik_USD infra_USD bez_promocji_USD teraz_USD teraz_PLN bez_promocji_PLN'.split())
for n,(cpu,ram) in bench.items():
    calls,chars=rc[a.wariant]
    sessions=30*n*a.sesje
    t_in=chars*sessions/a.znaki
    t_out=a.wyjscie*calls*sessions
    main=(a.wejUSD*t_in+a.wyjUSD*t_out)/1e6
    reader=a.czytnik*sessions*a.odczytUSD
    ai=main+reader
    logs=n*30*a.logKiB/1024
    data=(10+n*a.daneMiB)/1024
    disk=2+3*data+logs/1024
    backup=data*a.kopie
    transfer=n*30*a.ruchMiB/1024+120*data
    infra=cpu/100*a.rdzenUSD+ram/1024*a.ramGiBUSD+disk*a.dyskGiBUSD+backup*a.backupGiBUSD+transfer*a.egressGiBUSD+logs/1024*a.logGiBUSD
    now=infra+ai-min(a.kredytUSD,ai*days/30)
    w.writerow([n,round(cpu/100,4),ram]+[round(x,5) for x in (disk,backup,transfer,logs,calls*sessions,a.czytnik*sessions,t_in,t_out,main,reader,infra,infra+ai,now,now*a.kurs,(infra+ai)*a.kurs)])
