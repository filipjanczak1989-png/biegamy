import json,tempfile,pathlib,subprocess
from logi import group,load,summarize
tag='TAJNE-FIKCYJNE'
rows=[dict(metadata=[dict(request=[dict(method='GET',path='/rest/v1/peer_messages?name='+tag)],response=[dict(status_code=200)])],event_message=tag),dict(path='/storage/v1/object/'+tag,status=403),dict(path='/rest/v1/'+tag),dict(path='/rest/v1/rpc/akcja_licznik')]
assert group(rows[0])==('rest/peer_messages','GET','2xx')
assert tag not in str(summarize(rows))
assert group(rows[3])[0]=='rest/akcja_licznik'
with tempfile.TemporaryDirectory() as d:
 for ext,body,n in [('json',json.dumps(rows),4),('jsonl','\n'.join(map(json.dumps,rows)),4),('csv','path,status\n/rest/v1/'+tag+',401',1)]:
    p=pathlib.Path(d)/('sample.'+ext)
    p.write_text(body)
    assert sum(count for key,(count,size) in summarize(load(str(p))))==n
    result=subprocess.check_output(['python3','logi.py','gateway',str(p)]).decode()
    assert tag not in result
print('PASS JSON/JSONL/CSV i filtrowanie identyfikatorów')
