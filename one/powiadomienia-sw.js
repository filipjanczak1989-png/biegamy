// Pracownik powiadomień. Celowo bez obsługi pobierania i bez pamięci stron: One zawsze otwiera bieżące wydanie z serwera.
// Serwer podaje ten plik dopiero wtedy, gdy powiadomienia na telefon są włączone (push.mjs).
const ZDANIA={trener:'Masz nową wiadomość w rozmowie z trenerem.',znajomi:'Masz nową wiadomość.',treningi:'Jest coś nowego przy Twoim planie.',
  spolecznosc:'Masz nowe zdarzenie w społeczności.',osiagniecia:'Masz nową odznakę albo cel.',konto:'Jest zmiana na Twoim koncie.'}
self.addEventListener('push',e=>{
  let rodzaj
  try{rodzaj=e.data?.json()?.rodzaj}catch{}
  const zdanie=Object.hasOwn(ZDANIA,rodzaj)?ZDANIA[rodzaj]:'Masz nowe powiadomienie.'
  e.waitUntil(self.registration.showNotification('BiegaMy One',{body:zdanie,tag:Object.hasOwn(ZDANIA,rodzaj)?rodzaj:'inne',icon:'/ikona-192.png'}))
})
self.addEventListener('notificationclick',e=>{
  e.notification.close()
  e.waitUntil(self.clients.matchAll({type:'window'}).then(okna=>okna.length?okna[0].focus():self.clients.openWindow('/')))
})
