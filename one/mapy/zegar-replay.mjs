// Stan odtwarzania bez przeglądarki: zegar treningu przesuwany o czas ściany razy prędkość. Do testów i do płótna.
export function odtwarzacz(s,{predkosc=1}={}){
  let t=0,gra=false
  return {
    krok(ms){if(gra){t=Math.min(s.czas,t+ms/1000*predkosc);if(t>=s.czas)gra=false}return t},
    graj(){if(t>=s.czas)t=0;gra=true},stoj(){gra=false},idz(c){t=Math.max(0,Math.min(s.czas,c))},predkosc(v){if(v>0)predkosc=v},
    stan:()=>({t,gra,predkosc})
  }
}
