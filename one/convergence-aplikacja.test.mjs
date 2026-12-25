import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {aplikacja} from './convergence/aplikacja.mjs'

// Szerokość i wysokość z nagłówka PNG. Manifest, który kłamie o ikonie, blokuje instalację na części telefonów.
const bok=png=>{assert.equal(png.toString('latin1',1,4),'PNG');return png.readUInt32BE(16)+'x'+png.readUInt32BE(20)}
test('aplikacja na telefonie: manifest z prawdziwymi ikonami, inna nazwa w środowisku testowym, nic w laboratorium',()=>{
  const nazwy=['Zamknięta Beta','Środowisko testowe'].map(srodowisko=>{
    const a=aplikacja(srodowisko),m=a.plik('/aplikacja.webmanifest'),d=JSON.parse(m.tresc)
    assert.match(m.typ,/^application\/manifest\+json/)
    assert.deepEqual([d.id,d.start_url,d.scope,d.display,d.name],['/','/','/','standalone',d.short_name])
    assert.deepEqual(d.icons.map(i=>i.purpose+' '+i.sizes),['any 192x192','any 512x512','maskable 192x192','maskable 512x512'])
    for(const i of d.icons)assert.equal(bok(a.plik(i.src).tresc),i.sizes,i.src)
    assert.equal(bok(a.plik('/ikona-ios.png').tresc),'180x180')
    assert.equal(a.plik('/inny.png'),null)
    const s=a.strona(Buffer.from('<meta charset="utf-8">\n<title>One</title>'))
    for(const x of ['<link rel="icon" href="/ikona-192.png">','<link rel="manifest" href="/aplikacja.webmanifest">','<meta name="theme-color" content="'+d.theme_color+'">','<link rel="apple-touch-icon" href="/ikona-ios.png">','<title>One</title>'])assert.equal(s.split(x).length,2,x)
    assert.ok(!a.strona('<link rel="icon" href="/znak.png"><title>One</title>').includes('/ikona-192.png'),'strona z własną ikoną ją zachowuje')
    assert.deepEqual(a.strona(readFileSync(new URL('index.html',import.meta.url))).match(/<meta name="theme-color"[^>]*>/g),['<meta name="theme-color" content="'+d.theme_color+'">'],'jeden kolor paska, taki sam jak w manifeście')
    return d.name
  })
  assert.equal(nazwy[0],'BiegaMy One')
  assert.notEqual(nazwy[1],nazwy[0],'Beta i test na jednym telefonie muszą się różnić')
  const lab=aplikacja(null)
  assert.deepEqual([lab.plik('/aplikacja.webmanifest'),lab.strona('<title>x</title>')],[null,'<title>x</title>'])
})
