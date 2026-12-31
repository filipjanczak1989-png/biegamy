// Node 24 bundled offline parser. No application module is executed.
const fs=require('node:fs'),path=require('node:path')
const acorn=require('internal/deps/acorn/acorn/dist/acorn')
const git=(...args)=>require('node:child_process').execFileSync('git',args,{encoding:'utf8'}).trim()
const hash=x=>require('node:crypto').createHash('sha256').update(x).digest('hex')
const tree=process.argv[2]
if(git('rev-parse','HEAD')!==tree||git('status','--porcelain'))throw Error('product SHA')
const files=git('ls-files','one').split('\n').filter(f=>/\.[cm]?js$/.test(f))
for(const f of files){
 const text=fs.readFileSync(f,'utf8'),entries=[]
 function add(type,name,n){
  entries.push([type,name,n.loc.start.line,hash(text.slice(n.start,n.end))])
 }
 function walk(n,par,scope){
  if(!n||!n.type)return
  if(n.type==='CallExpression'){
   const k=n.callee.name||n.callee.property?.name
   const label=n.arguments[k==='przycisk'?1:0]
   if(['przycisk','api','sekcja','pokazModul','otworz'].includes(k)&&typeof label?.value==='string')add(k,label.value,n)
  }
  if(n.type==='ExportNamedDeclaration')for(const s of n.specifiers)add('export',s.exported.name,s)
  if(/^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type)){
   const id=n.id?.name||par?.id?.name||par?.key?.name||par?.left?.property?.name
   if(id){
    scope=scope?scope+'.'+id:id
    add('fn',scope,n)
   }else add("anon",scope||"module",n)
  }
  for(const node of Object.values(n)){
   if(Array.isArray(node))for(const v of node)walk(v,n,scope)
   else if(node&&typeof node==='object'&&node.type)walk(node,n,scope)
  }
 }
 try{
  walk(acorn.parse(text,{ecmaVersion:'latest',sourceType:f.endsWith('.cjs')?'script':'module',locations:true,allowHashBang:true}),null,'')
  console.log(JSON.stringify({f,hash:hash(text),entries}))
 }catch(e){console.log(JSON.stringify({f,error:e.message}))}
}
