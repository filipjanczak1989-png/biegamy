import fs from 'node:fs'
import {join,basename,dirname} from 'node:path'
if(basename(process.env.BM_ZYWE??'')!=='studio'||basename(dirname(process.env.BM_ZYWE))!=='Product-First-Director-II')throw Error('Tylko nowa próba PF')
const plik=join(process.env.BM_ZYWE,'stan.json')
const stan=JSON.parse(fs.readFileSync(plik))
if(stan.ulica.org!=='swietlik'||stan.ulica.siec)throw Error('Stan')
fs.copyFileSync(plik,plik+'.przed-soul',fs.constants.COPYFILE_EXCL)
stan.ulica.soul=true
stan.ulica.identity=true
stan.ulica.siec=[{org:'swietlik',id:'fabianka',d:{nazwa:'Ulica Fabianka',organizator:'Klub laboratoryjny',opis:'Symboliczne miejsce wspólnego biegu. Wszystkie liczby są syntetyczne.',rodzaj:'Społeczna',aktywnosc:'Biegi One',celM:100000,limitM:30000,start:stan.ulica.okno.start,koniec:stan.ulica.okno.koniec,prywatnosc:'Organizacja · od 3 osób',miejsce:0,styl:'Bursztyn',znak:'Serce'}}]
fs.writeFileSync(plik+'.pf',JSON.stringify(stan)+'\n',{flag:'wx',flush:true})
fs.renameSync(plik+'.pf',plik)