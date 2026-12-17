// Strumień odpowiedzi modelu dla Czesława (blizna 625c). Czysty moduł: bez sieci, bazy, logów i własnego zegara.
// 1) czytajStrumienModelu: składa tekst ze zdarzeń modelu i po każdym przyroście oddaje cały tekst dotąd.
// 2) odpowiedzZPierwszymZdaniem: gdy pierwsze zdanie jest gotowe przed końcem pracy, odpowiedź funkcji rusza od razu jako linie JSON
//    (pierwsza linia: pierwsze zdanie, ostatnia: zwykła odpowiedź). Gdy pierwszego zdania nie ma, odpowiedź jest taka jak zawsze.

/** cialo: strumień bajtów ze zdarzeniami modelu (linie „data: {...}”). naTekst(calyTekstDotad) po każdym przyroście tekstu.
    Zwraca { tekst, stop, usage, blad }: blad to "" albo stałe słowo "czas" | "siec" | "model". Treść zdarzeń nigdzie nie jest zapisywana. */
async function czytajStrumienModelu(cialo, naTekst) {
  const czytnik = cialo.getReader(), dekoder = new TextDecoder();
  let bufor = "", tekst = "", stop = "", usage = null, blad = "";
  function zdarzenie(dane) {
    let z = null;
    try { z = JSON.parse(dane); } catch (_) { return; }
    if (!z || typeof z !== "object") return;
    if (z.type === "message_start") { if (z.message && z.message.usage && typeof z.message.usage === "object") usage = { ...z.message.usage }; return; }
    if (z.type === "content_block_start") { if (z.content_block && z.content_block.type === "text" && tekst) tekst += " "; return; }
    if (z.type === "content_block_delta") {
      if (!z.delta || z.delta.type !== "text_delta" || typeof z.delta.text !== "string" || !z.delta.text) return;
      tekst += z.delta.text;
      if (typeof naTekst === "function") { try { naTekst(tekst); } catch (_) { /* odbiorca nie może zepsuć czytania */ } }
      return;
    }
    if (z.type === "message_delta") {
      if (z.delta && typeof z.delta.stop_reason === "string") stop = z.delta.stop_reason;
      if (z.usage && typeof z.usage === "object") usage = { ...(usage || {}), ...z.usage };
      return;
    }
    if (z.type === "error") blad = "model";
  }
  function linie(doKonca) {
    for (;;) {
      const i = bufor.indexOf("\n");
      if (i < 0) break;
      const linia = bufor.slice(0, i);
      bufor = bufor.slice(i + 1);
      if (linia.startsWith("data:")) zdarzenie(linia.slice(5).trim());
    }
    if (doKonca && bufor.startsWith("data:")) { zdarzenie(bufor.slice(5).trim()); bufor = ""; }
  }
  try {
    for (;;) {
      const k = await czytnik.read();
      if (k.done) break;
      bufor += dekoder.decode(k.value, { stream: true });
      linie(false);
    }
    bufor += dekoder.decode();
    linie(true);
  } catch (e) {
    blad = e && (e.name === "TimeoutError" || e.name === "AbortError") ? "czas" : "siec";
  }
  /* Strumień, który skończył się bez powodu zakończenia, jest urwany: tekstu z niego nie wolno brać za całą odpowiedź. */
  if (!blad && !stop) blad = "siec";
  return { tekst, stop, usage, blad };
}

const TYP_LINII = "application/x-ndjson";
/* Strumień zdarzeń (blizna 625d): ta sama treść w kształcie "data: {...}" z pustą linią po każdym obiekcie. Ten typ pośrednicy (bramka, CDN) przepuszczają
   kawałek po kawałku. Strona prosi o niego polem format: "zdarzenia"; starsza strona (bez pola) dostaje linie JSON jak dotąd.
   Oba kształty idą z zakazem przekształcania i buforowania po drodze: kompresja albo bufor pośrednika potrafią przytrzymać pierwszą krótką linię do końca odpowiedzi. */
const TYP_ZDARZEN = "text/event-stream";
const BEZ_BUFOROWANIA = Object.freeze({ "Cache-Control": "no-store, no-transform", "X-Accel-Buffering": "no" });

/** o: { chce, format ("zdarzenia" albo brak = linie JSON), uruchom(pierwsze) → Promise<wynik>, zwykla(wynik) → Response, awaria(blad) → Response, linia(wynik) → obiekt ostatniej linii, naglowki }.
    uruchom dostaje funkcję pierwsze(zdanie) tylko wtedy, gdy wołający chce strumienia. Pierwsze wywołanie pierwsze() otwiera odpowiedź 200 z liniami JSON;
    kolejne są pomijane. Po zakończeniu pracy ostatnia linia niesie zwykłą odpowiedź. Bez pierwszego zdania wraca zwykla(wynik), przy wyjątku awaria(). */
function odpowiedzZPierwszymZdaniem(o) {
  const koder = new TextEncoder(), zdarzenia = o.format === "zdarzenia";
  const linia = (x) => koder.encode(zdarzenia ? "data: " + JSON.stringify(x) + "\n\n" : JSON.stringify(x) + "\n");
  let pisarz = null, otwarta = false, wczesna = null;
  const start = new Promise((ok) => { wczesna = ok; });
  function pierwsze(zdanie) {
    if (otwarta || typeof zdanie !== "string" || !zdanie) return;
    otwarta = true;
    const strumien = new ReadableStream({ start(c) { pisarz = c; c.enqueue(linia({ pierwsze: zdanie })); } });
    wczesna(new Response(strumien, { status: 200, headers: { ...(o.naglowki || {}), "Content-Type": zdarzenia ? TYP_ZDARZEN : TYP_LINII, ...BEZ_BUFOROWANIA } }));
  }
  function dopisz(x) { try { pisarz.enqueue(linia(x)); } catch (_) { /* strona już nie słucha */ } try { pisarz.close(); } catch (_) { /* już zamknięty */ } }
  const praca = Promise.resolve().then(() => o.uruchom(o.chce === true ? pierwsze : undefined)).then(
    (wynik) => { if (!otwarta) return o.zwykla(wynik); dopisz(o.linia(wynik)); return null; },
    (e) => { const r = o.awaria(e); if (!otwarta) return r; dopisz({ blad: "blad" }); return null; },
  );
  return Promise.race([start, praca]);
}

export { czytajStrumienModelu, odpowiedzZPierwszymZdaniem, TYP_LINII, TYP_ZDARZEN, BEZ_BUFOROWANIA };
