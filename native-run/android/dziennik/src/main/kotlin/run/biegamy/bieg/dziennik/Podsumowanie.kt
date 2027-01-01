package run.biegamy.bieg.dziennik

import java.security.MessageDigest
import run.biegamy.bieg.silnik.*

// Dane treningu dla One. Trasa wychodzi wyłącznie osobną czynnością (Trasa.kt) albo w kopii z hasłem. Zamknięta lista pól z kontraktu synchro-1. Trasy, właściciela i planu tu nie ma i nie da się ich dołożyć.
data class Podsumowanie(
    val sesja: String, val utc: Long, val strefa: String, val rodzaj: String, val metry: Long, val szacowaneM: Long, val czas: Long, val aktywny: Long, val ruch: Long?,
    val przerw: Int, val przerwyS: Long, val jakosc: String, val aplikacja: String,
) {
    fun mapa(): Map<String, Any?> = linkedMapOf("sesja" to sesja, "utc" to utc, "strefa" to strefa, "rodzaj" to rodzaj, "metry" to metry, "szacowaneM" to szacowaneM, "czas" to czas, "aktywny" to aktywny, "ruch" to ruch,
        "przerw" to przerw, "przerwyS" to przerwyS, "jakosc" to jakosc, "aplikacja" to aplikacja)
    // Ten sam skrót liczy One. Odpowiedź z innym skrótem mówi o innej treści, więc niczego nie potwierdza.
    val odcisk: String by lazy { MessageDigest.getInstance("SHA-256").digest(Json.zapisz(mapa().values.toList()).toByteArray()).joinToString("") { "%02x".format(it) } }
    fun plik(): String = Json.zapisz(linkedMapOf("v" to 1, "typ" to "biegamy-podsumowanie", "trening" to mapa()))

    companion object {
        // Zaokrąglenia są jedną, stałą regułą: ta sama sesja daje zawsze te same liczby, także po ponownym policzeniu.
        // null: trening bez końca albo krótszy niż sekunda.
        fun z(zdarzenia: List<Zdarzenie>, strefa: String): Podsumowanie? {
            val start = zdarzenia.firstOrNull()?.tresc as? Start ?: return null
            if (zdarzenia.last().tresc !is Zakoncz) return null
            val s = Silnik().also { m -> zdarzenia.forEach(m::przyjmij) }.stan()
            val czas = Math.round((s.czasCalkowityMs ?: return null) / 1000.0)
            if (czas < 1) return null
            val aktywny = minOf(czas, Math.round((s.czasAktywnyMs ?: 0) / 1000.0))
            val szac = Math.round(s.metrySzacowane ?: 0.0)
            return Podsumowanie(s.sesja, start.utc, strefa, start.rodzaj, Math.round(s.metryZmierzone ?: 0.0) + szac, szac, czas, aktywny, s.czasRuchuMs?.let { minOf(aktywny, Math.round(it / 1000.0)) }?.takeIf { it > 0 },
                s.przerwy.size, minOf(czas, Math.round(s.przerwy.sumOf { it.ms } / 1000.0)), s.szczegoly?.jakosc?.ocena ?: "brak", start.aplikacja)
        }
    }
}
