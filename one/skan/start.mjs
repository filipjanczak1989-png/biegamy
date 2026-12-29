// Jednorazowe studio Director, wyłącznie profile syntetyczne. Bez zmian kanału operatora.
import {mkdtempSync,readFileSync,writeFileSync,rmSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
if(process.argv.length!==2)throw Error('Uruchom bez parametrów.')
if(!existsSync(new URL('./node_modules/tesseract.js/dist/worker.min.js',import.meta.url)))throw Error('Przygotuj pakiety w one/skan zgodnie z instrukcją.')
const root=fileURLToPath(new URL('../../',import.meta.url))
const sha=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim()
const lab=mkdtempSync(join(tmpdir(),'one-ocr-'))
process.on('exit',()=>rmSync(lab,{recursive:true,force:true}))
const opis=JSON.parse(readFileSync(new URL('../alpha/mobile/wydanie.json',import.meta.url)))
process.env.BM_ONE_ALPHA=join(lab,'opis.json')
writeFileSync(process.env.BM_ONE_ALPHA,JSON.stringify({...opis,sha}),{mode:0o600})
delete process.env.BM_ALPHA_PAKIETY
process.env.BM_DIRECTOR_HOME=lab
process.env.BM_DIRECTOR_OPEN='0'
process.env.BM_OCR_LAB='1'
console.log('OCR · syntetyczne One. Po zakończeniu procesu studio zostanie usunięte.')
await import('../product-first/director.mjs')
