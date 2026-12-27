window.framesQA=[];
let last='',shift=0;
try {new PerformanceObserver(l=>l.getEntries().forEach(x=>shift+=x.value))
.observe({type:'layout-shift',buffered:true})}catch{}
function observe(source){
 const box=document.querySelector('main')||document.body;
 if(!box||framesQA.length>=500)return;
 const text=box.innerText.slice(0,600), buttons=[...box.querySelectorAll('button')].filter(e=>e.offsetWidth).slice(0,12).map(e=>[e.innerText.slice(0,35),e.offsetLeft,e.offsetTop]);
 const data={text,buttons,y:scrollY,width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,day:!!document.querySelector('.pf-view'),shift};
 const key=JSON.stringify(data);
 if(key!==last||source==='paint'&&framesQA.at(-1)?.source==='dom'){
 framesQA.push({ms:performance.now(),source,...data}); last=key}
}
new MutationObserver(()=>observe('dom')).observe(document,{subtree:true,childList:true});
function tick(){observe('paint');requestAnimationFrame(tick)}
requestAnimationFrame(tick)
