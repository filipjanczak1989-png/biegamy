// Przykłady do demo/wyjasnienie.html, policzone silnikami One na zmyślonej osobie. Podaje je demo/serwer.mjs.
import {definicje} from '../../heritage/reguly.mjs'
import {osobaAudytu,kontekst,ZMIANY} from './audyt-korekt.mjs'
import {wynikiOsoby,roznice} from './wyniki-osoby.mjs'
import {wyjasnij} from '../wyjasnienie-zmiany.mjs'
const nazwy=Object.fromEntries(definicje.map(b=>[b.id,b.name])),D='2030-06-25'
const LISTA=[['Poprawiony dystans','dystans w dół',{co:'dystans',kto:'osoba',dzien:D,bylo:10020,jest:9020}],['Pomiar z zegarka zamiast telefonu','pomiar z drugiego urządzenia',{co:'pomiar',kto:'drugi',dzien:D,bylo:10020,jest:9870}],['Ukryty trening','ukrycie biegu',{co:'ukryty',kto:'osoba',dzien:D,bylo:10020,jest:null}],
  ['Spóźniony import','późny import z tego miesiąca',{co:'nowy',kto:'zrodlo',dzien:'2030-06-13'}],['Sama nazwa','sama nazwa',{co:'nazwa',kto:'osoba',dzien:D}],['Powód nieznany','czas dłuższy',{co:'czas',kto:null,dzien:D,bylo:2990,jest:3200}]]
export function przyklady(){const l=osobaAudytu(),c=kontekst(l),przed=wynikiOsoby(l,[],c);return LISTA.map(([tytul,k,zmiana])=>({tytul,...wyjasnij({zmiana,nazwy,roznice:roznice(przed,wynikiOsoby(ZMIANY[k](l),[],c))})}))}
