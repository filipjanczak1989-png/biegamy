// Node 24. Mutujemy tylko kopie robocze utworzone przez ten proces.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const assert = require('node:assert/strict');
const korzen = path.resolve(__dirname, '..');
const zestawy = {
  repertuar:['repertuar.mjs',[
    ['pula.splice(i,1)','pula.slice(i,i+1)'],
    ['pula[indeks]===poprzednie.get(grupa)','false'],
    ['Object.freeze(teksty)','teksty'],
    ['if(!wszystkie) throw','if(!wszystkie) return null; if(false) throw'],
  ]],
  biblioteka:['biblioteka.mjs',[
    ['15*n*i','14*n*i'],
    ['cel:40','cel:39'],
    ['[5,10,15,20,30]','[5,10,15,20]'],
    ['if(!ruch ||','if(false ||','sylwetka.mjs'],
    ['if(kamera || zestaw!=null)','if(zestaw!=null)','sesja.mjs'],
  ]],
  jakosc:['jakosc.mjs',[
    ['aktywna?.klucz!==klucz || ',''],
    ['|| aktywna.wynik ||','||'],
    ['e.wynik<e.cel','false'],
    ["e.zrodlo!=='własne'",'false'],
    ['structuredClone(aktywna.wynik)','aktywna.wynik'],
    ['Math.max(minimum,','Math.min(minimum,'],
    ['backend!==ostatni','false'],
  ]],
  android:['most.mjs',[
    ["if(e.typ==='kolo') silnik.krok(t);",''],
    ['plan=structuredClone(plan);',''],
    ['przed>200 && pozostalo<=200','pozostalo===200'],
    ['  krok = null;','', 'telefon.mjs'],
    [" || Object.hasOwn(e,'zrodlo')",'', 'telefon.mjs'],
    ['k.odcinek===k.ms-t','true','wznowienie.mjs'],
    ['Number.isSafeInteger(k.ms) && k.ms>t &&','Number.isSafeInteger(k.ms) &&','wznowienie.mjs'],
    ['s.sumaBpm>=s.probkiBpm','true','wznowienie.mjs'],
  ]],
  robotyka:['model.mjs',[
    ['blokada ||= powod','blokada = powod'],
    ['if(!blokada) ostatni=chwyt','ostatni=chwyt'],
    ['rzut/kwadrat','0'],
    ['if(!blokada) reka=','reka='],
    ['chwyt:ostatni.slice()','chwyt:ostatni'],
    ['if (etap>=5 && ladunek===i)','if (etap>=5)'],
    ['o.promien<=0','o.promien<0'],
  ]],
  integracja:['kontrakt.mjs',[
    ['sesja?.klucz===klucz && ',''],
    [' && sesja.zakresy.has(zakres)',''],
    ["(zakres==='trener')===trener",'true'],
    ["stan('historia');",""],
    ['Object.keys(x).length===2','true'],
    ['x?.wersja===1','true'],
    ['structuredClone(s.historia)','s.historia'],
    ['if(sesja?.klucz===klucz) sesja=null;','sesja=null;'],
    ['publikacja:false','publikacja:true'],
  ]],
  proba: ['proba.mjs', [
    ['km += 1/', 'km = t/'],
    ['historia.length>300','historia.length>301'],
    ['stan.zakonczony || stan.pauza','stan.zakonczony'],
    ['[[s,b]],cel','[[s,b]],330'],
    ['parametry(id),zatwierdzony','parametry(id),zatwierdzony:true'],
    ['probka.gps === null','false','../run/bieg.mjs'],
    ['gps ? stan.wygladzone : null','gps ? stan.wygladzone : 330'],
  ]],
  strefy: ['centrala.mjs', [
    ['k.do<=zegar()','k.do<zegar()'],
    ['++k.proby>5','++k.proby>6'],
    ["kody.delete(o.rola);",""],
    ['o.nr<=d.nr','o.nr<d.nr'],
    ['o.sesjaId!==sesjaId','false'],
    ["o.rev!==rev && o.akcja!=='stop'","false"],
    ['zegar()-d.t<4000','zegar()-d.t<=4000'],
    ["lan && o.rola!=='Control'","false"],
    ["glos:rola==='Mirror'","glos:true"],
    ["req.headers.origin!==adres","false","serwer.mjs"],
    ["!prywatny(ip)||!tls","!prywatny(ip)","serwer.mjs"]
  ]],
  prezentacja:['prezentacja.mjs',[
    ['if(!aktywny) return;',''],
    ['wiek>250','wiek>=250'],
    ['osoby?.length!==1','!osoby?.length'],
    ['ocena<.35','ocena<.1'],
    ['kod<6','kod<=6'],
    ['kamera:false','kamera:o.kamera','start.mjs']
  ]],
  profil: ['profil.mjs', [
    ["wiek > 250","wiek >= 250"],
    ["n = okno.length;","n = okno.length-1;"],
    ["okno.length > 120","okno.length > 125"],
    ["t <= (okno","t < (okno"],
    ["q(.95)","q(.9)"],
    ["(n-1)*1000","n*1000"],
    ["opcje.test && opcje.single","opcje.single","szybki.js"],
    ["tensor?.dispose();","void 0;","szybki.js"],
    ["obraz?.close();","void 0;","szybki.js"]
  ]],
  race: ['etapy.mjs', [
    ['e.s > czasPomiaru &&',''],
    ['if (zapis !== undefined)','if (zapis)'],
    ['Object.keys(e).length === pola.length &&',''],
    ['tempo*mnoznik','tempo'],
    ['czasProby(plan.cel))+3600','plan.czas)+3600'],
    ['[0,10,20].includes(spowolnienie)','true'],
    ['Number.isSafeInteger(limit)','true'],
    ['o.harmonogram.length<=256','true'],
    ['miedzyczasy:silnik.miedzyczasy()','miedzyczasy:[]'],
    ['awarie && t === 600','awarie && t === 540'],
    ['potwierdzone:false','potwierdzone:true'],
    ['const poprzedni = czasPomiaru','const poprzedni = s'],
    ['brak || przezPauze','brak'],
    ['Math.max(1,doMety)','60'],
    ['przezPauze = false;\n      if','przezPauze = true;\n      if'],
    ['o.zatwierdzona === true','true'],
    ['e.m/p.petla) <= 50000','e.m/p.petla) <= 1e30'],
    ['o.elektronika === true','true'],
    ['!p.pomoc','false'],
    ['p.ultra ? 300 : 30','30'],
    ['luka || brak || !m','brak || !m'],
    ['zapis.klucz === klucz','true'],
    ['!zdarzenia[e.nr].potwierdzone','true'],
    ['if (!pauza) aktywny','if (true) aktywny'],
    ["typ === 'bol' || ",""]
  ]],
  brain: ['kontekst.mjs', [
    ["wynik!=='razem'",'false'],
    ['token===numer','true'],
    ['historia.length>8','historia.length>9'],
    ['ostatnio < 30000','ostatnio <= 30000'],
    ["s.tryb==='trening'","false"],
    ['aktywny=false','aktywny=true']
  ]]
};
const katalog = fs.mkdtempSync(path.join(__dirname,'.mutacje-'));
const pliki = new Set();
function kopia(f) {
  const cel = path.join(katalog,f);
  if (!pliki.has(cel)) {
    fs.mkdirSync(path.dirname(cel),{recursive:true});
    fs.copyFileSync(path.join(korzen,f),cel);
    pliki.add(cel);
  }
  return cel;
}
function proba(test,mutacja) {
  const r = spawnSync(process.execPath,['--test','--test-reporter=tap',test],{
    cwd:katalog,encoding:'utf8',timeout:45000
  });
  assert.ifError(r.error);
  assert.equal(r.status,mutacja ? 1 : 0,r.stdout.slice(0,1000));
  if (mutacja) assert.match(r.stdout,/code: 'ERR_ASSERTION'/);
}
let liczba = 0;
try {
  for (const folder of ['studio','vision','core','body','produkt','brain','profil']) {
    for (const f of fs.readdirSync(path.join(__dirname,folder),{recursive:true})) {
      if (/\.[cm]?js$/.test(f)) kopia(path.join('czeslaw-next',folder,f));
    }
  }
  for(const f of ['czeslaw-next.html','js/czeslaw-trening.mjs','js/cwiczenia-nazwy.mjs']) kopia(f);
  for (const nazwa of ['voice/glos','robot/gesty','run/bieg','run/trening','run/symulator','run/ultra','run/zawody']) {
    kopia('czeslaw-next/'+nazwa+'.mjs');
  }
  for (const [modul,[domyslny,lista]] of Object.entries(zestawy)) {
    const test = kopia('tests/czeslaw-next-'+modul+'.test.js');
    const folder = 'czeslaw-next/'+(['prezentacja','proba','jakosc','repertuar'].includes(modul)?'produkt':modul==='biblioteka'?'body':modul)+'/';
    for (const f of fs.readdirSync(path.join(korzen,folder))) {
      if (/\.[cm]?js$/.test(f)) kopia(folder+f);
    }
    proba(test,false);
    for (const [co,na,plik=domyslny] of lista) {
      const cel = kopia(folder+plik);
      const kod = fs.readFileSync(cel,'utf8').replaceAll('\r','');
      assert.ok(kod.includes(co),co);
      fs.writeFileSync(cel,kod.replace(co,na));
      proba(test,true);
      fs.writeFileSync(cel,kod);
      console.log(++liczba,modul,JSON.stringify(co));
    }
  }
} finally {
  for (const f of pliki) fs.unlinkSync(f);
  for (const d of fs.readdirSync(katalog,{recursive:true}).sort((a,b)=>b.length-a.length)) {
    fs.rmdirSync(path.join(katalog,d));
  }
  fs.rmdirSync(katalog);
}
