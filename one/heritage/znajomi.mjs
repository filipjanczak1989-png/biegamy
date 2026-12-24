import {bezpieczna} from './spolecznosc.mjs'

// Odczyt dla skrzynki One: z kim ta osoba może dziś rozmawiać. Znajomość, blokady i profile rozstrzyga Heritage, tu niczego nie zapisujemy.
// Oboje muszą się widzieć: blokada albo profil prywatny którejkolwiek strony zamyka rozmowę.
export function znajomi(db){
  const zapytanie=db.prepare(`SELECT r.id AS relacja,o.id,o.dane FROM hv_relacje r
    JOIN hv_osoby o ON o.org=r.org AND o.id=CASE WHEN r.od=:k THEN r.adresat ELSE r.od END
    JOIN hv_osoby ja ON ja.org=r.org AND ja.id=:k
    WHERE r.org=:org AND r.typ='znajomi' AND :k IN (r.od,r.adresat) AND o.id<>:k
      AND json_extract(o.dane,'$.widok') IN ('publiczny','znajomi') AND json_extract(ja.dane,'$.widok') IN ('publiczny','znajomi')
      AND NOT EXISTS(SELECT 1 FROM hv_relacje b WHERE b.org=r.org AND b.typ='blok' AND (b.od=:k AND b.adresat=o.id OR b.od=o.id AND b.adresat=:k))
    ORDER BY r.nr`)
  return (org,k)=>zapytanie.all({org,k}).map(r=>({id:r.id,relacja:r.relacja,nazwa:bezpieczna(JSON.parse(r.dane).nazwa)}))
}
