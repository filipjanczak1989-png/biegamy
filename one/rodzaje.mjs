// Rodzaje treningów w dzienniku. Grupa decyduje, do czego trening się liczy: kilometry biegowe mają wyłącznie biegi.
export const GRUPY={bieg:'Bieganie',rower:'Rower',sila:'Siła',inne:'Pozostałe'}
export const AKTYWNOSCI={
  'Rower':{grupa:'rower',metry:true},'Trening siłowy':{grupa:'sila'},
  'Spacer':{grupa:'inne',metry:true},'Pływanie':{grupa:'inne',metry:true},'Joga i mobilność':{grupa:'inne'},
  'Narty':{grupa:'inne',metry:true},'Ergometr':{grupa:'inne',metry:true},'Orbitrek':{grupa:'inne'},'Inna aktywność':{grupa:'inne',metry:true}}
// Rodzaj biegu podaje zawodnik. Bez tego bieg jest „nieoznaczony”, a nie „spokojny”.
export const BIEGI=['Spokojny','Regeneracja','Długi','Progresja','Tempo','Interwały','Start']
// Nazwy, pod którymi zegarek odkłada treningi inne niż bieg (ACT_MAP starej aplikacji).
export const zZegarka=nazwa=>({'Siłownia':'Trening siłowy','Joga':'Joga i mobilność','Zastępczy':'Inna aktywność'})[nazwa]??(Object.hasOwn(AKTYWNOSCI,nazwa)?nazwa:null)
