// Transport pilotażu przez oficjalny SDK. Klucz czyta wyłącznie SDK ze zmiennej środowiska ANTHROPIC_API_KEY po stronie serwera;
// ten plik go nie dotyka, nie wypisuje i nie zapisuje. Bez ponowień: każde wywołanie przechodzi przez strażnika budżetu.
import Anthropic from '@anthropic-ai/sdk'
export function transportSDK({limitCzasu=8000}={}){
  const klient=new Anthropic({baseURL:'https://api.anthropic.com',maxRetries:0,timeout:limitCzasu})
  return {
    transport:(zapytanie,{sygnal}={})=>klient.messages.create(zapytanie,{signal:sygnal}),
    sprawdzModel:id=>klient.models.retrieve(id)
  }
}
