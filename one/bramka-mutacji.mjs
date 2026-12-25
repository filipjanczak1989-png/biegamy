// Importowany przed sterownikami, zanim zmienią plik lub uruchomią proces.
if(process.platform!=='linux')throw Error('Zestawy mutacyjne uruchamiamy w chmurze na Linux. Nie uruchomiono testów.')
