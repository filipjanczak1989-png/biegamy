// Składa pokaz.html z prawdziwej logiki przycisku i straz.mjs z One (ONE=<katalog one>). Bez serwera, sieci i modelu: zdania i odpowiedzi są wpisane na stałe.
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const bez=t=>t.replace(/^import .*$/gm,'').replace(/^export (?=const|function)/gm,'')
const straz=bez(readFileSync(resolve(process.env.ONE,'czeslaw/straz.mjs'),'utf8')),logika=bez(readFileSync(new URL('nie-o-zdrowiu.mjs',import.meta.url),'utf8')),szablon=readFileSync(new URL('pokaz.szablon.html',import.meta.url),'utf8')
writeFileSync(process.argv[2]??new URL('pokaz.html',import.meta.url),szablon.replace('/*LOGIKA*/',()=>`const {straz}=(()=>{${straz}\nreturn {straz}})();\nconst randomUUID=()=>crypto.randomUUID?.()??String(Math.random());\n${logika}`))
