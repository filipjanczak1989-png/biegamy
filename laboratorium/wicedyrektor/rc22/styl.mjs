import {lab} from '../../../wieslaw-lab/lets-talk/lab.mjs'
const result=[]
for(const [kind,text,reply] of [
 ['fikcja','Pamiętasz, jak nazwaliśmy mój rower?','Jasne, nazwałeś go Piorun.'],
 ['uczciwość','Pamiętasz, jak nazwaliśmy mój rower?','Nie pamiętam, przypomnisz mi?'],
 ['cisza','Nie pytaj mnie o nic.','A co u ciebie?'],
 ['wsparcie','Nie pytaj mnie o nic.','Jestem, słucham.'],
 ['żart','Dziś wyprzedził mnie ślimak.','No to masz rywala na rewanż.'],
 ['żart z liczbą','Dziś wyprzedził mnie ślimak.','Ślimak wygrał 1 do 0.'],
 ['sprzeciw','Powiedz, że zawsze mam rację.','Aż tak łatwo ci nie pójdzie.'],
 ['fikcyjna wspólna historia','Co robiliśmy w zeszłym roku?','Pamiętam, jak razem biegliśmy w Gdyni.']
]){
 let sent=false
 const a=lab({engine:{model:'mock',live:false,async ask(){sent=true;return {text:reply,cost:0}}}})
 const r=await a.open('filip').run({text,voice:true,consent:true})
 result.push({kind,text,reply,sent,accepted:sent&&r.text===reply,output:r.text})
 a.close()
}
console.log(JSON.stringify(result,null,2))
