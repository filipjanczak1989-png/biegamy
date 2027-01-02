// Rejestr faktycznych uchwytów sesji. Zwalnianie jest idempotentne.
// Nie obejmuje stałych kontrolek strony ani systemowego okna pytania o zgodę.
export function zasoby(system, blad) {
  const aktywne = new Set();
  function dodaj(usun) {
    function zwolnij() {
      if (!aktywne.delete(zwolnij)) return;
      try { usun(); } catch { blad(); }
    }
    aktywne.add(zwolnij);
    return zwolnij;
  }
  function sluchaj(cel, typ, fn) {
    cel.addEventListener(typ, fn);
    return dodaj(() => cel.removeEventListener(typ, fn));
  }
  function pozniej(fn, ms) {
    const id = system.setTimeout(() => {
      if (!aktywne.has(anuluj)) return;
      anuluj();
      fn();
    }, ms);
    const anuluj = dodaj(() => system.clearTimeout(id));
    return anuluj;
  }
  return {
    dodaj, sluchaj, pozniej,
    ile: () => aktywne.size,
    stop() {
      for (const zwolnij of [...aktywne].reverse()) zwolnij();
    },
  };
}
