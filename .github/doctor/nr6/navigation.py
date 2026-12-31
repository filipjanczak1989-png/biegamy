import json
from references import BASE,A
E=A/'evidence'
def navigation(sha,folder,back,archived=False):
    def records(path,s):
        rows=[json.loads(l) for l in path.read_text().splitlines()]
        assert len(rows)==7 and all(x['sha']==s for x in rows)
        return {(r['user'],r['title']):r['ok'] for r in rows}
    previous,current=records(E/'back145.log',BASE),records(back,sha)
    assert len(previous)==7 and previous.keys()==current.keys()
    result={}
    for user,titles in json.loads((A/'paths.json').read_text()).items():
        def read(root,s):
            d=json.loads((root/(user+'.json')).read_text())
            assert d['sha']==s and d['user']==user
            return d['paths']
        old=read(E/('new145' if user=='piotr' else 'nav145'),BASE)
        new=read(E/'new146' if archived and user=='piotr' else folder,sha)
        for t in titles:
            key=user,t
            a,b=old[t],new[t]
            ok=(previous[key] and current[key]) if key in previous else (
                a['status']==b['status']=='OPEN' and not a['errors'] and not b['errors']
                and a['page'][:1]==b['page'][:1] and a['actions']==b['actions'])
            result[user+' · '+t]='PASS' if ok else 'INCOMPLETE'
    assert len(result)==70
    return result
