import {sygnalyOcr} from '../../one/skan/sport.mjs'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,copyFileSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {tmpdir} from 'node:os'
import {createRequire} from 'node:module'
import {odczyt} from '../../one/skan/odczyt.mjs'
const modules=process.env.OCR_MODULES
const {createWorker}=createRequire(import.meta.url)(modules+'/tesseract.js')
const dir=mkdtempSync(tmpdir()+'/ocr-lab-')
const cases=[
 ['Bieg\nDystans 7,315 km\nCzas całkowity 43:05\nTętno 143 bpm',{km:7.315,czas:2585,hr:143}],
 ['Running\nDistance 5.00 mi\nMoving time 40:00\nElapsed time 45:03\nPace 8:00 /mi',{km:8.047,ruch:2400,czas:2703,tempo:298}],
 ['Bieg\nDystans 10,00 km\nCzas ruchu 50:00\nCzas całkowity 55:00',{km:10,ruch:3000,czas:3300}],
 ['Bieg\nDystans 21,0975 km\nCzas oficjalny 1:35:12.47',{km:21.0975,czas:5712.47}]
]
let w
try{
 for(const lang of ['pol','eng']){
  const name=lang+'.traineddata.gz',file=modules+'/@tesseract.js-data/'+lang+'/4.0.0_best_int/'+name
  const hash=createHash('sha256').update(readFileSync(file)).digest('hex')
  if(!readFileSync('../../one/skan/serwer.mjs','utf8').includes(hash))throw Error('inny model')
  copyFileSync(file,dir+'/'+name)
 }
 w=await createWorker('pol+eng',1,{langPath:dir,cacheMethod:'none'})
 await w.setParameters({tessedit_pageseg_mode:'6'})
 const totals={ok:0,missing:0,wrong:0,wrongConfident:0}
 for(const dark of [false,true])for(const [text,truth] of cases){
  const buf=execFileSync('convert',['-background',dark?'#191919':'white','-fill',dark?'white':'black','-font','DejaVu-Sans','-pointsize',dark?'22':'34','label:'+text,'-bordercolor',dark?'#191919':'white','-border','25','-quality','72',dark?'jpeg:-':'png:-'])
  const {data}=await w.recognize(buf),o=odczyt(data.text)
  const scores={}
  for(const [k,v] of Object.entries(truth)){
   const x=o.dane[k],r=!x?'missing':x.v===v?'ok':'wrong'
   totals[r]++
   if(r==='wrong'&&data.confidence>=80&&x.stan!=='niepewne'&&!o.uwagi.length)totals.wrongConfident++
   scores[k]=[r,v,x?.v,x?.stan]
  }
  console.log(JSON.stringify({dark,sport:sygnalyOcr([data.text]).fakty,text:data.text,confidence:data.confidence,scores,uwagi:o.uwagi}))
 }
 console.log(JSON.stringify(totals))
}finally{await w?.terminate();rmSync(dir,{recursive:true})}
