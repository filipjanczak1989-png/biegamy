"""Adapt frozen RC39 in scratch. No refill on the read side."""
import subprocess,sys,pathlib
app,lab=map(lambda p:pathlib.Path(p).resolve(),sys.argv[1:])
def git(*a):return subprocess.check_output(['git','-C',app,*a],text=True).strip()
assert git('rev-parse','HEAD')=='37a8c607edd7fa7e181346180ee07abf129f47ae'
lab.mkdir(mode=0o700)
for f in ['helpers','team','loop']:
 s=git('show','d22b940cba0f575e39f5580842fa62ce21ddaa62:laboratorium/wicedyrektor/rc39/'+f+'.mjs').replace('../../../one/',str(app)+'/one/')
 if f!='loop':
  (lab/(f+'.mjs')).write_text(s)
  continue
 s=s.replace("mkdtempSync(tmpdir()+'/rc39-')","process.argv[2]").replace('t.after(()=>rmSync(root,{recursive:true,force:true}))','')
 seed=s.split(' for(const [r,index]')[0]+" await x.s.stop()\n})"
 (lab/'seed.mjs').write_text(seed)
 start=s[:s.index(' await batch(async(i,cel,a,tr)=>')].replace('mkdirSync(dir)','').replace('if(people.length>2)seed(x.g)','').replace('teraz:start-2*day','teraz:start+23*day')
 verify=start+"""
 const out={runs:0,metres:0,badges:0,oldDenied:0,newAllowed:0,plans:0}
 await batch(async(i,cel,a,tr,next,login)=>{
   await check(i,a,out)
 """+s[s.index('   const q={cel,od:date}'):s.index('  console.log(JSON.stringify({...out')]+"""
 console.log(JSON.stringify({out,issues}))
 for(const v of Object.values(issues))assert.equal(v,0)
 const n=people.length
 assert.deepEqual(out,{runs:3*n,metres:23000*n+n*(n-1),badges:9*n,oldDenied:n*.4,newAllowed:n*.2,plans:n*.6})
})
"""
 (lab/'verify.mjs').write_text(verify)
