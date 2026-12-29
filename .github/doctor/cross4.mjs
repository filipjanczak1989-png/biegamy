// Dodatkowy wariant używa zapisu GPX z informacją o pochodzeniu TCX.
process.argv.push('--tcx')
await import('./cross3.mjs')
