const zaokr=(n,m=0)=>n===null||n===undefined||!Number.isFinite(n)?null:Math.round(n*10**m)/10**m
// plan: {powtorzen,metry|sekundy,tempo:{od,do},przerwa} z jednostki planu. Parowanie po kolei. Gdy powtórzeń jest mniej niż w planie, trening jest
// niedokończony: zrobione powtórzenia mają parę, reszta jest wymieniona jako niewykonana. Gdy jest ich więcej, nadmiar stoi osobno.
export function wobecPlanu(plan,podzial){
  if(!plan?.powtorzen||!podzial)return null
  const jest=podzial.powtorzenia.length,n=Math.min(jest,plan.powtorzen)
  return {plan:plan.powtorzen,jest,stan:jest===plan.powtorzen?'zgodny':jest<plan.powtorzen?'niedokończony':'więcej niż w planie',ukonczono:zaokr(n/plan.powtorzen*100),brakuje:Math.max(0,plan.powtorzen-jest),ponadPlan:Math.max(0,jest-plan.powtorzen),
    pary:podzial.powtorzenia.slice(0,n).map(x=>({nr:x.nr,dlugosc:plan.metry&&x.metry?zaokr((x.metry/plan.metry-1)*100,1):plan.sekundy?zaokr((x.czas/plan.sekundy-1)*100,1):null,
      tempo:x.tempo&&plan.tempo?zaokr(x.tempo<plan.tempo.od?x.tempo-plan.tempo.od:x.tempo>plan.tempo.do?x.tempo-plan.tempo.do:0,1):null,
      przerwa:x.przerwa&&plan.przerwa?zaokr(x.przerwa.czas-plan.przerwa,1):null}))}
}
