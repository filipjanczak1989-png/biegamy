// Wspólny silnik przetwarzany lokalnie. Brak mostka dającego JS dostęp do Androida.
const fs=require('node:fs');
const path=require('node:path');
const esbuild=require(require.resolve('esbuild',{paths:process.env.PATH.split(path.delimiter).map(d=>path.resolve(d,'..','..'))}));
if (esbuild.version!=='0.25.12') throw Error('Wymagany esbuild 0.25.12');
const js=esbuild.buildSync({entryPoints:[path.resolve(__dirname,'telefon.mjs')],
  platform:'browser',format:'iife',bundle:true,write:false,minify:true}).outputFiles[0].text;
const dir=path.resolve(__dirname,'app/build/generated/silnik');
fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(dir,'silnik.html'),'<!doctype html><meta charset="utf-8"><script>'+js+'</script>');
