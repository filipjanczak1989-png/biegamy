// Mutacje bramy AI: każda psuje jedną rzecz, a testy blizna-645 i 646 mają to zauważyć.
import {cpSync,mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
//   node mutacje-brama-ai.mjs <drzewo codex/biegamy-run-prywatnosc-ai> [od] [do]
const D=resolve(process.argv[2]),M=mkdtempSync(join(tmpdir(),'mutacje-ai-')),OD=+(process.argv[3]??1),DO=+(process.argv[4]??999);process.on('exit',()=>rmSync(M,{recursive:true,force:true}))
for(const p of ['supabase/functions','js','tools','.github','trener.html','tests/_ai-funkcje.js','tests/_ai-dane.js','tests/blizna-645-ai-brama.test.js','tests/blizna-646-ai-funkcje.test.js'])cpSync(D+'/'+p,M+'/'+p,{recursive:true})
const B='supabase/functions/_shared/ai-brama.mjs',G='tools/bramka-ai.js',R='supabase/functions/generate-athlete-report/index.ts',C='supabase/functions/generate-coach-brief/index.ts',P='supabase/functions/generate-training-plan/index.ts',
 O='supabase/functions/ocr-training-screen/index.ts',F='supabase/functions/food-recognize/index.ts',S='supabase/functions/generate-recipe/index.ts',Q='supabase/functions/okienko/router.mjs',W='supabase/functions/okienko/model.mjs',L='supabase/functions/okienko/limity.mjs',V='supabase/functions/okienko-v2/log-v2.mjs',X='supabase/functions/okienko-v2/potok.mjs',Z='supabase/functions/_shared/ai-zgody.mjs'
const mut=[
 [B,'!z.wersje.length || ',''],[B,'.eq("nr", z.nr)',''],[B,'.is("wycofana", null)',''],[B,'z.wersje.includes(r.wersja)','true'],[B,'.in("konto", lista)',''],[B,' && lista.includes(r.konto)',''],[B,'!w || w.error || !Array.isArray(w.data)','!w'],[B,'Object.hasOwn(ZGODY_AI, rodzaj) ? ZGODY_AI[rodzaj] : null','ZGODY_AI[rodzaj]'],
 [B,'if (POLE_ZDROWIA.test(k) && !puste(v)) return k;',''],[B,'const p = poleZdrowia(v); if (p) return p;\n  }','}'],[B,'for (const x of dane) { const p = poleZdrowia(x); if (p) return p; }',''],
 [B,'if (p) throw new BladBramy("zdrowie-bez-zgody:" + p);',''],
 [B,'if (!obrazy) throw new BladBramy("obraz-bez-zgody"); ',''],[B,'obrazy = zgoda === true','obrazy = !!zgoda'],[B,'if (!Object.hasOwn(CELE, cel))','if (!(cel in CELE))'],[B,'if (CELE[cel] === "zdjecia" && zgoda !== true) throw new BladBramy("brak-zgody");\n',''],
 [B,'.replace(UUID_W_TEKSCIE, "[id]")',''],[B,'const bez = t.replace(EMAIL, "[e-mail]")','const bez = t'],[B,'return maskaOsob ? maskaOsob.nazwiska(bez) : bez;','return bez;'],[B,'czysteX','czysteX'],
 [B,'if (system !== undefined) czyste.system = czyscTresc(system, maskaOsob, false);','if (system !== undefined) czyste.system = system;'],[B,'czyscTresc(system, maskaOsob, false)','czyscTresc(system, maskaOsob, true)'],
 [B,'zamiany.push(para); nazwiskaOsob.push(para);','nazwiskaOsob.push(para);'],[B,'if (imie.length > 1) zamiany.push([slowo(wzorImienia(imie)), znak]);',''],[B,'return osoba ? przed + "[OSOBA]" + po : s;','return s;'],[B,'(poImieniu && /^\\p{Lu}','(false && /^\\p{Lu}'],[B,'!SLOWO_NIE_IMIE.test(w) && ',''],[B,'poImieniu = osoba && !po;','poImieniu = osoba;'],
 [B,' || (ZDROBNIENIE.test(w) && ZDROBNIENIE_ODMIANA.test(w))',''],[B,'ZDROBNIENIE.test(w) && ZDROBNIENIE_ODMIANA','ZDROBNIENIE_ODMIANA'],[B,'if (!znak) { licznik','if (true) { licznik'],[B,'(wstaw.has(z) ? wstaw.get(z) : z)','(wstaw.get(z) || "")'],[B,'!MESKIE_NA_A.test(imie)','true'],
 [Z,'nr: 6, wersje: Object.freeze([])','nr: 6, wersje: Object.freeze(["analiza-czeslawa-1"])'],[Z,'nr: 7, wersje','nr: 6, wersje'],
 [G,"if ((wprost || przezBrame) && !wpis)",'if (false)'],[G,'if (wprost) bledy.push(`${p}: wywołanie dostawcy','if (false) bledy.push(`${p}: wywołanie dostawcy'],[G,'!SPRAWDZENIE.test(kod)','false'],[G,'if (JSON.stringify(jest) !== JSON.stringify(ok))','if (false)'],
 [R,'const zgoda = await maZgodeAI(supabase, athlete.user_id, "trener");','const zgoda = true;'],[R,'athlete.user_id, "trener")','athlete.id, "trener")'],[R,'const wolaTrener = athlete.coach_id === caller.id;','const wolaTrener = true;'],[R,'(zgoda ? ", notes" : "")','", notes"'],[R,'(zgoda ? ", heart_rate, feel, comment, attachment_url" : "")','", heart_rate, feel, comment, attachment_url"'],
 [R,'const { data: chatMessages } = zgoda ?','const { data: chatMessages } = true ?'],[R,'const { data: coachNotes } = zgoda && wolaTrener ?','const { data: coachNotes } = zgoda ?'],[R,'const { data: prevReportsWithReactions } = zgoda ?','const { data: prevReportsWithReactions } = true ?'],[R,'const styleExamples = zgoda && wolaTrener ?','const styleExamples = zgoda ?'],[R,'const styleExamples = zgoda && wolaTrener ?','const styleExamples = wolaTrener ?'],
 [R,'const coachNoteSection = zgoda && wolaTrener ?','const coachNoteSection = wolaTrener ?'],[R,'const coachNoteSection = zgoda && wolaTrener ?','const coachNoteSection = zgoda ?'],[R,'const klaudiuszBriefSection = zgoda && wolaTrener ?','const klaudiuszBriefSection = zgoda ?'],[R,'const klaudiuszBriefSection = zgoda && wolaTrener ?','const klaudiuszBriefSection = wolaTrener ?'],
 [R,'imie: "[IMIE]"','imie: athlete.full_name'],[R,'cel: zgoda ? M.tekst(athlete.goal) : null','cel: M.tekst(athlete.goal)'],[R,'sekcjaBoluDlaPromptu(zgoda ? bolAktywny : null)','sekcjaBoluDlaPromptu(bolAktywny)'],[R,'if (!zgoda) wymagajBezZdrowia(context);\n',''],[R,'(zgoda ? "" : O_ZAKRESIE_BEZ_ZDROWIA)','""'],[R,'const bodyText = M.tekst((m.body','const bodyText = ((m.body'],[R,'name: M.nazwa("BIEG", r.name)','name: r.name'],[R,'race_name: M.nazwa("BIEG", g.race_name || g.name)','race_name: g.race_name || g.name'],[R,'reportMarkdown = M.odkryj(reportMarkdown);',''],[R,'const { data: wel } = zgoda ?','const { data: wel } = true ?'],
 [R,'const ZRZUTY_DO_RAPORTU = false;','const ZRZUTY_DO_RAPORTU = true;'],[R,'err?.kod === "zgody-baza" ? 503 : 500','500'],
 [C,'const zgody = new Set((athletes || []).filter((a: any) => konta.has(a.user_id))','const zgody = new Set((athletes || []).filter((a: any) => true)'],[C,'podstawowe + ", " + zdrowie, zeZgoda) : null, bezZgody.length ? pytanie(podstawowe, bezZgody)','podstawowe + ", " + zdrowie, zeZgoda) : null, bezZgody.length ? pytanie(podstawowe + ", " + zdrowie, bezZgody)'],[C,'.in("athlete_id", zeZgoda)\n    .eq("is_resolved", false);','.in("athlete_id", athleteIds)\n    .eq("is_resolved", false);'],
 [C,'if (!zgoda) {\n      const czeka','if (false) {\n      const czeka'],[C,'      wymagajBezZdrowia(dane);\n',''],[C,'id: znak,','id: a.id,'],[C,'name: "[" + znak + "]",','name: a.full_name,'],[C,'const coachFirstName = "[TRENER]";','const coachFirstName = coach.full_name;'],[C,'klaudiusz_brief: T(a.klaudiusz_brief) || null','klaudiusz_brief: a.klaudiusz_brief || null'],[C,'brief = odkryjBrief(brief, ctx.athletes, M);',''],[C,'bol_aktywny: bolPoLudzku(najgorszeZgloszenie(bolRows.filter((b: any) => b.athlete_id === a.id)))','bol_aktywny: null'],
 [C,'body: T(m.body?.slice(0, 280)),','body: m.body?.slice(0, 280),'],[C,'race_name: M.nazwa("BIEG", g.race_name)','race_name: g.race_name'],[C,'?.kod === "zgody-baza" ? 503 : 500','? 500 : 500'],[C,'if (!zgody.has(aid)) {','if (false) {'],[C,'osoba(n)?.full_name || n','n'],
 [P,'const zgoda = await maZgodeAI(supabase, athleteCheck.user_id, "trener");','const zgoda = true;'],[P,'full_name: "[IMIE]", goal: zgoda ? M.tekst(profil?.goal) : null','full_name: "[IMIE]", goal: M.tekst(profil?.goal)'],[P,'(zgoda ? ", heart_rate, feel, comment, attachment_url" : "")','", heart_rate, feel, comment, attachment_url"'],[P,'  if (zgoda) try {   // blizna-645: forma','  if (true) try {   // blizna-645: forma'],[P,'const { data: watchDetails } = !zgoda ? NIC :','const { data: watchDetails } = false ? NIC :'],[P,'const { data: raporty } = !zgoda ? NIC :','const { data: raporty } = false ? NIC :'],[P,'const { data: rozmowa } = !zgoda ? NIC :','const { data: rozmowa } = false ? NIC :'],
 [P,'(zgoda ? ", note" : "")','", note"'],[P,'(zgoda ? ", title, description" : "")','", title, description"'],[P,'.select("workout_type, target_distance_km, target_pace, target_hr_zone")   /*','.select("workout_type, target_distance_km, target_pace, target_hr_zone, description")   /*'],[P,'if (!zgoda) wymagajBezZdrowia(context);\n',''],[P,'if (b && !zgoda) {','if (false) {'],[P,'if (bolBezZgody && bolBezZgody.poziom === 3) {','if (false) {'],[P,'if (bolBezZgody.poziom < 3) bolText =','if (false) bolText ='],[P,'if (bolBezZgody) aiResponse.warnings =','if (false) aiResponse.warnings ='],
 [P,'zgoda ? M.tekst(sanitizedCoachNote) : ""','M.tekst(sanitizedCoachNote)'],[P,'aiResponse = M.odkryj(await','aiResponse = (await'],[P,'🌤️ PROGNOZA POGODY NA DNI PLANU\n','🌤️ PROGNOZA POGODY NA DNI PLANU — ${_wj.city}\n'],[P,'name: M.nazwa("BIEG", g.name || g.race_name)','name: g.name || g.race_name'],[P,'input_current_pb: athleteCheck.race_goals','input_current_pb: context.athlete?.race_goals'],[P,'?.kod === "zgody-baza" ? 503 : 500','? 500 : 500'],[P,'const ZRZUTY_DO_PLANU = false;','const ZRZUTY_DO_PLANU = true;'],
 [O,'if (!zgoda) {','if (false) {'],[O,'user.id, "zdjecia")','user.id, "trener")'],[O,'e?.kod === "zgody-baza" ? 503 : 500','500'],[F,'if (!zgoda) {','if (false) {'],[F,'user.id, "zdjecia")','user.id, "trener")'],[F,'?.kod === "zgody-baza" ? 503 : 500','? 500 : 500'],
 [S,'Math.round(targetKcal / 50) * 50','targetKcal'],[S,'${mealTxt} Inspiracja','${mealTxt} Cel: ${ctx.goal}. Inspiracja'],
 [Q,'if (PRZEWLEKLE.test(t)) return { zdanie: ODP_LEKARZ, log: "zdrowie" };',''],[Q,'return ZDROWIE.test(t) || CHOROBA.test(t) || PRZEWLEKLE.test(t);','return ZDROWIE.test(t) || CHOROBA.test(t);'],[Q,'return czyZdrowie(t) ? PYTANIE_O_ZDROWIE : t;','return t;'],
 [W,'wynik = dlaModelu(fc.name, pelny);','wynik = pelny;'],[W,' && !czyZdrowie(h.q)',''],[W,'if (SAMA_KARTA.includes(nazwa))','if (false)'],[W,'filter(([k]) => !bez.includes(k))','filter(() => true)'],[W,'znajomi_tydzien: ["id", "nazwa"]','znajomi_tydzien: ["id"]'],
 [L,'tekst: doDziennika(w.tekst)','tekst: String(w.tekst)'],[L,'doDziennika(w.powod_odrzucenia)','w.powod_odrzucenia'],[V,'tekst: doDziennika(w.tekst)','tekst: String(w.tekst)'],[V,'doDziennika(w.powod_odrzucenia)','String(w.powod_odrzucenia)'],[X,'.filter((h) => !czyZdrowie(h && h.q))',''],

 // --- logi bez treści (646 (11), (12))
 [B,' && !(e instanceof SyntaxError)',''],[B,'.replace(/["„\'`][^"”\'`]*["”\'`]/g, "[…]")',''],[B,'.slice(0, 160)',''],[B,'swoj ? e.kod || e.message :','swoj ? e.message :'],
 [B,'return /^[a-z_]{3,40}$/.test(t) ? t : "nieznany";','return t;'],[B,'(e.code || e.kod || e.name)','(e.details || e.code || e.name)'],
 [R,'rodzajBleduAI(errText));','errText);'],[R,'details: rodzajBleduAI(errText)','details: errText'],[R,'error:", opisBledu(err));','error:", err);'],
 [C,'console.error("[Klaudiusz] Odpowiedź modelu nie jest JSON-em, znaków:", text.length);','console.error("[Klaudiusz] JSON znaków", text.length, text.slice(0, 500));'],[C,'console.error("[Klaudiusz] Błąd:", opisBledu(e));','console.error("[Klaudiusz] Błąd:", e);'],
 [C,'console.error("[Klaudiusz] Pozycja briefu bez znanej osoby, pominięta");','console.error("[Klaudiusz] Pozycja briefu bez znanej osoby, pominięta", athletes.map((a) => a.full_name).join());'],
 [C,'${rodzajBleduAI(errText)}','${errText}'],
 [P,'console.error("Failed to parse (no { found), length:", cleaned.length);','console.error("Failed to parse (no { found), length:", cleaned.length, cleaned);'],
 [P,'console.error("Failed to parse (unbalanced braces), length:", cleaned.length,','console.error("Failed to parse (unbalanced braces), length:", cleaned,'],
 [P,'console.error("Failed extracted JSON, length:", extracted.length,','console.error("Failed extracted JSON, length:", extracted,'],[P,'${rodzajBleduAI(errText)}','${errText}'],
 [P,'console.error("[generate-training-plan] ERROR:", opisBledu(err));','console.error("[generate-training-plan] ERROR:", err);'],[P,'Calling Claude — plan_type:','Calling Claude — ${athlete_id} plan_type:'],
 [O,'znaków:", rawText.length','znaków:", rawText'],[O,'rodzajBleduAI(errText)','errText'],[O,'opisBledu(e)','e'],
 [F,'znaków:", text.length','znaków:", text'],[F,'console.error("Anthropic API error:", res.status, rodzajBleduAI(errText));','console.error("Anthropic API error:", res.status, errText);'],[F,'throw new Error(`Anthropic ${res.status}: ${rodzajBleduAI(errText)}`);','throw new Error(`Anthropic ${res.status}: ${errText}`);'],
 [S,'znaków:", rawText.length','znaków:", rawText'],[S,'rodzajBleduAI(errText)','errText'],
 // --- odpowiedź przy wyjątku bez treści (646 (11))
 [R,'JSON.stringify({ error: opisBledu(err) })','JSON.stringify({ error: err.message })'],[C,'return jsonResp({ error: opisBledu(e) }','return jsonResp({ error: (e as Error)?.message }'],
 [P,'error: opisBledu(err),\n    }), {','error: (err as Error).message,\n    }), {'],[O,'message: opisBledu(e) }','message: e.message }'],
 [F,'JSON.stringify({ error: opisBledu(err) })','JSON.stringify({ error: String((err as Error).message) })'],[S,'message: opisBledu(e) }, 500','message: (e as Error)?.message }, 500'],
].filter(([,a,b])=>a!==b)
let nr=0,zle=0,zrobione=0
for(const [plik,a,b] of mut){
  nr++;if(nr<OD||nr>DO)continue
  const oryg=readFileSync(D+'/'+plik,'utf8')
  if(oryg.split(a).length<2){zle++;console.log('NIE PASUJE',nr,plik,a.slice(0,90));continue}
  zrobione++;writeFileSync(M+'/'+plik,oryg.replace(a,()=>b))
  const w=spawnSync('node',['--test','--test-reporter=tap','tests/blizna-645-ai-brama.test.js','tests/blizna-646-ai-funkcje.test.js'],{cwd:M,encoding:'utf8',timeout:90000,killSignal:'SIGKILL'})
  const padlo=(w.stdout.match(/^not ok/gm)??[]).length
  if(padlo&&!w.error)console.log('wykryta',nr,plik.split('/').slice(-2).join('/'),'<-',(w.stdout.match(/^not ok \d+ - (.*)$/m)?.[1]??'').slice(0,70))
  else{zle++;console.log(w.error?'NIEROZSTRZYGNIĘTA':'PRZEŻYŁA',nr,plik.split('/').slice(-2).join('/'),'|',a.slice(0,100).replace(/\n/g,'⏎'),'→',b.slice(0,60).replace(/\n/g,'⏎'))}
  writeFileSync(M+'/'+plik,oryg)
}
console.log('uruchomionych',zrobione,'z',mut.length,', niewykrytych albo nierozstrzygniętych',zle)
