package run.biegamy.bieg.lab

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener

// Głos Wiesława w biegu: polski głos zainstalowany w telefonie, bez internetu i bez mikrofonu. Pomiar nigdy na niego nie czeka.
// Zasady z NR-04: kolejka z terminem ważności, przerwanie po odebraniu dźwięku (telefon), cisza po odłączeniu słuchawek aż do ręcznego włączenia.
// Cały stan żyje na głównym wątku.
class Glos(k: Context) {
    private class Zdanie(val tekst: String, val waznyDo: Long)
    private val app = k.applicationContext
    private val watek = Handler(Looper.getMainLooper())
    private val dzwiek = app.getSystemService(AudioManager::class.java)
    private val cechy = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build()
    private val fokus = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK).setAudioAttributes(cechy)
        .setOnAudioFocusChangeListener({ if (it == AudioManager.AUDIOFOCUS_LOSS || it == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) przerwij() }, watek).build()
    private val kolejka = ArrayDeque<Zdanie>()
    private var mowi: String? = null
    private var nr = 0
    private var wlaczony = false
    private var zamkniety = false
    private var silnik: TextToSpeech? = null
    @Volatile private var gotowosc = "przygotowuje"
    @Volatile private var poSluchawkach = false
    @Volatile var zlecone = 0; private set
    @Volatile var wypowiedziane = 0; private set
    val stan get() = if (poSluchawkach) "sluchawki-odlaczone" else gotowosc

    private val odlaczone = object : BroadcastReceiver() { override fun onReceive(c: Context, i: Intent) { if (wlaczony) { poSluchawkach = true; przerwij() } } }

    init {
        val f = IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY)
        if (Build.VERSION.SDK_INT >= 33) app.registerReceiver(odlaczone, f, Context.RECEIVER_NOT_EXPORTED) else app.registerReceiver(odlaczone, f)
        watek.post { if (!zamkniety) silnik = TextToSpeech(app) { status -> watek.post { gotowy(status) } } }
    }

    private fun gotowy(status: Int) {
        val s = silnik
        val glos = if (status == TextToSpeech.SUCCESS) runCatching { s?.voices?.filter { it.locale.language == "pl" && !it.isNetworkConnectionRequired && TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED !in it.features }?.maxByOrNull { it.quality } }.getOrNull() else null
        if (zamkniety || s == null || glos == null || s.setVoice(glos) != TextToSpeech.SUCCESS) { gotowosc = "brak-polskiego-glosu"; kolejka.clear(); return }
        s.setAudioAttributes(cechy)
        s.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(id: String) {}
            override fun onDone(id: String) { watek.post { if (id == mowi) wypowiedziane++; dalej(id) } }
            @Deprecated("Deprecated in Java") override fun onError(id: String) { watek.post { dalej(id) } }
            override fun onError(id: String, kod: Int) { watek.post { dalej(id) } }
        })
        gotowosc = "gotowy"
        pompuj()
    }

    fun ustaw(tak: Boolean) { watek.post { wlaczony = tak; poSluchawkach = false; if (!tak) przerwij() } }
    fun powiedz(tekst: String, odRazu: Boolean = false) {
        watek.post {
            if (!wlaczony || zamkniety) return@post
            zlecone++
            if (poSluchawkach || gotowosc == "brak-polskiego-glosu") return@post
            if (odRazu) przerwij()
            kolejka.addLast(Zdanie(tekst, SystemClock.elapsedRealtime() + WAZNE_MS))
            pompuj()
        }
    }
    private fun pompuj() {
        if (mowi != null || gotowosc != "gotowy" || zamkniety) return
        while (kolejka.isNotEmpty() && kolejka.first().waznyDo < SystemClock.elapsedRealtime()) kolejka.removeFirst()
        val z = kolejka.removeFirstOrNull() ?: return oddaj()
        // W czasie rozmowy telefonicznej milczymy. Zdanie przepada, nie czeka na koniec rozmowy.
        if (dzwiek.mode != AudioManager.MODE_NORMAL || dzwiek.requestAudioFocus(fokus) != AudioManager.AUDIOFOCUS_REQUEST_GRANTED) return oddaj()
        val id = "k" + ++nr
        mowi = id
        if (silnik?.speak(z.tekst, TextToSpeech.QUEUE_FLUSH, null, id) != TextToSpeech.SUCCESS) dalej(id)
        else watek.postDelayed({ if (mowi == id) przerwij() }, NAJDLUZEJ_MS)
    }
    private fun dalej(id: String) { if (id == mowi) { mowi = null; pompuj() } }
    private fun oddaj() { dzwiek.abandonAudioFocusRequest(fokus) }
    private fun przerwij() { kolejka.clear(); mowi = null; runCatching { silnik?.stop() }; oddaj() }

    fun zamknij() { watek.post { if (!zamkniety) { zamkniety = true; przerwij(); silnik?.shutdown(); silnik = null; runCatching { app.unregisterReceiver(odlaczone) } } } }
    private companion object { const val WAZNE_MS = 8_000L; const val NAJDLUZEJ_MS = 15_000L }
}
