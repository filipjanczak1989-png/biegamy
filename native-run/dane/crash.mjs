import {open,interrupt,run} from './host.mjs'
import {tmpdir} from 'node:os'
import {dirname,basename} from 'node:path'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [path,point]=process.argv.slice(3)
assert.equal(dirname(dirname(path)),tmpdir())
assert.match(basename(dirname(path)),/^nr02-\w+$/)
writeFileSync(path,'',{flag:'wx'})
const host=open(path)
const stop=()=>process.exit(73)
if(point==='beforeCommit')host.send(run(0),host.a,interrupt(host.p,stop))
else if(point==='afterCommit'){host.send(run(0));stop()}
