// Tylko nowy syntetyczny scenariusz Product First, bez zmieniania ról ani identyfikatorów.
import {OSOBY} from '../../../pf-c673966a/one/zywe/obsada.mjs'
import {basename,dirname} from 'node:path'
if(!process.env.BM_ZYWE||basename(process.env.BM_ZYWE)!=='studio'||basename(dirname(process.env.BM_ZYWE))!=='Product-First-Director')throw Error('Wymagany osobny katalog PF')
const kasia=OSOBY.find(o=>o.id==='ania')
if(!kasia||kasia.role.join()!=='zawodnik')throw Error('Brak zawodniczki')
kasia.nazwa='Kasia'
kasia.opis='Zawodniczka · dane syntetyczne'
OSOBY.find(o=>o.id==='filip').opis='Zawodnik, trener i właściciel · dane syntetyczne'
