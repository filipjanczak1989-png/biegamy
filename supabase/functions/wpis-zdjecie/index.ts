// EF wpis-zdjecie (Wpisy E2): wpis ze zdjęciem po moderacji (POST) i dzisiejsze limity (GET). Logika w obsluga.mjs, baza w _shared/wpisy-zdjecia-baza.mjs.
// verify_jwt = true; tożsamość i tak sprawdza wymagajUsera (getUser). Zapis do kubełka wpisy-zdjecia i wywołania RPC tylko service role.
// Sekrety: ANTHROPIC_API_KEY (wspólny z innymi EF), MODERACJA_MODEL (np. claude-opus-5-5), MODERACJA_BUDZET_USD (np. 5).
// Brak któregokolwiek = zdjęcia wyłączone (503 ZDJECIA_WYLACZONE), wpis bez zdjęcia działa dalej przez wpis_dodaj.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { wymagajUsera } from "../_shared/wymagaj-usera.mjs";
import { obsluz } from "./obsluga.mjs";
import { bazaZKlienta } from "../_shared/wpisy-zdjecia-baza.mjs";

const adm = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const baza = bazaZKlienta(adm);

Deno.serve((req) =>
  obsluz(req, {
    wymagajUsera,
    baza,
    env: {
      klucz: Deno.env.get("ANTHROPIC_API_KEY") || "",
      model: Deno.env.get("MODERACJA_MODEL") || "",
      budzet: Deno.env.get("MODERACJA_BUDZET_USD") || "",
    },
    fetchFn: fetch,
    teraz: () => new Date(),
    zegar: () => Date.now(),
    nowyUuid: () => crypto.randomUUID(),
  })
);
