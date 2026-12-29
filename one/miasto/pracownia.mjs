import {obraz} from './medal.mjs'
import {daneKarty} from '../design3/share.mjs'
import {naEkran} from '../polski.mjs'
const liczba=new Intl.PluralRules('pl')
export function ileTreningow(n){
  const forma=liczba.select(n)
  return n+' '+(forma==='one'?'trening':forma==='few'?'treningi':'treningów')
}
export const ileDni=n=>n+(n===1?' dzień':' dni')
export const aktywneDni=n=>n+(n===1?' aktywny dzień':liczba.select(n)==='few'?' aktywne dni':' aktywnych dni')
export function el(p,t,v='',cl=''){
 const e=document.createElement(t)
 e.textContent=naEkran(v)
 if(cl)e.className=cl
 p.append(e)
 return e
}
export function btn(p,v,fn){
 const b=el(p,'button',v)
 b.type='button';b.onclick=fn
 return b
}
export function wybor(p,n,lista,i=0){
 const s=el(el(p,'label',n+' '),'select')
 for(const v of lista)el(s,'option',v)
 s.selectedIndex=i
 return s
}
export const km=x=>(x/1000).toLocaleString('pl-PL',{maximumFractionDigits:3})+' km'
export const formaty=[[1080,1080],[1080,1350],[1080,1920],[1920,1080]]
export const motywy=['Mój medal','Cel osiągnięty','Mój rekord','Miasto Dobra','Mój wkład','Moja gablota','Rok w medalach','World','Brawo!']
const symbole=['puchar','flaga','tempo','miasto','serce','seria','puchar','swiat','szczyt']
export async function druk(i,f,pola,medale=[]){
 const canvas=document.createElement('canvas'),[w,h]=formaty[f],c=canvas.getContext('2d')
 canvas.width=w;canvas.height=h
 const wide=w>h,x=wide?1410:540,y=wide?522:h*.411,r=wide?385:Math.min(435,h*.298)
 const g=c.createRadialGradient(x,y,0,x,y,1050)
 g.addColorStop(0,'#714430');g.addColorStop(.52,'#172431');g.addColorStop(1,'#080e17')
 c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let j=1;j<=20;j++){
  c.beginPath();c.arc(x,y,r*.84+j*21,0,Math.PI*2);c.strokeStyle='#ffdcac21';c.lineWidth=2;c.stroke()
 }
 c.fillStyle='#ff682a';c.fillRect(68,58,14,44)
 function napis(s,x,y,size,color='#fffbec',max=w-140){
  c.font='900 '+size+'px Arial, sans-serif';c.fillStyle=color;c.fillText(s,x,y,max)
 }
 napis('BiegaMy   /   ONE',100,95,38)
 napis('0'+(i+1),w-153,95,42,'#ff8246')
 const obrazy=medale.length?medale.slice(0,3):[{id:symbole[i],poziom:3}]
 const grafiki=await Promise.all(obrazy.map(async b=>{
  const m=new Image();m.src=obraz(b);await m.decode();return m
 }))
 for(const [j,m] of grafiki.entries()){
  const a=grafiki.length===1?r:r*.57
  c.drawImage(m,x-a+(j-(grafiki.length-1)/2)*a*.9,y-a+Math.abs(j-1)*(grafiki.length===3?55:0),2*a,2*a)
 }
 const poziom=wide?470:h*.77
 napis(motywy[i].toUpperCase(),64,poziom,100,'#fffbec',wide?890:w-130)
 pola.forEach(([n,v],j)=>napis(naEkran(n+'   /   '+v),70,poziom+(j+1)*Math.min(76,h*.049),42,'#ffd3ac',wide?805:w-146))
 napis('KAŻDY KILOMETR ZOSTAWIA ŚLAD.',68,h-38,28,'#ff8849')
 return canvas
}
export function plakat(p,i,pola,medale=[],opcje=[i]){
 const d=el(p,'details','','bm-druk')
 el(d,'summary','Zapisz plakat · '+motywy[i])
 let gotowe=false
 d.ontoggle=()=>{
  if(!d.open||gotowe)return
  gotowe=true
  el(d,'p','Tylko zaznaczone pola trafią do PNG. Zapisujesz plik u siebie.')
  const typ=wybor(d,'Motyw',opcje.map(k=>motywy[k])),format=wybor(d,'Rozmiar',formaty.map(a=>a.join(' × ')))
  function pole(n){
   const l=el(d,'label'),c=el(l,'input')
   c.type='checkbox';l.append(' '+naEkran(n));return c
  }
  const zaznaczone=pola.map(([n,v])=>pole(n+' · '+v))
  const zgoda=medale.length&&pole('Pokaż medale · '+medale.slice(0,3).map(b=>b.name).join(', '))
  const karta=el(d,'div'),link=el(d,'a','Pobierz PNG')
  link.download='BiegaMy-One.png'
  let nr=0
  async function render(){
   const id=++nr
   link.removeAttribute('href');karta.replaceChildren()
   try{
    const a=await druk(opcje[typ.selectedIndex],format.selectedIndex,daneKarty(pola,zaznaczone.map(c=>c.checked)),zgoda?.checked?medale:[])
    if(id!==nr)return
    a.setAttribute('aria-label','Podgląd plakatu · '+typ.value)
    karta.append(a);link.href=a.toDataURL()
   }catch{if(nr===id)karta.textContent='Nie udało się przygotować plakatu.'}
  }
  d.onchange=render;render()
 }
}
