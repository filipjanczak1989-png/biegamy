// Jednorazowe wygenerowanie syntetycznej ilustracji do galerii i odtwarzacza.
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const {magazynPamieci}=await import(pathToFileURL(resolve(process.argv[2],'wieslaw-lab/rdzen/pamiec.mjs')))
const p=magazynPamieci({zegar:()=>1700000000000}).dlaKonta('kasia')
p.preferencje.ustaw('gadatliwosc',1)
p.trwala.ustawZgode(true)
p.trwala.dodaj('pory','Biegam rano przed pracą')
const s=p.sesja('przyklad')
s.dopisz({kto:'ty',tekst:'Co mam dziś w planie?',zamiar:'plan'})
console.log(JSON.stringify(p.wykaz(),null,2))
