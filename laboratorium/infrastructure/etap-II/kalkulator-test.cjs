const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const text=fs.readFileSync('kalkulator.html','utf8'),nodes={f:{checkValidity:()=>true},a:{},q:{}}
for(const [,id,attrs] of text.matchAll(/<input id="(.)"([^>]+)>/g)){
 const value=attrs.match(/value="([.\d]+)"/)?.[1]||''
 nodes[id]={value,valueAsNumber:Number(value)}
}
const ctx={document:{getElementById:id=>nodes[id]}}
vm.runInNewContext(text.split('<script>')[1].split('</script>')[0],ctx)
assert.match(nodes.a.textContent,/2976.*17856/)
assert.match(nodes.a.textContent,/28.044 USD/)
assert.match(nodes.q.textContent,/900 → 226.*26.96 MB/)
nodes.h.valueAsNumber=0;nodes.t.valueAsNumber=60;ctx.policz()
assert.doesNotMatch(nodes.a.textContent,/ponad próg/)
assert.match(nodes.q.textContent,/270 → 226.*1.76 MB/)
console.log('PASS kalkulator')
