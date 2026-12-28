// Jedynie opisy kart w syntetycznym laboratorium. Bez przydzielania ról i zmiany danych.
import {OSOBY} from '../zywe/obsada.mjs'
if(!process.env.BM_ZYWE)throw Error('Wymagany osobny katalog próby.')
for(const o of OSOBY){
  if(o.id==='marta')o.opis='Znajoma Ani. Próba publikacji za zgodą.'
  if(o.id==='igor')o.opis='Nowy zawodnik. Próba pustego dziennika.'
}
