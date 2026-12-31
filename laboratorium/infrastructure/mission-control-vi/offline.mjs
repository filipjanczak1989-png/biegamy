import net from 'node:net'
import assert from 'node:assert/strict'
// Extra guard for TCP clients in this test process. No external provider configured.
const connect=net.Socket.prototype.connect
net.Socket.prototype.connect=function(...args){
 const opts=Array.isArray(args[0])?args[0][0]:args[0]
 assert.ok(['127.0.0.1','::1'].includes(opts?.host??args[1]),'external connection forbidden')
 return connect.apply(this,args)
}
