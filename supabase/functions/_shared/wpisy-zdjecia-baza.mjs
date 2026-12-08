// Wpisy E2 (wpis-zdjecie i wpisy-zdjecia-sprzatanie): jedyne miejsce, które dotyka bazy i Storage. Klient service role (adm) tworzy index.ts.
// Każda metoda zwraca prosty wynik i nie rzuca poza limity(), które przy błędzie rzuca (EF odpowiada wtedy BLAD, nic nie publikuje).
const KUBELEK = "wpisy-zdjecia";

function bazaZKlienta(adm) {
  return {
    async konto(uid) {
      const { data, error } = await adm.from("athletes").select("id").eq("user_id", uid).order("created_at", { ascending: true }).limit(1);
      if (error) throw new Error("athletes");
      return (data && data[0] && data[0].id) || null;
    },
    async limity(uid) {
      const { data, error } = await adm.rpc("wpis_zdjecie_limity", { p_uid: uid });
      if (error || !data) throw new Error("wpis_zdjecie_limity");
      return data;
    },
    async dodaj(uid, tresc, sciezka, model) {
      const { data, error } = await adm.rpc("wpis_dodaj_ze_zdjeciem", { p_uid: uid, p_tresc: tresc, p_zdjecie_sciezka: sciezka, p_model: model });
      if (error || !data) return { blad: String((error && error.message) || "brak_id") };
      return { id: data };
    },
    async log(w) {
      const { error } = await adm.from("wpisy_zdjecia_log").insert({
        athlete_id: w.athlete_id ?? null, wynik: w.wynik, kategorie: w.kategorie || [], model: w.model ?? null,
        tok_we: w.tok_we || 0, tok_wy: w.tok_wy || 0, ms: w.ms ?? null, powod: w.powod ? String(w.powod).slice(0, 200) : null,
      });
      return !error;
    },
    async logiMiesiaca(od) {
      const { data, error } = await adm.from("wpisy_zdjecia_log").select("tok_we,tok_wy,model").gte("kiedy", od).in("wynik", ["zatwierdzone", "odrzucone", "blad"]);
      if (error) throw new Error("wpisy_zdjecia_log");
      return data || [];
    },
    async jestOstrzezenie(od) {
      const { count, error } = await adm.from("wpisy_zdjecia_log").select("id", { count: "exact", head: true }).eq("wynik", "budzet80").gte("kiedy", od);
      if (error) throw new Error("wpisy_zdjecia_log");
      return (count || 0) > 0;
    },
    async wgraj(sciezka, bajty) {
      const { error } = await adm.storage.from(KUBELEK).upload(sciezka, bajty, { contentType: "image/jpeg", upsert: false, cacheControl: "3600" });
      return !error;
    },
    async usun(sciezki) {
      const { data, error } = await adm.storage.from(KUBELEK).remove(sciezki);
      if (error) return null;
      return new Set((data || []).map((o) => o.name));
    },
    async doKolejki(sciezki, powod) {
      const wiersze = sciezki.map((s) => ({ kubelek: KUBELEK, sciezka: s, powod }));
      if (!wiersze.length) return true;
      const { error } = await adm.from("pliki_do_usuniecia").upsert(wiersze, { onConflict: "kubelek,sciezka", ignoreDuplicates: true });
      return !error;
    },
    async kolejka(ile) {
      const { data, error } = await adm.from("pliki_do_usuniecia").select("id,sciezka,proby").eq("kubelek", KUBELEK).lt("proby", 10).order("id", { ascending: true }).limit(ile);
      if (error) throw new Error("pliki_do_usuniecia");
      return data || [];
    },
    async uzywane(sciezki) {
      if (!sciezki.length) return new Set();
      const { data, error } = await adm.from("wpisy").select("zdjecie_sciezka").in("zdjecie_sciezka", sciezki);
      if (error) throw new Error("wpisy");
      return new Set((data || []).map((w) => w.zdjecie_sciezka));
    },
    async zdejmijZKolejki(idy) {
      if (!idy.length) return true;
      const { error } = await adm.from("pliki_do_usuniecia").delete().in("id", idy);
      return !error;
    },
    async oznaczBlad(id, proby, blad) {
      const { error } = await adm.from("pliki_do_usuniecia").update({ proby, ostatni_blad: String(blad).slice(0, 200) }).eq("id", id);
      return !error;
    },
  };
}

export { bazaZKlienta, KUBELEK };
