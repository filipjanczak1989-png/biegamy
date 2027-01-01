// Uruchomić przez node --test z ONE_147 i CLOUD_III.
import test from 'node:test'
import {readFileSync as read, writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
const src=process.env.CLOUD_III
if(execFileSync('git',['rev-parse','HEAD'],{cwd:src,encoding:'utf8'}).trim()!=='b540266503f90d1401e829004c503b137630f3b5')throw Error('Sprawdź wersję Cloud III')
const path=src+'/wieslaw-lab/pomocnik/'
const {obok,modelProbny}=await import(pathToFileURL(src+'/wieslaw-lab/obok/swiat.mjs'))
const {znakiOdpowiedzi}=await import(pathToFileURL(path+'glos.mjs'))
const old=name=>execFileSync('git',['show','b180a861:laboratorium/beautiful/rozmowa/'+name],{encoding:'utf8'})
const {refine}=await import('data:text/javascript;base64,'+Buffer.from(old('portrait.mjs')).toString('base64'))
test('One → Pomocnik → portret',async t=>{
 const model=modelProbny(),w=await obok(t,{model})
 const cards=[]
 for(const q of ['Co mam dziś w planie?','A jutro?']){
  const r=await w.pyta(q)
  cards.push({q,a:r.text,z:znakiOdpowiedzi(r)})
 }
 console.log(cards.map(c=>c.a),model.zadania.length)
 if(!cards[1].a.includes('8')||model.zadania.length||!cards[0].a.includes('6'))throw Error('Źródło odpowiedzi')
 const base=old('studio.html').split('<section class="panel"')[0].replace('PORTRAIT',refine(old('portrait.svg'))).replace(/<link[^>]*>/g,'').replace(/<button id="outside".*?<\/button>/,'').replace('zatrzymaj trening i rozmowę','przerwij demonstrację')
 const code=[old('persona.mjs'),old('expression.mjs'),read(path+'glos.mjs','utf8'),read(new URL('most.js',import.meta.url),'utf8')].join('\n').replaceAll('export ','')
 writeFileSync(new URL('Wieslaw.html',import.meta.url),base+'<section class="panel"><div class="reading"><small id="motionWhy"></small><h1>Wiesław</h1><p>Próba offline · Ania · odpowiedzi z One · odczyt symulowany bez dźwięku</p><p id="question"></p><p id="reply" aria-live="polite"></p><button id="play">Odtwórz turę</button></div></section></main><style>'+old('style.css')+' #play{padding:14px;background:#ff9238;color:#161616} #stop{position:sticky;top:0}</style><script>const cards='+JSON.stringify(cards).replaceAll('<','\\u003c')+';\n'+code+'</script>')
})
