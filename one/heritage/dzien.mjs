// Te same opcje co kluczDaty. Wspólny jest tylko niezmienny formatter ICU.
const format=new Intl.DateTimeFormat('en-CA',{
  timeZone:'Europe/Warsaw',year:'numeric',month:'2-digit',day:'2-digit'
}).format
export const kluczDaty=d=>format(new Date(d))
