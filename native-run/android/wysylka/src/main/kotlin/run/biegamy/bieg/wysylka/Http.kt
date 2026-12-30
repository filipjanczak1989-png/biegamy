package run.biegamy.bieg.wysylka

import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL

// Jedno żądanie HTTPS bez przekierowań, ciasteczek i pamięci podręcznej. Bez szyfrowania wolno tylko w laboratorium i tylko do tego komputera.
class Http(private val laboratorium: Boolean = false) : Droga {
    fun sprawdzAdres(adres: String): String {
        val u = runCatching { java.net.URI(adres.trim().trimEnd('/')) }.getOrNull()
        val dobry = u != null && u.host != null && u.userInfo == null && u.query == null && u.fragment == null && u.path.isNullOrEmpty() &&
            (u.scheme == "https" || laboratorium && u.scheme == "http" && u.host in setOf("127.0.0.1", "10.0.2.2"))
        require(dobry) { "Podaj adres One, który zaczyna się od https://" }
        return u.toString()
    }
    override fun wyslij(adres: String, klucz: String?, tresc: String): Odpowiedz {
        val c = URL(sprawdzAdres(adres) + "/v1/bieg-z-telefonu").openConnection() as HttpURLConnection
        try {
            c.requestMethod = "POST"; c.instanceFollowRedirects = false; c.useCaches = false; c.connectTimeout = 10_000; c.readTimeout = 20_000; c.doOutput = true
            c.setRequestProperty("Content-Type", "application/json"); c.setRequestProperty("Connection", "close")
            klucz?.let { c.setRequestProperty("Authorization", "Bearer $it") }
            val b = tresc.toByteArray()
            c.setFixedLengthStreamingMode(b.size)
            c.outputStream.use { it.write(b) }
            val kod = c.responseCode
            val we = if (kod >= 400) c.errorStream else c.inputStream
            val o = we?.use { s -> val w = java.io.ByteArrayOutputStream(); val p = ByteArray(8192); while (true) { val n = s.read(p); if (n < 0) break; w.write(p, 0, n); if (w.size() > 65536) throw IOException("Za długa odpowiedź.") }; w.toString("UTF-8") } ?: ""
            return Odpowiedz(kod, o)
        } finally { c.disconnect() }
    }
}
