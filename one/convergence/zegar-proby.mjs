// Zegar prób: proces zaczyna w chwili BM_TERAZ i od niej odlicza normalnie. Ładowany przez „node --import” przed wszystkim innym.
// Tylko do prób z danymi syntetycznymi. Serwer One go nie zna.
const chwila=process.env.BM_TERAZ
if(chwila){
  const Prawdziwy=Date,start=Prawdziwy.parse(chwila)
  if(!/Z$/.test(chwila)||!Number.isFinite(start))throw Error('BM_TERAZ ma być chwilą UTC, na przykład 2026-12-22T12:00:00Z')
  const roznica=start-Prawdziwy.now()
  globalThis.Date=class Date extends Prawdziwy{
    constructor(...a){a.length?super(...a):super(Prawdziwy.now()+roznica)}
    static now(){return Prawdziwy.now()+roznica}
  }
}
