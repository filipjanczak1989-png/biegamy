"""Drugi odczyt stanu tego samego scenariusza, bez zmiany jego wersji historycznej."""
import tempfile,subprocess,re
from pathlib import Path
from assemble import S
def git(*a):return subprocess.check_output(['git',*a],text=True).strip()
def source(f):return git('show','72b24873f2f7586197be94e9df54e886839aca4e:laboratorium/mobile-reliability/'+f)
assert __debug__ and git('rev-parse','HEAD')==S and not git('status','--porcelain')
setup=re.sub('const today=.*',"const today='2026-01-03'",source('check145/sync.test.mjs').split('for(const [id,mode')[0])
case=source('v/outbound.mjs').replace('return {count:s.ile','return {sent:s.wyslano,check:s.doSprawdzenia.length,count:s.ile').replace('record(k,{hit,stale,before,after})',"""record(k,{hit,stale,before,after})
 assert.equal(before.sent,2)
 assert.equal(before.count,0)
 assert.equal(before.rows.length,0)
 assert.equal(after.count,2)
 assert.equal(after.sent,0)
 assert.equal(after.rows.length,2)
 assert.equal(new Set(after.rows.map(x=>x[0])).size,2)""")
with tempfile.TemporaryDirectory() as d:
 p=Path(d)/'laboratorium/mobile-reliability/v'
 p.mkdir(parents=True)
 (Path(d)/'one').symlink_to(Path.cwd()/'one')
 (p/'counter.mjs').write_text(setup+'\n'+case)
 print(S,flush=True)
 subprocess.run(['node','--no-warnings','--test-name-pattern=^phantom$','counter.mjs'],cwd=p,check=True)
