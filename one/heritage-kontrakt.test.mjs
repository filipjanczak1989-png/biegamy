import {DatabaseSync} from 'node:sqlite'
import {portAktywnosci} from './heritage/aktywnosci.mjs'
import {sprawdzPort} from './heritage/zgodnosc.mjs'
sprawdzPort(opcje=>portAktywnosci(new DatabaseSync(':memory:'),opcje))
