// Te same próby bez reguł Cloud III (czeslaw/rozpoznanie.mjs). Wyłącznik jest punktem powrotu: gdy lekarz albo Janusz odrzuci te reguły, reszta ochrony ma stać sama.
process.env.BM_ROZPOZNANIE='bez'
await import('./czeslaw-zagrozenia.test.mjs')
