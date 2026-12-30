"""Parametry i koszty miesięczne przy stanie na końcu piątego roku. Offline."""
import csv,sys,json,math,argparse
from pathlib import Path
DEFAULT=dict(years=5,plans_runs_MiB=32731136/500/2**20,fit_per_year=100,fit_KiB=150,
 photos_per_year=12,photo_MiB=1.5,memory_items=200,item_KiB=4,
 daily_log_KiB=100,log_days=30,traffic_MiB_day=10,db_copies=28,db_uploads=120,media_versions=1.1,
 sessions_per_day=1,reader_calls=36,reader_USD=.00021,
 input_USD=0.1,output_USD=0.5,cache_read_USD=.01,cache_write_USD=.125,
 compute_USD=0,local_USD_GiB=0,offsite_USD_GiB=0,traffic_USD_GiB=0,log_USD_GiB=0,
 fx=4.1538,credit_USD=0,credit_days=0)
def model(n,p,usage=None):
    years=p['years']
    db=(10+n*(years*p['plans_runs_MiB']+p['memory_items']*p['item_KiB']/1024))/1024
    fit=n*years*p['fit_per_year']*p['fit_KiB']/2**20
    photos=n*years*p['photos_per_year']*p['photo_MiB']/1024
    logs=n*p['daily_log_KiB']*p['log_days']/2**20
    media=fit+photos
    local=2+3*db+media+logs
    off=db*p['db_copies']+media*p['media_versions']
    egress=n*p['traffic_MiB_day']*30/1024+db*p['db_uploads']+media/(years*12)
    def cost(i,o,r=0,w=0):
        return (i*p['input_USD']+o*p['output_USD']+r*p['cache_read_USD']+w*p['cache_write_USD'])/1e6
    scale=30*n*p['sessions_per_day']
    # Ta sama liczba żądań rozmowy w porównaniach. Pomiar Qwen ma inną treść.
    qwen=scale*30*cost(236.42+300,47.87)
    high=scale*30*cost(336+300,117)
    rc=scale*cost(170623/2.2,30*60)
    iv=scale*cost(154322/2.2,30*60)
    chat=rc
    reader=scale*p['reader_calls']*p['reader_USD']
    if usage is not None:
        def measured(name):
            u=usage[name]
            return scale*cost(*(u[x] for x in ('input_tokens','output_tokens','cache_read_input_tokens','cache_creation_input_tokens')))/u['sessions']
        chat,reader=measured('chat'),measured('reader')
    ai=chat+reader
    infra=p['compute_USD']
    storage=local*p['local_USD_GiB']+off*p['offsite_USD_GiB']
    logcost=n*p['daily_log_KiB']*30/2**20*p['log_USD_GiB']
    traffic=egress*p['traffic_USD_GiB']
    base=infra+storage+logcost+traffic
    credit=min(ai*p['credit_days']/30,p['credit_USD'])
    return {k:round(v,6) for k,v in dict(athletes=n,groups=math.ceil(n/50),
       db_GiB=db,FIT_GiB=fit,photos_GiB=photos,logs_GiB=logs,local_GiB=local,offsite_GiB=off,
       transfer_GiB=egress,qwen_USD=qwen,qwen_upper_USD=high,rc23_USD=rc,iv_est_USD=iv,
       chat_USD=chat,reader_USD=reader,AI_USD=ai,compute_USD=infra,storage_USD=storage,
       transfer_USD=traffic,logs_USD=logcost,AI_off_USD=base,with_credit_USD=base+ai-credit,
       full_USD=base+ai,full_PLN=(base+ai)*p['fx']).items()}
if __name__=='__main__':
    a=argparse.ArgumentParser()
    a.add_argument('--config',type=Path)
    a.add_argument('--usage',type=Path)
    a.add_argument('--defaults',action='store_true')
    args=a.parse_args()
    if args.defaults:print(json.dumps(DEFAULT,indent=2));sys.exit()
    p=DEFAULT.copy()
    if args.config:
        cfg=json.loads(args.config.read_text())
        if set(cfg)-set(p):a.error('nieznane pole')
        p.update(cfg)
    def valid(v):return type(v) in (int,float) and math.isfinite(v) and v>=0
    if not all(map(valid,p.values())) or p['years']<=0 or p['credit_days']>30 or p['fx']<=0:a.error('zakres')
    u=None
    if args.usage:
        u=json.loads(args.usage.read_text())
        for lane in ('chat','reader'):
            x=u[lane]
            if set(x)!={'sessions','input_tokens','output_tokens','cache_read_input_tokens','cache_creation_input_tokens'} or not x['sessions'] or not all(type(v)==int and v>=0 for v in x.values()):a.error('usage')
    rows=[model(n,p,u) for n in (2,10,100,500,1000,5000)]
    writer=csv.DictWriter(sys.stdout,fieldnames=rows[0],lineterminator='\n')
    writer.writeheader();writer.writerows(rows)
