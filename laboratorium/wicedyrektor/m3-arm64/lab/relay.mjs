import http from 'node:http'
import readline from 'node:readline'
for await(const line of readline.createInterface({input:process.stdin})){
 const {id,path,method,headers,body}=JSON.parse(line)
 const req=http.request({socketPath:'/run/one/one.sock',path,method,headers:{...headers,host:'one.test.ts.net','tailscale-user-login':'test'}},res=>{
 const chunks=[]
 res.on('data',x=>chunks.push(x))
 res.on('end',()=>console.log(JSON.stringify({id,status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks).toString('base64')})))
 })
 req.end(Buffer.from(body,'base64'))
}
// Koniec testu po zamknięciu Chromium. Nie czekaj na długie odpytywanie.
process.exit(0)
