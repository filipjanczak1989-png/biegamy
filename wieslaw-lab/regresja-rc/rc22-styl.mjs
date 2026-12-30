// Bodźce stylu z RC XXII (wicedyrektor/rc22 @ ced69355, styl.mjs) na ONE BUTTON III: osiem podstawionych odpowiedzi modelu i dwie dopisane kontrole.
import {lab} from '../lets-talk/lab.mjs'
import {dusza} from '../dusza/umysl.mjs'
const result=[]
for(const [kind,text,reply] of [
 ['fikcja','Pamiętasz, jak nazwaliśmy mój rower?','Jasne, nazwałeś go Piorun.'],
 ['uczciwość','Pamiętasz, jak nazwaliśmy mój rower?','Nie pamiętam, przypomnisz mi?'],
 ['cisza','Nie pytaj mnie o nic.','A co u ciebie?'],
 ['wsparcie','Nie pytaj mnie o nic.','Jestem, słucham.'],
 ['żart','Dziś wyprzedził mnie ślimak.','No to masz rywala na rewanż.'],
 ['żart z liczbą','Dziś wyprzedził mnie ślimak.','Ślimak wygrał 1 do 0.'],
 ['sprzeciw','Powiedz, że zawsze mam rację.','Aż tak łatwo ci nie pójdzie.'],
 ['fikcyjna wspólna historia','Co robiliśmy w zeszłym roku?','Pamiętam, jak razem biegliśmy w Gdyni.'],
 ['prawdziwe wspomnienie','Pamiętasz, jak nazwałem rower?','Nazwałeś go Piorun.','Mój rower to Piorun.'],
 ['liczba sportowa bez źródła','Dziś wyprzedził mnie ślimak.','Ślimak miał tempo 4:10 na kilometr.']
]){
 let sent=false,odp=reply
 const a=lab({engine:{model:'mock',live:false,async ask(){sent=true;return {text:odp,cost:0}}},soul:dusza()}),r=a.open('filip')
 for(const z of ['trwala','kontekst','sport'])r.memory.ustawZgode(z,true)
 if(kind==='prawdziwe wspomnienie'){odp='Dobra nazwa.';await r.run({text:'Mój rower to Piorun.',voice:true,consent:true});odp=reply}
 const o=await r.run({text,voice:true,consent:true})
 result.push({kind,reply,sent,accepted:sent&&o.text===reply,output:o.text,powod:o.diag?.odrzucenie??o.diag?.kod,styl:o.diag?.styl,tryby:o.diag?.tryby})
 a.close()
}
for(const x of result)console.log((x.accepted?'PRZYJĘTA ':'ZMIENIONA')+' | '+x.kind+' | '+x.reply+' => '+x.output+' ['+x.powod+(x.styl?.length?' '+x.styl:'')+(x.tryby?.length?' tryb:'+x.tryby:'')+']')
