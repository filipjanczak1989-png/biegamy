import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from './full/three.mjs'
import {zycie} from './full/rdzen.mjs'
import {STANY,GESTY,EMOCJE,WIZEMY,USTA} from './full/repertuar.mjs'
const plik=p=>new URL(p,import.meta.url),glb=n=>{const d=fs.readFileSync(plik('full/'+n)),k=d.readUInt32LE(12);return JSON.parse(d.subarray(20,20+k))}
function postac(n,opcje){
  const g=glb(n),K={},ob=g.nodes.map(x=>{const o=x.mesh==null?new T.Bone():new T.Mesh();o.name=x.name;if(x.translation)o.position.fromArray(x.translation);if(x.mesh!=null){const w=g.meshes[x.mesh],t=w.extras?.targetNames;if(t){o.morphTargetDictionary=Object.fromEntries(t.map((k,i)=>[k,i]));o.morphTargetInfluences=t.map(()=>0)}}return o})
  g.nodes.forEach((x,i)=>x.children?.forEach(c=>ob[i].add(ob[c])));const kor=new T.Group();g.scenes[0].nodes.forEach(i=>kor.add(ob[i]));for(const j of g.skins[0].joints)K[ob[j].name]=ob[j]
  const siatki=ob.filter(o=>o.morphTargetInfluences),z=zycie(T,{korzen:kor,kosci:K,siatki,oczy:ob.filter(o=>/^oko_/.test(o.name))},{ziarno:5,...opcje});return{z,K,kor,siatki,g,morf:n=>{const s=siatki.find(s=>n in s.morphTargetDictionary);return s.morphTargetInfluences[s.morphTargetDictionary[n]]}}
}
const idz=(p,s,f)=>{for(let i=0;i<s*60;i++){p.z.krok(1/60);f?.(i/60)}}
const DWANASCIE=['spoczynek','powitanie','sluchanie','namysl','mowienie','wyjasnianie','motywowanie','radosc','gratulacje','troska','ostrzezenie','pozegnanie']

test('stany to dokładnie dwanaście nazw z kontraktu One, a każda emocja i gest istnieje',()=>{
  assert.deepEqual(Object.keys(STANY).sort(),[...DWANASCIE].sort());assert.equal(USTA.length,5);assert.equal(Object.keys(EMOCJE).length,15)
  for(const s of Object.values(STANY)){assert.ok(EMOCJE[s.emocja]);if(s.gest)assert.ok(GESTY[s.gest])}
})
test('dłonie: po pięć palców z trzema stawami, dziesięć razem',()=>{
  const {K}=postac('wieslaw.glb');for(const s of'lr'){const p=['thumb','index','middle','ring','pinky'].filter(p=>[1,2,3].every(i=>K[`${p}_0${i}_${s}`]));assert.equal(p.length,5)}
})
test('każdy stan i gest: liczby skończone, stopy na ziemi, nadgarstki poza brzuchem',()=>{
  for(const n of[...DWANASCIE.map(s=>['stan',s]),...Object.keys(GESTY).map(g=>['gest',g])]){
    const p=postac('wieslaw.glb'),y0={l:p.z.punkt('foot_l').clone(),r:p.z.punkt('foot_r').clone()};p.z[n[0]](n[1])
    idz(p,3,()=>{for(const k in p.K)assert.ok(Number.isFinite(p.K[k].quaternion.x+p.K[k].quaternion.w),n+' '+k);for(const s of'lr'){assert.ok(p.z.punkt('foot_'+s).distanceTo(y0[s])<.012,n+' stopa');const h=p.z.punkt('hand_'+s),b=p.z.punkt('spine_01');assert.ok(Math.hypot((h.x-b.x)/.243,(h.y-1.05)/.34,(h.z-b.z-.06)/.262)>.86,n+' brzuch '+h.toArray().map(x=>x.toFixed(2)))}})
  }
})
test('usta zamykają się najpóźniej po 120 ms od końca mowy',()=>{
  const p=postac('wieslaw.glb');p.z.stan('mowienie');p.z.mow(true);p.z.usta(4);idz(p,.5);assert.ok(p.morf('usta_otwarte')>.4);p.z.mow(false);idz(p,.4-.28);const spok=EMOCJE.usmiech.twarz.usta_otwarte??0;assert.ok(p.morf('usta_otwarte')<spok+.07,String(p.morf('usta_otwarte')));for(const w of Object.values(WIZEMY))for(const k in w)assert.ok(p.siatki[0].morphTargetDictionary[k]!=null||p.morf(k)!=null)
})
test('stan da się przerwać w każdej chwili bez szarpnięcia',()=>{
  const p=postac('wieslaw.glb');let o=null;DWANASCIE.forEach((s,i)=>{p.z.stan(s);idz(p,.13+.05*i,()=>{const h=p.z.punkt('hand_r').clone();if(o)assert.ok(h.distanceTo(o)<.075,s+' '+h.distanceTo(o));o=h})})
})
test('ograniczony ruch: ta sama poza po minucie, bez mrugania',()=>{
  const p=postac('wieslaw.glb',{ograniczony:true});p.z.stan('spoczynek');idz(p,1);const a=p.K.head.quaternion.clone();for(let i=0;i<600;i++)p.z.krok(.1);assert.ok(p.K.head.quaternion.angleTo(a)<1e-3);assert.ok(p.morf('powieka_l')<.2)
})
test('budżety kontraktu: Full, World i Lite',()=>{
  const roz=k=>fs.readdirSync(plik(k),{withFileTypes:true}).reduce((s,f)=>s+(f.isDirectory()?roz(k+f.name+'/'):fs.statSync(plik(k+f.name)).size),0),tr=g=>g.meshes.reduce((s,m)=>s+g.accessors[m.primitives[0].indices].count/3,0),w=glb('wieslaw-swiat.glb')
  assert.ok(roz('full/')<5e6);assert.ok(tr(glb('wieslaw.glb'))<=30000);assert.ok(tr(w)<=6000);assert.equal(w.meshes.length,1);assert.ok(w.skins[0].joints.length<=30);assert.ok(roz('lite/')<5e5)
  for(const f of fs.readdirSync(plik('portrety/')))assert.ok(fs.statSync(plik('portrety/'+f)).size<=60000,f)
})
test('model World działa z tym samym silnikiem ruchu',()=>{const p=postac('wieslaw-swiat.glb');for(const c of[0,1,2.6]){p.z.chod(c);idz(p,2,()=>assert.ok(Object.values(p.K).every(k=>Number.isFinite(k.quaternion.w))))}})
test('paczka nie sięga do sieci, pamięci przeglądarki ani eval',()=>{for(const f of['full/full.mjs','full/swiat.mjs','full/rdzen.mjs','full/repertuar.mjs','full/scena.mjs','lite/lite.mjs'])assert.doesNotMatch(fs.readFileSync(plik(f),'utf8'),/https?:|localStorage|sessionStorage|cookie|new Worker|\beval\b|new Function/,f)})
test('odrzucony wygląd nie może wejść do wydania: bez manifestu One zostaje przy dotychczasowym portrecie',()=>{assert.match(fs.readFileSync(plik('STATUS.md'),'utf8'),/ODRZUCONY/);assert.equal(fs.existsSync(plik('manifest.json')),false)})
