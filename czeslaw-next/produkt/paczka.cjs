// Pakujemy z commitu tylko niezbędne pliki. Bez lokalnych kodów, certyfikatów i wag.
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const cwd=path.resolve(__dirname,'../..');
const platforma=process.argv[2]??'Windows';
if(!['Windows','ChromeOS-Linux'].includes(platforma)) throw Error('Nieznana platforma.');
const dokumenty=platforma==='Windows'?['Studio.cmd','czeslaw-next/STUDIO.md']:['czeslaw-next/CHROMEOS.md'];
const pliki=['czeslaw-next.html',...dokumenty,'js/cwiczenia-nazwy.mjs','js/czeslaw-trening.mjs',
  ...['WIDOKI.md','porownanie','produkt/widoki','produkt/serwer.cjs','lab/serwer.cjs','lab/pliki.json','lab/pomiar.js','profil/szybki.js',
    'strefy/centrala.mjs','strefy/serwer.mjs','body/sesja.mjs','body/biblioteka.mjs','body/oddech641.js',
    'vision/poza.js','vision/js/czeslaw-kamera.mjs'].map(x=>'czeslaw-next/'+x)];
const git=args=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
const wersja=git(['rev-parse','HEAD']);
fs.mkdirSync(path.join(__dirname,'../wydanie'),{recursive:true});
const cel=path.resolve(__dirname,'../wydanie/Studio-'+platforma+'-'+wersja.slice(0,8)+'.zip');
if(fs.existsSync(cel)) throw Error('Ta paczka już istnieje.');
for(const plik of pliki) git(['cat-file','-t',wersja+':'+plik]);
git(['archive','--format=zip','--output='+cel,wersja,'--',...pliki]);
console.log(path.basename(cel));
