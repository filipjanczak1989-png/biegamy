import { nazwyBiegow, rozpiska, proba } from '../produkt/proba.mjs';
import { wyzwanie } from '../produkt/wyzwanie.mjs';

// Przykładowe uprawnienia nadaje wyłącznie fabryka lokalnego testu.
// Nie udostępniamy tego mechanizmu przez HTTP, interfejs rozmowy ani panel.
const zakresy = ['plan','historia','trener','odznaki','spolecznosc'];
const nazwy = new Set(Object.keys(nazwyBiegow));
const odznaki = [{name:'Pierwszy kilometr',km:1},{name:'Piątka',km:5}];

function wymagaj(warunek) {
  if (!warunek) throw Error('Odmowa dostępu do przykładu.');
}

// Przyjmujemy wyłącznie zamknięty komunikat JSON, bez treści rozmowy i bez profilu.
function zadanie(tekst) {
  wymagaj(typeof tekst==='string' && tekst.length<=160);
  const x=JSON.parse(tekst);
  wymagaj(x?.wersja===1 && zakresy.includes(x.zakres));
  wymagaj(Object.keys(x).length===2);
  return x.zakres;
}

export function portTestowy() {
  let sesja=null;
  function otworz(przyklad,zgody) {
    sesja=null;
    wymagaj(nazwy.has(przyklad));
    wymagaj(Array.isArray(zgody) && zgody.every(z=>zakresy.includes(z)));
    const klucz=Symbol();
    sesja={klucz,przyklad,zakresy:new Set(zgody),historia:[]};

    function stan(zakres) {
      wymagaj(sesja?.klucz===klucz && sesja.zakresy.has(zakres));
      return sesja;
    }
    function czytaj(tekst,trener) {
      const zakres=zadanie(tekst);
      wymagaj((zakres==='trener')===trener);
      const s=stan(zakres);
      const wynik={wersja:1,demo:true,zakres};
      if(zakres==='plan') {
        return {...wynik,rodzaj:s.przyklad,opis:rozpiska(s.przyklad)};
      }
      if(zakres==='spolecznosc') {
        // Brak zatwierdzonych danych publicznych. Żadnego udostępniania historii.
        return {...wynik,publikacja:false};
      }
      stan('historia');
      if(zakres==='historia') return {...wynik,biegi:structuredClone(s.historia)};
      const metry=s.historia.reduce((a,b)=>a+b.metry,0);
      if(zakres==='trener') return {...wynik,metry,liczba:s.historia.length,edycja:false};
      const raport={razem:{km:metry/1000},procentCelu:null};
      return {...wynik,lista:wyzwanie(raport,odznaki).progi};
    }
    function symuluj(zatwierdzony) {
      const s=stan('plan');
      stan('historia');
      wymagaj(s.historia.length<10);
      const b=proba(s.przyklad,zatwierdzony);
      // Tylko zamknięty katalog scenariuszy, bez przyjmowania wyników od klienta.
      for(let i=0;i<6000;i++) {
        const w=b.krok(true,true);
        if(w.zakonczony) {
          s.historia.push({metry:Math.floor(w.m),sekundy:w.ms/1000});
          return;
        }
      }
      throw Error('Przekroczono limit symulacji.');
    }
    function cofnij(zakres) {
      const s=stan(zakres);
      s.zakresy.delete(zakres);
      if(zakres==='historia') s.historia=[];
      if(zakres==='plan') s.przyklad=null;
    }
    function zamknij() {
      if(sesja?.klucz===klucz) sesja=null;
    }
    return Object.freeze({
      zawodnik:Object.freeze({odczyt:tekst=>czytaj(tekst,false),symuluj,cofnij,zamknij}),
      trener:Object.freeze({odczyt:tekst=>czytaj(tekst,true)}),
    });
  }
  return {otworz};
}
