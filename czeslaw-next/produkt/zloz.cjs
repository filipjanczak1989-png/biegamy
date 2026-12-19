// Uruchamiaj przez npm exec z przypiętą wersją esbuild. Bez zmian w zależnościach aplikacji.
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..');
const plik=f=>fs.readFileSync(path.join(root,f),'utf8').replaceAll('\r','');
const esbuild=require(require.resolve('esbuild',{paths:process.env.PATH.split(path.delimiter).map(d=>path.resolve(d,'..','..'))}));
const hash=s=>"'sha256-"+crypto.createHash('sha256').update(s).digest('base64')+"'";
async function buduj() {
  if(esbuild.version!=='0.25.12') throw Error('Sprawdź wersję esbuild.');
  const studio=plik('czeslaw-next/studio/index.html');
  const svg=studio.match(/<section id="scena"[\s\S]+?<\/section>/)[0];
  const css=['css/czeslaw-demo.css','czeslaw-next/alive/alive.css','czeslaw-next/produkt/styl.css'].map(plik).join('\n');
  const postac=plik('czeslaw-next/alive/alive.js');
  await import('../../js/cwiczenia-nazwy.mjs');
  const {cwiczenia,programy,sklad,strony,obwod}=globalThis.BM_CWICZENIA_NAZWY;
  const dane=JSON.stringify({cwiczenia,programy,sklad,strony,obwod});
  await import('../../js/odznaki-akcji.mjs');
  const progi=globalThis.BM_ODZNAKI_AKCJI.LISTA.filter(x=>x.km>0).map(({km,name})=>({km,name}));
  const wynik=await esbuild.build({
    entryPoints:[path.join(__dirname,'start.mjs')],platform:'browser',format:'iife',
    define:{BM_PROGI_ODZNAK:JSON.stringify(progi)},bundle:true,write:false,charset:'utf8',minifyIdentifiers:true,target:'es2017',legalComments:'none',
    plugins:[{name:'lokalna-proba',setup(b){
      b.onLoad({filter:/cwiczenia-nazwy\.mjs$/},()=>({contents:'globalThis.BM_CWICZENIA_NAZWY='+dane}));
      // Wstrzyknięcie lokalnego obserwatora Body zamiast adaptera wyłącznie przysiadów.
      // Wszelkie blokady i limity pozostają w kamerze rundy 5.
      b.onLoad({filter:/studio[\\/]kamera\.mjs$/},()=>{
        const kod=plik('czeslaw-next/studio/kamera.mjs');
        const ramka="pomiar.probka(jakosc === 'osoba' ? osoby[0].keypoints : [], poczatek);";
        if (!kod.includes(ramka)||!kod.includes('function kamera({ system')) throw Error('Wersja Vision.');
        return {contents:kod.replace('function kamera({ system','function kamera({ adapterVision, system')
          .replace(ramka,"pomiar.probka(jakosc === 'osoba' ? osoby : [], poczatek, ms);")};
      });
    }}],
  });
  const js=wynik.outputFiles[0].text.replace(/^ *\/\/ supabase\/.*$/gm,"").replace(/<\/script/gi,'<\\/script');
  const csp=["default-src 'none'",'script-src '+hash(postac)+' '+hash(js),
    "img-src data:",'style-src '+hash(css),"worker-src 'self'","media-src 'self' blob:","base-uri 'none'","form-action 'none'"].join('; ');
  const html=plik('czeslaw-next/produkt/szablon.html').replace('POLITYKA',()=>csp)
    .replace('LOGOTYP',()=>fs.readFileSync(path.join(root,'logo_transparent.png')).toString('base64'))
    .replace('ARKUSZ',()=>css).replace('POSTAC',()=>postac).replace('SCENA',()=>svg).replace('APLIKACJA',()=>js);
  fs.writeFileSync(path.join(root,'czeslaw-next.html'),html);
}
buduj().catch(e=>{console.error(e.message);process.exitCode=1;});
