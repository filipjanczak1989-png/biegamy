"""Model jednego procesu. Wszystkie kwoty w całkowitych mikroUSD. Bez transportu."""
import sqlite3, secrets, json

class Gate:
    def __init__(self, path, total=0, personal=0):
        self.db=sqlite3.connect(path)
        self.total,self.personal=total,personal
        self.channels={}
        self.db.executescript("""
        CREATE TABLE IF NOT EXISTS consent(org,user,rev,ok,PRIMARY KEY(org,user));
        CREATE TABLE IF NOT EXISTS tomb(k PRIMARY KEY);
        CREATE TABLE IF NOT EXISTS calls(k,leg,org,user,nonce UNIQUE,expires,state,cost,discard DEFAULT 0,PRIMARY KEY(k,leg));
        UPDATE calls SET state='stop',cost=0 WHERE state='wait';
        UPDATE calls SET discard=1 WHERE state='intent';
        """)
    def write(self,sql,*args):
        return self.db.execute(sql,args)
    def cancel_where(self,condition,*args):
        self.write("""UPDATE calls SET discard=1,
          cost=CASE WHEN state='wait' THEN 0 ELSE cost END,
          state=CASE WHEN state='wait' THEN 'stop' ELSE state END WHERE """+condition,*args)
    def consent(self,org,user,rev,ok):
        with self.db:
            self.write("BEGIN IMMEDIATE")
            if self.write("""INSERT INTO consent VALUES(?,?,?,?) ON CONFLICT(org,user)
             DO UPDATE SET rev=excluded.rev,ok=excluded.ok WHERE rev<excluded.rev""",org,user,rev,ok).rowcount:
                self.cancel_where("org=? AND user=?",org,user)
    def connect(self,org,user,session):
        tab=secrets.token_hex(16)
        self.channels[tab]=(org,user,session)
        return tab
    def allowed(self,t):
        o,u,s,b,turn,v=t
        return (self.channels.get(b)==(o,u,s) and
                self.write("SELECT 1 FROM consent WHERE org=? AND user=? AND rev=? AND ok=1",o,u,v).fetchone()
                and not self.write("SELECT 1 FROM tomb WHERE k=?",json.dumps(t)).fetchone())
    def stop(self,t):
        with self.db:
            self.write("INSERT OR IGNORE INTO tomb VALUES(?)",json.dumps(t))
            self.cancel_where("k=?",json.dumps(t))
    def lost(self,b):
        self.channels.pop(b,None)
        with self.db:
            self.cancel_where("json_extract(k,'$[3]')=?",b)
    def off(self):
        self.total=0
        with self.db:
            self.cancel_where("1")
    def expire(self,now):
        with self.db:
            self.cancel_where("state='wait' AND expires<=?",now)
    def used(self,user=None):
        return self.write("SELECT coalesce(sum(cost),0) FROM calls WHERE ? IS NULL OR user=?",user,user).fetchone()[0]
    def prepare(self,t,leg,cap,now):
        if leg not in ('reader','chat') or type(cap)!=int or cap<=0: return
        self.expire(now)
        with self.db:
            self.write("BEGIN IMMEDIATE")
            if not self.allowed(t) or self.used()+cap>self.total or self.used(t[1])+cap>self.personal:return
            nonce=secrets.token_hex(16)
            if self.write("""INSERT OR IGNORE INTO calls(k,leg,org,user,nonce,expires,state,cost)
              VALUES(?,?,?,?,?,?,'wait',?)""",json.dumps(t),leg,*t[:2],nonce,now+2,cap).rowcount:
                return nonce
    def ack(self,channel,t,leg,nonce,now):
        self.expire(now)
        with self.db:
            self.write("BEGIN IMMEDIATE")
            if channel!=t[3] or not self.allowed(t) or not self.total:return False
            return bool(self.write("""UPDATE calls SET state='intent'
              WHERE k=? AND leg=? AND nonce=? AND state='wait' AND expires>? AND discard=0""",
              json.dumps(t),leg,nonce,now).rowcount)
    def receipt(self,nonce,actual):
        if type(actual)!=int or actual<0:raise ValueError()
        with self.db:
            self.write("BEGIN IMMEDIATE")
            row=self.write("SELECT cost,discard FROM calls WHERE nonce=? AND state='intent'",nonce).fetchone()
            if not row:return False
            self.write("UPDATE calls SET state='paid',cost=? WHERE nonce=?",actual,nonce)
            if actual>row[0]:
                self.total=0
                self.cancel_where("1")
                return False
            return not row[1]
