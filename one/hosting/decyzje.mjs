// Granice, które zmienia wyłącznie dyrektor, osobnym commitem. Konfiguracja serwera ich nie przestawi.
// BETA_DOZWOLONA: czy wolno uruchomić środowisko beta z prawdziwymi osobami.
// PRODUKCJA: projekt Supabase działającego BiegaMy.run. Środowisko testowe go nie przyjmie.
// MIEJSCA: ile osób poza operatorami mieści zamknięta Beta. Każda wchodzi z jednorazowym zaproszeniem.
// trybFit: na jakich danych musi być wydane dopuszczenie organizacji do zatwierdzania biegów z pliku. W Becie na prawdziwych,
// a takiego dopuszczenia Genesis dziś nie zna, więc nikt go nie dostanie bez osobnej decyzji dyrektora.
export const BETA_DOZWOLONA=false
export const PRODUKCJA='afqojgkaveykxbltxzwm'
export const MIEJSCA=20
export const trybFit=srodowisko=>srodowisko==='beta'?'rzeczywisty':'syntetyczny'
