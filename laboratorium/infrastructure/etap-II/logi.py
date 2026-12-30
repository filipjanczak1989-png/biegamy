"""Lokalny licznik próbek JSON/CSV z Logs. Bez połączeń i bez wyświetlania danych zdarzeń."""
import collections,csv,io,json,re,sys
from pathlib import Path
from urllib.parse import urlsplit
SOURCES=('gateway','postgres','auth','storage','postgrest','realtime','edge','console','other')
KNOWN=set('messages peer_messages friendships public_athletes notifications athletes training_logs trainings injuries plan_prosby daily_briefs client_errors recipes radio_top akcja_licznik akcja_moj_wklad akcja-licznik bieg-ukonczyli get-weather morning-brief-cron send-push intervals-sync intervals-status czeslaw czeslaw-glos generate-training-plan generate-athlete-report generate-coach-brief wpisy-zdjecia-sprzatanie akcja-wyprawa-slad'.split())
def obj(v):
    if isinstance(v,str) and v.lstrip().startswith(('[','{')):
        try: v=json.loads(v)
        except ValueError: return {}
    if isinstance(v,list): v=v[0] if v else {}
    return v if isinstance(v,dict) else {}
def group(e):
    meta=obj(e.get('metadata'))
    req=obj(meta.get('request')) or obj(e.get('request'))
    resp=obj(meta.get('response')) or obj(e.get('response'))
    url=req.get('path') or req.get('url') or e.get('path') or e.get('pathname') or ''
    try: parts=urlsplit(str(url)).path.strip('/').split('/')
    except ValueError: parts=[]
    route='inne'
    if len(parts)>=2 and parts[0] in ('rest','functions','auth','storage','realtime') and parts[1]=='v1':
        route=parts[0]
        if route in ('rest','functions'):
            key=parts[3] if len(parts)>3 and parts[2]=='rpc' else parts[2] if len(parts)>2 else ''
            route+='/'+(key if key in KNOWN else 'inne')
    code=str(resp.get('status_code') or e.get('status_code') or e.get('status') or '')
    method=str(req.get('method') or e.get('method') or '')
    return (route,method if method in ('GET','HEAD','POST','OPTIONS','PATCH','DELETE','PUT') else '?',code[0]+'xx' if re.fullmatch('[1-5][0-9]{2}',code) else '?')
def summarize(rows):
    groups=collections.defaultdict(lambda:[0,0])
    for e in rows:
        if not isinstance(e,dict): raise ValueError()
        a=groups[group(e)]
        a[0]+=1
        a[1]+=len(json.dumps(e,ensure_ascii=False,separators=(',',':')).encode())
    return sorted(groups.items(),key=lambda x:-x[1][1])
def load(file):
    s=Path(file).read_text(encoding='utf-8-sig')
    if file.lower().endswith('.csv'):return csv.DictReader(io.StringIO(s))
    try: x=json.loads(s)
    except ValueError:return (json.loads(l) for l in s.splitlines() if l.strip())
    if isinstance(x,dict):return x.get('result',x.get('data',x.get('logs',[x])))
    return x
if __name__=='__main__':
    if len(sys.argv)!=3 or sys.argv[1] not in SOURCES:sys.exit('python3 logi.py ('+'|'.join(SOURCES)+') plik.json')
    try: stats=summarize(load(sys.argv[2]))
    except Exception:sys.exit('Nie odczytano próbki. Sprawdź format JSON, JSONL lub CSV.')
    print('źródło\tgrupa\tmetoda\tstatus\twpisy\tbajty_JSON_próbki')
    for key,nums in stats: print(sys.argv[1],*key,*nums,sep='\t')
