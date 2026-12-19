// Pakujemy z commitu tylko niezbędne pliki. Bez lokalnych kodów, certyfikatów i wag.
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const cwd=path.resolve(__dirname,'../..');
const pliki=['czeslaw-next.html','Studio.cmd','js/cwiczenia-nazwy.mjs','js/czeslaw-trening.mjs',
  ...['STUDIO.md','produkt/widoki','produkt/serwer.cjs','lab/serwer.cjs','lab/pliki.json','lab/pomiar.js','profil/szybki.js',
    'strefy/centrala.mjs','strefy/serwer.mjs','body/sesja.mjs','body/oddech641.js',
    'vision/poza.js','vision/js/czeslaw-kamera.mjs'].map(x=>'czeslaw-next/'+x)];
const git=args=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
const wersja=git(['rev-parse','HEAD']);
const cel=path.resolve(__dirname,'../wydanie/Studio-'+wersja.slice(0,8)+'.zip');
if(fs.existsSync(cel)) throw Error('Ta paczka już istnieje.');
for(const plik of pliki) git(['cat-file','-t',wersja+':'+plik]);
git(['archive','--format=zip','--output='+cel,wersja,'--',...pliki]);
console.log(path.basename(cel));
