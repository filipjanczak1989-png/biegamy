// Klient pobiera wyłącznie małe projekcje stanu. Brak trwałego logowania.
import {kadr} from '../produkt/urzadzenie.mjs';
export function ekrany(ui) {
  const {pulpit,ekran,opis,rzad,pole,wybor,guzik,poza,napis,mowa,opcje,
    sprzataj,robot,transmisja,cwiczenie,el,widoki,podglad,szkielet,funkcja}=ui;
  const $=id=>document.getElementById(id);
  $('menu').hidden=true;
  $('scena').classList.add('oszczedny');
  $('logo').disabled=true;
  $('status').textContent='Studio · demonstracja';
  $('cisza').onclick=()=>mowa.przerwij();
  let rola,klucz,sesjaId=-1,nr=0,rev=-1,termin,aktywny=true,polaczenie=false,wysyla=false;
  let ekranId='',tresc,stan,akcja='',glos='',licznik,przycisk,plus,kam,ostatni=0;
  let pokolenie=0;
  function czysc() {
    kam?.stop();
    kam=null;
    $('diag').querySelector('pre').textContent='';
    sprzataj();
    document.body.classList.remove('lustro');
    ekranId=glos='';
    stan=null;
    opcje.mowa=false;
    ostatni=0;
  }
  function parowanie() {
    czysc();
    klucz=null;
    polaczenie=false;
    ekran('Połącz ekran','BiegaMy   /   studio lokalne');
    const p=rzad();
    const role=location.protocol==='https:'?['Control']:['Reception','Mirror','Control','Robot','OBS'];
    const lista=wybor(p,'Rola',Object.fromEntries(role.map(r=>[r,r])));
    const pin=pole(p,'Kod z komputera','');
    pin.type='password';
    pin.inputMode='numeric';
    pin.autocomplete='off';
    pin.maxLength=10;
    const b=guzik(p,'Połącz',async()=>{
      if(!/^\d{10}$/.test(pin.value)) return napis('Wpisz dziesięć cyfr.');
      rola=lista.value;
      b.disabled=true;
      const kod=pin.value;
      pin.value='';
      try {
        const d=await zadanie('/paruj',{rola,pin:kod});
        if(!aktywny) return;
        klucz=d.klucz;
        nr=0;
        rev=-1;
        odswiez();
      } catch {
        napis('Nie udało się połączyć. Sprawdź kod i rolę.');
        b.disabled=false;
      }
    },'glowny');
    opis('Kody pojawiają się w oknie serwera. Każdy ekran ma osobny kod.');
    napis('Wybierz rolę tego ekranu.');
  }
  async function zadanie(url,o) {
    const headers={'Content-Type':'application/json'};
    if(klucz) headers['X-Studio']=klucz;
    const r=await fetch(url,{method:'POST',headers,body:JSON.stringify(o),credentials:'omit',
      cache:'no-store',redirect:'error',signal:AbortSignal.timeout(1800)});
    if(!r.ok) throw Error('odmowa');
    return r.json();
  }
  function wyslij(k) {
    if(!polaczenie||!['Mirror','Control'].includes(rola)) return;
    if(akcja && k!=='stop') return;
    akcja=k;
    if(!wysyla) odswiez();
  }
  function stop() {
    if(rola==='Robot') {
      pulpit.querySelectorAll('button').forEach(b=>{if(b.textContent==='Stop ramion') b.click();});
      return;
    }
    czysc();
    if(polaczenie && ['Control','Mirror'].includes(rola)) ekran('Zatrzymuję sesję','Studio');
    wyslij('stop');
  }
  $('stop').onclick=stop;
  document.onkeydown=e=>{
    if(e.repeat||!stan||!['Mirror','Control'].includes(rola)) return;
    if(['Escape','MediaStop'].includes(e.key)) return stop();
    if(!stan.faza || ['INPUT','SELECT','BUTTON'].includes(e.target.tagName)) return;
    if(e.key==='ArrowRight' && stan.faza==='praca' && !stan.pauza && !stan.czas) wyslij('dodaj');
    if([' ','MediaPlayPause'].includes(e.key)) wyslij(stan.pauza?'wznow':'pauza');
  };
  function kamera(box) {
    const ocena=kadr();
    const panel=el(box,'div','','kadr');
    const v=el(panel,'video');
    v.muted=v.playsInline=true;
    const plotno=el(panel,'canvas');
    const statusKadru=el(panel,'strong','Ustaw się w kadrze','status-kadru');
    const komunikat=opis('Czekam na podgląd.');
    kam=podglad(v,(osoby,wiek)=>{
      ostatni=Number.isFinite(wiek)?performance.now()-wiek:0;
      const jakosc=ocena.probka(osoby,v.videoWidth,v.videoHeight,ostatni,wiek);
      statusKadru.textContent=jakosc==='widoczna'?'Sylwetka w kadrze':jakosc==='ustawianie'?'Zostań chwilę w miejscu':'Pokaż całą sylwetkę';
      return szkielet(plotno,v,osoby,wiek);
    },()=>{
      panel.remove();
      komunikat.textContent='Podgląd niedostępny. Zostaje tryb ręczny.';
    },(d,m)=>{
      $('diag').querySelector('pre').textContent=JSON.stringify({backend:d.backend,model:d.model,...m});
      komunikat.textContent=d.jakosc==='kilka osób'?'W kadrze może zostać jedna osoba.':
        d.model==='gotowy'?'Podgląd lokalny · ręczne liczenie':'Czesław się rozgrzewa…';},true);
    kam.start();
    guzik(rzad(),'Ukryj szkielet',b=>{
      plotno.hidden=!plotno.hidden;
      szkielet(plotno,v,[],0);
      b.textContent=plotno.hidden?'Pokaż szkielet':'Ukryj szkielet';
    });
    ui.cykl(()=>{
      if(ostatni && performance.now()-ostatni>250) {
        statusKadru.textContent='Czekam na aktualny obraz';
        ocena.reset();
        szkielet(plotno,v,[],0);
        ostatni=0;
      }
    });
  }
  function widok(w) {
    const id=[rola,w.sesjaId,w.rodzaj,w.id].join('/');
    if(ekranId!==id) {
      czysc();
      $('scena').classList.toggle('oszczedny',rola!=='Reception');
      ekranId=id;
      if(rola==='OBS') return transmisja();
      if(rola==='Robot') {
        napis('Symulator bez połączenia z napędami.');
        return robot();
      }
      if(rola==='Reception') {
        ekran('Dzień dobry!','Recepcja   /   BiegaMy');
        poza('macha');
        tresc=opis('');
      } else if(!w.faza) {
        ekran(rola==='Control'?'Prowadź sesję':'Gotowe do treningu','Studio   /   '+rola);
        napis('Czekam na rozpoczęcie sesji.');
        if(rola==='Control') {
          const p=rzad();
          const wyborCw=wybor(p,'Ćwiczenie',Object.fromEntries(Object.entries(widoki).map(([k,v])=>[k,v[0]])));
          guzik(p,'Rozpocznij',()=>wyslij(wyborCw.value),'glowny');
          guzik(p,'Spokojny oddech',()=>wyslij('oddech'));
        }
        tresc=opis('');
      } else {
        const lustro=rola==='Mirror';
        if(lustro) document.body.classList.add('lustro');
        ekran(w.nazwa||'Oddech','Studio   /   demonstracja');
        const box=el(pulpit,'div','','pokaz');
        if(lustro && w.id) cwiczenie(el(box,'div','','pokaz'),w.id);
        if(!w.id) el(box,'div','','kolo');
        licznik=el(pulpit,'div','','wynik');
        tresc=opis('');
        const p=rzad();
        plus=guzik(p,'+ Powtórzenie',()=>wyslij('dodaj'),'glowny');
        przycisk=guzik(p,'Pauza',()=>wyslij(stan.pauza?'wznow':'pauza'));
        if(lustro) {
          guzik(p,'Włącz głos',b=>{
            opcje.mowa=!opcje.mowa;
            if(!opcje.mowa) mowa.przerwij();
            else mowa.powiedz('witaj');
            b.textContent=opcje.mowa?'Wycisz':'Włącz głos';
          });
          if(w.id && funkcja.kamera) {
            const zgoda=el(pulpit,'details');
            el(zgoda,'summary','Podgląd Vision');
            el(zgoda,'p','Czesław patrzy przez kamerę, żeby liczyć powtórzenia i poprawiać technikę. Obraz zostaje na tym komputerze. Nigdzie go nie wysyłamy i nie zapisujemy.');
            el(zgoda,'p','Liczenie automatyczne jest wyłączone.');
            guzik(zgoda,'Włącz kamerę',()=>{zgoda.remove();kamera(box);});
            guzik(zgoda,'Nie teraz',()=>zgoda.remove());
          }
        }
      }
    }
    if(['OBS','Robot'].includes(rola)) return;
    stan=w;
    if(rola==='Reception') {
      if(tresc.dataset.zajete===String(w.zajete)) return;
      tresc.dataset.zajete=String(w.zajete);
      tresc.textContent=w.zajete?'Trwa sesja w studiu.':'Stanowisko jest wolne.';
      napis('Miło cię widzieć.');
      return;
    }
    if(!w.faza) {
      if(rola==='Mirror') tresc.textContent='Wybierz ćwiczenie na panelu sterowania.';
      else {
        const a=w.zasoby;
        const procent=x=>x==null?'brak pomiaru':x+'%';
        tresc.textContent='Połączono · '+w.ekrany.join(', ')+' | CPU '+procent(a.cpu)+' · GPU '+procent(a.gpu)+' · RAM '+procent(a.ram)+' · serwer '+a.proces+' MiB';
        napis(w.ekrany.includes('Mirror')?'Lustro gotowe.':'Najpierw połącz lustro.');
      }
      return;
    }
    plus.hidden=w.pauza||w.czas||w.faza!=='praca';
    przycisk.textContent=w.pauza?'Wznów':'Pauza';
    licznik.textContent=w.pauza?'Pauza':!w.id?w.faza+' '+w.sekundy:w.faza==='pokaz'?'Pokaz '+w.sekundy:
      w.czas?(w.cel-w.wartosc)+' s':w.wartosc+' / '+w.cel;
    if(w.id) tresc.textContent=widoki[w.id][1];
    else {
      tresc.textContent='Cykl '+w.cykl+' / 6';
      if(funkcja.ruch) pulpit.querySelector('.kolo').style.transform='scale('+w.skala+')';
    }
    const faza=w.pauza?'pauza':w.faza;
    if(faza!==glos) {
      glos=faza;
      if(w.pauza) {mowa.przerwij();napis('Pauza.');}
      else if(rola==='Mirror') mowa.powiedz(({Wdech:'wdech',Wydech:'wydech'})[faza]||faza);
      else napis('Sterujesz ekranem Mirror.');
    }
  }
  async function odswiez() {
    if(!aktywny||wysyla||!klucz||(document.hidden&&!akcja)) return;
    clearTimeout(termin);
    wysyla=true;
    const a=akcja||'stan';
    akcja='';
    const generacja=pokolenie;
    try {
      const w=await zadanie('/stan',{nr:++nr,rev,sesjaId,akcja:a});
      if(!aktywny||generacja!==pokolenie) return;
      if(akcja && sesjaId!==-1 && w.sesjaId!==sesjaId) akcja='';
      polaczenie=true;
      rev=w.rev??-1;
      sesjaId=w.sesjaId??-1;
      if(!document.hidden && akcja!=='stop') widok(w);
      if(w.odrzucono) napis('Stan zmienił się. Sprawdź ekran.');
    } catch(e) {
      if(!aktywny||generacja!==pokolenie) return;
      polaczenie=false;
      akcja='';
      czysc();
      if(e.message==='odmowa') parowanie();
      else {
        ekran('Ponawiam połączenie','Studio');
        napis('Nie widzę serwera. Czekam na połączenie.');
      }
    } finally {
      wysyla=false;
      if(aktywny && klucz) termin=setTimeout(odswiez,akcja?0:polaczenie?(['Mirror','Control'].includes(rola)?450:1400):950);
    }
  }
  document.onvisibilitychange=()=>{
    if(!document.hidden) return odswiez();
    if(document.hidden && klucz) {
      stop();
      czysc();
      pokolenie++;
    }
  };
  window.onpagehide=()=>{
    aktywny=false;
    clearTimeout(termin);
    czysc();
  };
  window.onpageshow=e=>{
    if(e.persisted) {
      aktywny=true;
      odswiez();
    }
  };
  parowanie();
}
