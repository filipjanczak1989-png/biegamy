// Node 24, @babel/parser 7.28.5. Czyta pliki lokalne. Nie wykonuje kodu produktu.
const fs=require('node:fs'),path=require('node:path'),{parse}=require('@babel/parser')
const root=path.resolve(process.argv[2]),rows=[],cron=[],sql=[]
const list=fs.readdirSync(root,{recursive:true}).sort()
const name=n=>n?.name||n?.value||n?.property?.name||''
let files=0,scripts=0
for(const f of list){
  if(/^supabase\/migrations\/.*\.sql$/.test(f)){
    const src=fs.readFileSync(path.join(root,f),'utf8').replace(/--[^\n]*/g,'')
    const line=m=>src.slice(0,m.index).split('\n').length
    for(const m of src.matchAll(/cron\.schedule\s*\(\s*'([^']+)'\s*,\s*'([^']+)'/gi)){
      const freq={'*/2 * * * *':720,'*/5 * * * *':288,'*/15 * * * *':96,'25 * * * *':24,'7 * * * *':24,'0,20,40 7 * * *':3,'0 18 * * 0':'1/tydz','0 4 1 * *':'1/mies'}
      cron.push([m[1],m[2],freq[m[2]]??'1/d',f,line(m)])
    }
    for(const m of src.matchAll(/\braise\s+(notice|info|log|debug|warning)\b/gi)) sql.push([f,line(m),m[1]])
  }
  if(!/^(?:[^/.]+\.(?:html|m?js)|(?:js|supabase\/functions)\/.+\.(?:m?js|ts))$/.test(f))continue
  const src=fs.readFileSync(path.join(root,f),'utf8')
  files++
  const parts=f.endsWith('.html')?[...src.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)].filter(m=>m[2].trim()&&!/json|importmap|text\/template/i.test(m[1])).map(m=>[m[2],src.slice(0,m.index+m[0].indexOf('>')+1).split('\n').length]):[[src,1]]
  for(const [code,startLine] of parts){
    scripts++
    let tree
    try {tree=parse(code,{sourceType:'unambiguous',startLine,allowReturnOutsideFunction:true,plugins:['typescript']})}
    catch(e){throw Error(f+' '+e.message)}
    function visit(n,fn='',chain=[]){
      if(!n?.type)return
      if(/Function|Method/.test(n.type))fn=name(n.id)||name(n.key)||fn
      if(n.type==='VariableDeclarator'&&/Function/.test(n.init?.type))fn=name(n.id)||fn
      if(['CallExpression','OptionalCallExpression'].includes(n.type)){
        const c=n.callee,m=name(c),a=n.arguments[0],str=a?.type==='StringLiteral'?a.value:'',base=name(c.object)
        const out=(type,target='',detail='')=>rows.push([f,n.loc.start.line,fn||'-',type,target,detail])
        if(m==='setInterval'||m==='setTimeout')out(m,name(n.arguments[1])||'wyrażenie',name(a))
        if(['log','info','debug','warn','error','trace'].includes(m)&&base==='console')out('console',m)
        if(m==='select'){
          if(!a&&!code.slice(n.start,n.end).includes('.from('))return
          const txt=code.slice(n.start,n.end)
          const tab=txt.match(/\.from\(\s*['"]([\w-]+)['"]/i)?.[1]||'dynamiczne'
          const kind=/head\s*:\s*true/.test(txt)?'HEAD':str.trim()==='*'||!a?'wszystkie pola':'wybór'
          const next=chain.filter(x=>['limit','range','single','maybeSingle','eq','in','gte','lte','lt','gt','order'].includes(x))
          out('select',tab,[kind,...next.reverse()].join(' '))
        }
        if(['rpc','invoke','channel','getUser','getSession','refreshSession','signInWithPassword','onAuthStateChange','createSignedUrl','createSignedUrls','download','upload','fetch','insert','update','upsert','delete'].includes(m)){
          if(['delete','update','insert','upsert'].includes(m)&&!code.slice(n.start,c.end).includes('.from(')){}
          else out(m,/^[\w-]{1,60}$/.test(str)?str:'')
        }
        chain=chain.concat(m)
      }
      for(const [key,x] of Object.entries(n)){
        if(['comments','loc','tokens','extra'].includes(key))continue
        if(Array.isArray(x))x.forEach(v=>visit(v,fn,[]))
        else if(x?.type)visit(x,fn,['object','callee'].includes(key)?chain:[])
      }
    }
    visit(tree.program)
  }
}
function write(file,header,items){
  const cell=x=>String(x || "∅").replace(/[\r\n\t]/g,' ').replace(/^[=+@-]/,"'$&")
  fs.writeFileSync(file,header+'\n'+items.map(r=>r.map(cell).join('\t')).join('\n')+'\n')
}
write('kod.tsv','plik\tlinia\tfunkcja_lub_kontekst\toperacja\tobiekt_lub_ms\tdetale',rows)
write('cron.tsv','zadanie\tharmonogram_UTC\tna_dobe_lub_okres\tplik\tlinia',cron)
write('raise.tsv','plik\tlinia\tpoziom',sql)
console.log({files,scripts,sites:rows.length,cron:cron.length,raise:sql.length})
