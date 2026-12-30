"""Offline demo. Caller supplies trusted profile, explicit approved facts and a clock in days."""
import sqlite3,json,re,unicodedata,tempfile,statistics
from pathlib import Path
def stems(s):
    s=unicodedata.normalize("NFKD",s.lower().replace("ł","l")).encode("ascii","ignore").decode()
    return sorted({w[:5] for w in re.findall('[a-z]{4,}',s) if w not in "jakie jaka ktory gdzie wczoraj kiedy dzisiaj mojego moja bardzo chyba pamietasz nazywa bedzie swoja lubie lubisz mialem chcialem kiedys najbardziej mnie jest tylko".split()})
class Index:
    def __init__(self,path):
        self.db=sqlite3.connect(path)
        self.db.execute("create table if not exists facts(owner text, slot text, body text, src text, expires int, primary key(owner,slot))")
    def put(self,user,slot,body,src,day,approved=False):
        if not approved or not body.strip() or not src or len(body)>140:return False
        with self.db:self.db.execute("insert or replace into facts values(?,?,?,?,?)",(user,slot,body,src,day+30))
        return True
    def drop(self,user,slot):
        with self.db:self.db.execute("delete from facts where owner=? and slot=?",(user,slot))
    def recall(self,user,q,day,allowed=True):
        if not allowed:return []
        words=set(stems(q))
        rows=self.db.execute("select slot,body,src from facts where owner=? and expires>? order by slot",(user,day))
        matches=[(len(words.intersection(stems(body))),slot,body,src) for slot,body,src in rows]
        return [dict(fakt=b,zrodlo=s) for score,k,b,s in sorted(matches,reverse=True)[:2] if score]
if __name__=='__main__':
    data=json.load(open('pairs.json'))
    with tempfile.TemporaryDirectory() as d:
        path=Path(d)/'lab.db'
        m=Index(path)
        for i,(f,q,key) in enumerate(data):
            assert m.put('A',str(i),f,'A'+str(i),0,True)
            m.put('B',str(i),f.replace(key,'OBCE'),'B'+str(i),0,True)
        m.db.close()
        m=Index(path)
        rows=[]
        for i,(f,q,key) in enumerate(data):
            recalls=m.recall('A',q,29)
            assert all(x['zrodlo'].startswith('A') for x in recalls)
            rows.append(dict(q=q,hit=any(key in x['fakt'] for x in recalls),context=recalls))
        print('hit',sum(r['hit'] for r in rows),'miss',[r['q'] for r in rows if not r['hit']],'extra',sum(len(r['context'])-r['hit'] for r in rows))
        assert not m.recall('A','Mój rower',30)
        assert not m.recall('A','Mój rower',1,False)
        assert not m.put('A','99','Mandarynki','test',1)
        assert not m.recall('A','Mandarynki',1)
        assert not m.recall('A','Gdzie jest mój parasol?',1)
        m.put('A','0','Mój rower nazywa się Meteor.','nowe',1,True)
        assert m.recall('A','rower',2)==[dict(fakt='Mój rower nazywa się Meteor.',zrodlo='nowe')]
        m.drop('A','0')
        assert not m.recall('A','rower',2) and m.recall('B','rower',2)
        m.db.close()
        json.dump(rows,open('retrieval.json','w'),ensure_ascii=False,indent=2)
