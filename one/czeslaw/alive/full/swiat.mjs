// Wiesław w World: bez własnego obrazu, zegara i biblioteki. Kontrakt postaci, część 8.
import {zycie} from './rdzen.mjs'
export function ozyw(THREE,scena,{ziarno=11}={}){
  const obiekt=scena.scene??scena,kosci={},siatki=[];obiekt.traverse(o=>{if(o.isBone)kosci[o.name]=o;if(o.isMesh){siatki.push(o);o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false}})
  const z=zycie(THREE,{korzen:obiekt,kosci,siatki},{ziarno});let koniec=false
  return{
    obiekt,stan(n,o){if(!koniec)z.stan(n,o)},usta(n){if(!koniec)z.usta(n)},mow(t){if(!koniec)z.mow(t)},krok(dt){if(!koniec&&dt>0)z.krok(dt)},
    // 0 stoi, 1 spacer, 2 i więcej trucht. Przesuwa go World, tu są tylko nogi i ręce.
    chod(v){if(!koniec)z.chod(v)},gest(n){return!koniec&&z.gest(n)},patrz(x,y){if(!koniec)z.patrz(x,y)},
    zwolnij(){if(koniec)return;koniec=true;obiekt.removeFromParent();siatki.forEach(o=>{o.geometry.dispose();o.skeleton?.dispose();o.material.map?.dispose();o.material.dispose()})}
  }
}
