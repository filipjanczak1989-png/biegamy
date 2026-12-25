import {readFileSync} from 'node:fs'
import {html} from './convergence/dokumenty.mjs'

// Strona /ograniczenia: czego One jeszcze nie robi. To informacja, a nie dokument do przyjęcia, więc jej zmiana nie każe nikomu
// akceptować regulaminu od nowa.
export const ADRES='/ograniczenia'
export const TEKST=new URL('./dokumenty/OGRANICZENIA-BETY.md',import.meta.url)
export function strona(){
  const tekst=readFileSync(TEKST,'utf8').replaceAll('\r\n','\n')
  return `<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${/^# (.+)$/m.exec(tekst)[1]}</title>
<link rel="stylesheet" href="/genesis.css">
<link rel="stylesheet" href="/design3/one.css">
</head>
<body>
<label class="ds-motyw" title="Light Editorial"><input type="checkbox" id="ds-jasny" aria-label="Jasny motyw"><span aria-hidden="true"></span></label>
<main class="dokument">
<p><a href="/">Wróć do BiegaMy One</a></p>
${html(tekst)}
</main>
</body>
</html>
`
}
